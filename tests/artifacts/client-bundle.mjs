/** Artifact smoke: run after the package client build, separately from source tests. */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import * as react from 'react'
import * as jsxRuntime from 'react/jsx-runtime'

const packageId = '@transo/transo-bio-preview'
const factories = new Map()
const modules = new Map([['react', react], ['react/jsx-runtime', jsxRuntime]])
const loaded = []
const sandbox = { window: { __ModuleLoader__: { load({ id, chunk, factory }) {
  assert.equal(id, packageId)
  factories.set(chunk ?? 'client.js', factory)
} } } }

async function load(fileName) {
  loaded.push(fileName)
  runInNewContext(await readFile(new URL(`../../lib/${fileName}`, import.meta.url), 'utf8'), sandbox, { filename: fileName })
  return materialize(fileName)
}

function materialize(fileName) {
  const require = specifier => {
    assert.ok(modules.has(specifier), `Synchronous dependency is absent from the module table: ${specifier}`)
    return modules.get(specifier)
  }
  require.async = specifier => load(specifier.slice(2))
  const factory = factories.get(fileName)
  assert.equal(typeof factory, 'function', `No factory registered for ${fileName}`)
  return factory(require)
}

const entry = await load('client.js')
assert.equal(typeof entry.apply, 'function')
assert.deepEqual(Array.from(entry.inject), ['slots', 'locale', 'documentPreviews'])
assert.deepEqual(loaded, ['client.js'], 'Scientific resources must remain deferred until a viewer is requested')
const csvCode = await readFile(new URL('../../lib/client.MoleculeTable.js', import.meta.url), 'utf8')
assert.match(csvCode, /require\.async\(['"]\.\/client\.ProteinViewer\.js['"]\)/u, 'Interaction graphics load through the module-table async API')
assert.ok(!csvCode.includes('3Dmol'), 'CSV bundle must defer protein graphics')
assert.equal(typeof (await load('client.MoleculeTable.js')).MoleculeTable, 'function')
assert.equal(typeof (await load('client.ProteinViewer.js')).ProteinViewer, 'function')
console.log('Client entry and both lazy viewer factories load without synchronous chunk dependencies.')

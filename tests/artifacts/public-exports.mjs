/** Artifact smoke: imports resolve through the built package exports, without source aliases. */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MarkdownEditor } from '@transo/transo-bio-preview/markdown'
import { MoleculeTable, parseCsv, hasSmilesColumn, interactionStructures, en as csvLabels, zh as csvZh } from '@transo/transo-bio-preview/csv'
import { ProteinViewer, pdbInfo, pdbDetails, en as pdbLabels, zh as pdbZh } from '@transo/transo-bio-preview/pdb'

assert.equal(typeof MarkdownEditor, 'function')

const csv = await readFile(new URL('../../examples/public/samples/atorvastatin_analog_designs.csv', import.meta.url), 'utf8')
const pdb = await readFile(new URL('../../examples/public/samples/1ubq.pdb', import.meta.url), 'utf8')
const parsed = parseCsv(csv)
assert.equal(parsed.kind, 'ok')
assert.equal(parsed.rows.length, 21)
assert.equal(parsed.headers.length, 17)
assert.equal(hasSmilesColumn(csv), true)
assert.equal(hasSmilesColumn('name,value\nordinary,1'), false)
assert.deepEqual(pdbInfo(pdb), { atoms: 660, protein: true })

const interactions = interactionStructures(parseCsv(await readFile(new URL('../../examples/public/samples/urat1_ligand_interactions.csv', import.meta.url), 'utf8')))
assert.deepEqual(interactions.map(group => [group.accession, group.rows.length]), [['9IRX', 19], ['9IRW', 19]])
const urat1 = await readFile(new URL('../../examples/public/samples/9IRX.pdb', import.meta.url), 'utf8')
assert.equal(pdbDetails(urat1).ligands[0].resn, 'R75')
const csvCode = await readFile(new URL('../../lib/csv.js', import.meta.url), 'utf8')
assert.match(csvCode, /import\(['"]\.\/pdb\.js['"]\)/u, 'Interaction graphics use the independently loadable PDB module')

// Hook rendering fails if either public module embeds a second React instance.
const molecule = renderToStaticMarkup(createElement(MoleculeTable, { text: 'SMILES,name\n,empty', fileName: 'example.csv', labels: csvLabels }))
assert.ok(molecule.includes(csvLabels.emptySmiles))
assert.ok(molecule.includes('example.csv'))
assert.ok(renderToStaticMarkup(createElement(ProteinViewer, { text: pdb, fileName: '1ubq.pdb', labels: pdbLabels })).includes('<iframe'))
assert.ok(renderToStaticMarkup(createElement(ProteinViewer, { text: '', fileName: 'empty.pdb', labels: pdbZh })).includes(pdbZh.invalidProtein))
assert.equal(csvZh.invalidProtein, pdbZh.invalidProtein)

for (const entry of ['csv', 'pdb']) {
  const code = await readFile(new URL(`../../lib/${entry}.js`, import.meta.url), 'utf8')
  assert.ok(!code.includes('__ModuleLoader__'), `${entry} must be an ordinary ESM module`)
  assert.ok(code.includes('from "react"') || code.includes("from 'react'"), `${entry} must share the consumer's React`)
  assert.ok(!code.includes(entry === 'csv' ? '3Dmol' : 'RDKit_minimal'), `${entry} must not include the other viewer's graphics runtime`)
}
console.log('Both public package exports parse samples and render with the consumer React instance.')

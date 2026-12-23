import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { esmExternalRequirePlugin } from 'rolldown/plugins'
import { Rolldown, type UserConfig } from 'tsdown'
import { clientBundle as standaloneClientBundle } from './scripts/standalone-bundle.ts'

const harnessBundlePath = new URL('../../client/tsdown.client.ts', import.meta.url)
const clientBundle: typeof standaloneClientBundle = existsSync(harnessBundlePath)
  ? (await import(harnessBundlePath.href)).clientBundle
  : standaloneClientBundle

const require = createRequire(import.meta.url)
const raw3d = '\0transo-3dmol-source'
const wasm = '\0transo-rdkit-wasm'
const empty = '\0transo-node-empty'
const assets: NonNullable<UserConfig['plugins']> = [{
  name: 'transo-bio-local-resources',
  resolveId(source) {
    if (source === '3dmol/build/3Dmol-min.js?raw') return raw3d
    if (source === '@rdkit/rdkit/RDKit_minimal.wasm?url&inline' || source === '@rdkit/rdkit/RDKit_minimal.wasm?inline') return wasm
    if (source === 'node:fs' || source === 'node:crypto' || source === 'stream') return empty
    return null
  },
  load(id) {
    if (id === empty) return 'export default {};'
    if (id === raw3d) {
      const path = require.resolve('3dmol/build/3Dmol-min.js')
      this.addWatchFile(path)
      return `export default ${JSON.stringify(readFileSync(path, 'utf8'))};`
    }
    if (id === wasm) {
      const path = require.resolve('@rdkit/rdkit/RDKit_minimal.wasm')
      this.addWatchFile(path)
      return `export default ${JSON.stringify(`data:application/wasm;base64,${readFileSync(path).toString('base64')}`)};`
    }
    return null
  },
}]
const bundle = clientBundle(import.meta.dirname, ['lib/types/index.js'])
export default (options: Parameters<typeof bundle>[0]): UserConfig[] => bundle(options).flatMap(config => {
  if (!config.name?.endsWith('/client')) return [config]
  const viewers = [
    { name: 'MoleculeTable', source: 'molecule/MoleculeTable' },
    { name: 'ProteinViewer', source: 'protein/ProteinViewer' },
  ]
  const proteinImport = /import\(['"]\.\.\/protein\/ProteinViewer\.(?:tsx|js)['"]\)/gu
  const interactionImport = (standalone: boolean): NonNullable<UserConfig['plugins']>[number] => ({
    name: 'transo-bio-interaction-protein-import',
    resolveId(source) {
      return source === '#transo-bio-preview-pdb' ? { id: './pdb.js', external: true } : null
    },
    transform(code, id) {
      if (!/[\\/]csv[\\/]InteractionViewer\.(?:tsx|js)$/u.test(id)) return null
      const transformed = new Rolldown.RolldownMagicString(code)
      for (const match of code.matchAll(proteinImport)) transformed.overwrite(match.index, match.index + match[0].length, standalone ? "import('#transo-bio-preview-pdb')" : "require.async('./client.ProteinViewer.js')")
      return transformed.hasChanged() ? { code: transformed.toString(), map: transformed.generateMap({ hires: true }).toString() } : null
    },
  })
  const standaloneViewers: NonNullable<UserConfig['plugins']> = [{
    name: 'transo-bio-viewer-imports',
    transform(code, id) {
      if (!/[\\/]client[\\/]apply\.(?:tsx|js)$/u.test(id)) return null
      const transformed = new Rolldown.RolldownMagicString(code)
      for (const viewer of viewers) {
        const pattern = new RegExp(`import\\(['"]\\.\\./${viewer.source}\\.(?:tsx|js)['"]\\)`, 'gu')
        for (const match of code.matchAll(pattern)) {
          transformed.overwrite(match.index, match.index + match[0].length, `require.async('./client.${viewer.name}.js')`)
        }
      }
      return transformed.hasChanged() ? { code: transformed.toString(), map: transformed.generateMap({ hires: true }).toString() } : null
    },
  }]
  // Each lazy viewer is self-contained: synchronous cross-chunk requires are not module-table entries.
  const primary = { ...config, plugins: [standaloneViewers, interactionImport(false), assets, config.plugins] }
  const emitted = options.env?.DSH_BUILD_FACE === 'client'
  const standalonePlugins = config.plugins?.filter(plugin => !plugin || typeof plugin !== 'object' || !('name' in plugin) || plugin.name !== 'dsh-client-async-chunk-require')
  const publicModules = ['csv', 'pdb'].map(module => ({
    ...config,
    name: `@transo/transo-bio-preview/${module}`,
    entry: { [module]: `${emitted ? 'lib/types' : 'src'}/${module}/index.${emitted ? 'js' : 'ts'}` },
    format: 'esm' as const,
    // The ESM require plugin handles React imports; bundle the remaining viewer dependencies.
    deps: { alwaysBundle: () => true },
    plugins: [esmExternalRequirePlugin({ external: ['react', 'react-dom', 'react/jsx-runtime'] }), interactionImport(true), assets, standalonePlugins],
    outputOptions: {
      ...config.outputOptions,
      codeSplitting: false,
      entryFileNames: `${module}.js`,
      banner: undefined,
      footer: undefined,
      intro: undefined,
    },
  }))
  return [primary, ...publicModules, ...viewers.map(viewer => ({
    ...config,
    name: `${config.name}/${viewer.name}`,
    entry: { [viewer.name]: `${emitted ? 'lib/types' : 'src'}/${viewer.source}.${emitted ? 'js' : 'tsx'}` },
    plugins: [interactionImport(false), assets, standalonePlugins],
    outputOptions: {
      ...config.outputOptions,
      codeSplitting: false,
      entryFileNames: `client.${viewer.name}.js`,
      banner: `window.__ModuleLoader__.load({ id: "@transo/transo-bio-preview", chunk: "client.${viewer.name}.js", factory: (require) => {`,
    },
  }))]
})

import { readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { transform } from 'lightningcss'
import type { UserConfig } from 'tsdown'

const cssPrefix = '\0transo-bio-css:'
const cssSuffix = '.mjs'
const clientExternal = (id: string) => /^(react|react-dom|@deepseek-ai\/cordis|@deepseek-ai\/dsh-client-[^/]+)(\/|$)/u.test(id)

export function clientBundle(packageDir: string, _libEntry: readonly string[]) {
  const { name } = JSON.parse(readFileSync(resolve(packageDir, 'package.json'), 'utf8'))
  const shared: UserConfig = {
    outDir: 'lib',
    fixedExtension: false,
    target: 'es2024',
    dts: false,
    clean: false,
    sourcemap: true,
    tsconfig: './tsconfig.standalone.json',
  }
  return (_options: Pick<UserConfig, 'env'>) => [{
    ...shared,
    name,
    entry: { index: 'src/index.ts' },
    format: 'esm',
    platform: 'node',
  }, {
    ...shared,
    name: name + '/client',
    entry: { client: 'src/client/index.ts' },
    format: 'cjs',
    platform: 'browser',
    define: { 'process.env.NODE_ENV': '"production"' },
    deps: { neverBundle: clientExternal, alwaysBundle: id => !clientExternal(id) },
    plugins: [{
      name: 'transo-inline-stylesheet',
      resolveId(source, importer) {
        if (!source.endsWith('.module.css') || !importer) return null
        return cssPrefix + relative(packageDir, resolve(importer, '..', source)) + cssSuffix
      },
      load(id) {
        if (!id.startsWith(cssPrefix)) return null
        const path = id.slice(cssPrefix.length, -cssSuffix.length)
        const file = resolve(packageDir, path)
        this.addWatchFile(file)
        const result = transform({
          filename: path,
          code: readFileSync(file),
          cssModules: { pattern: '[hash]_[local]' },
          minify: true,
        })
        const classes = Object.fromEntries(
          Object.entries(result.exports ?? {})
            .sort(([a], [b]) => a.localeCompare(b, 'en'))
            .map(([id, entry]) => [id, entry.name]),
        )
        const styleId = JSON.stringify(name + ':' + path)
        return `
          if (typeof document !== 'undefined' && !document.querySelector('style[data-plugin-css=' + JSON.stringify(${styleId}) + ']')) {
            const tag = document.createElement('style')
            tag.dataset.plugin = ${JSON.stringify(name)}
            tag.dataset.pluginCss = ${styleId}
            tag.textContent = ${JSON.stringify(result.code.toString())}
            document.head.appendChild(tag)
          }
          export default ${JSON.stringify(classes)}
        `
      },
    }],
    outputOptions: {
      codeSplitting: false,
      entryFileNames: 'client.js',
      banner: `window.__ModuleLoader__.load({ id: ${JSON.stringify(name)}, factory: (require) => {`,
      intro: 'var module = { exports: {} }; var exports = module.exports;',
      footer: 'return module.exports; } });',
    },
  }] satisfies UserConfig[]
}

import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { transform } from 'esbuild'
const modulePath = (path: string): string => fileURLToPath(new URL(`./node_modules/${path}`, import.meta.url))
const examplesDir = fileURLToPath(new URL('./', import.meta.url))
const examplesPackage = fileURLToPath(new URL('./package.json', import.meta.url))
const packageRoot = fileURLToPath(new URL('..', import.meta.url))
export default defineConfig({
  root: packageRoot,
  esbuild: false,
  // Shared source and tests are outside the examples npm project.
  server: { port: 5193, fs: { allow: [packageRoot] } },
  plugins: [{
    // Vite root is the package root, so bare imports in src/ and tests/ never walk into examples/node_modules.
    name: 'resolve-from-examples', enforce: 'pre',
    resolveId(source, importer, options) {
      if (importer === undefined || importer.includes('/node_modules/') || importer.startsWith(examplesDir)) return null
      if (source.startsWith('.') || source.startsWith('/') || source.startsWith('\0')) return null
      return this.resolve(source, examplesPackage, { ...options, skipSelf: true })
    },
  }, {
    name: 'standalone-typescript', enforce: 'pre',
    async transform(code, id) {
      const file = id.split('?')[0] ?? id
      if (file.includes('/node_modules/') || !/\.[cm]?tsx?$/u.test(file)) return null
      const output = await transform(code, { loader: file.endsWith('tsx') ? 'tsx' : 'ts', jsx: 'automatic', sourcemap: true, sourcefile: file })
      return { code: output.code, map: output.map }
    },
  }],
  optimizeDeps: {
    exclude: ['3dmol', '3dmol/build/3Dmol-min.js?raw'],
    // Standalone checkout has no Harness tsconfig.base.client.json. Giving the scanner JSX here skips that extends lookup.
    esbuildOptions: { tsconfigRaw: { compilerOptions: { jsx: 'react-jsx' } } },
  },
  publicDir: 'examples/public', assetsInclude: ['**/*.wasm'],
  resolve: { alias: [
    { find: '@transo/transo-bio-preview/csv', replacement: fileURLToPath(new URL('../src/csv/index.ts', import.meta.url)) },
    { find: '@transo/transo-bio-preview/pdb', replacement: fileURLToPath(new URL('../src/pdb/index.ts', import.meta.url)) },
    { find: '@transo/transo-bio-preview/markdown', replacement: fileURLToPath(new URL('../src/markdown/index.ts', import.meta.url)) },
    { find: '@tiptap/react', replacement: modulePath('@tiptap/react') },
    { find: '@tiptap/starter-kit', replacement: modulePath('@tiptap/starter-kit') },
    { find: '@tiptap/markdown', replacement: modulePath('@tiptap/markdown') },
    { find: '@tiptap/extension-image', replacement: modulePath('@tiptap/extension-image') },
    { find: '@tiptap/extension-mathematics', replacement: modulePath('@tiptap/extension-mathematics') },
    { find: '@tiptap/extension-table', replacement: modulePath('@tiptap/extension-table') },
    { find: '@tiptap/extension-task-list', replacement: modulePath('@tiptap/extension-task-list') },
    { find: '@tiptap/extension-task-item', replacement: modulePath('@tiptap/extension-task-item') },
    { find: '@tiptap/extension-placeholder', replacement: modulePath('@tiptap/extension-placeholder') },
    { find: /^katex$/u, replacement: modulePath('katex') },
    { find: /^@rdkit\/rdkit\/RDKit_minimal\.wasm(?=\?|$)/u, replacement: modulePath('@rdkit/rdkit/dist/RDKit_minimal.wasm') },
    { find: /^@rdkit\/rdkit$/u, replacement: modulePath('@rdkit/rdkit/dist/RDKit_minimal.js') },
    { find: /^3dmol\/build\/3Dmol-min\.js(?=\?|$)/u, replacement: modulePath('3dmol/build/3Dmol-min.js') },
    { find: 'papaparse', replacement: modulePath('papaparse/papaparse.js') },
    { find: '@testing-library/react', replacement: modulePath('@testing-library/react') },
    { find: 'react-dom', replacement: modulePath('react-dom') },
    { find: 'react', replacement: modulePath('react') },
  ] },
  test: { include: ['tests/**/*.spec.{ts,tsx}'], exclude: ['tests/dsh/**'] },
})

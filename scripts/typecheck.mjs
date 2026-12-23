import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'

const root = new URL('../', import.meta.url)
const require = createRequire(import.meta.url)
const inHarness = existsSync(new URL('../../../tsconfig.base.client.json', root))
const flags = inHarness ? ['--build'] : ['--project', 'tsconfig.typecheck.json']
const result = spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), ...flags, ...process.argv.slice(2)], {
  cwd: root,
  stdio: 'inherit',
})

if (result.error) throw result.error
process.exitCode = result.status ?? 1

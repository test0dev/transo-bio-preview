# Transo Plugin Commit & Release Rules

This repository follows the unified Transo DSH plugin standard defined in `test0dev/transo-plugin-template` and is automatically synced into `test0dev/transo-plugins` (`index.json`).

## Strict Rules for Every Update & Commit

1. **Package Manager & Build Command**:
   - Use **`pnpm`** exclusively (`pnpm install`, `pnpm build`, `pnpm typecheck`, `pnpm verify`). Do not commit `package-lock.json` or `yarn.lock`.
   - Unified build command is **`pnpm build`** (`tsdown`), producing `lib/index.js`, `lib/client.js`, and all required runtime outputs under `lib/`.
2. **Open-Source Compliance**:
   - Repository must remain **Public**.
   - `package.json` must **never** set `"private": true`, and must keep an open-source `"license"` (`"MIT"`) along with the root `LICENSE` file.
3. **Mandatory Version Bump on Every Releasable Change**:
   - Every change touching code, build artifacts, config, locale, or icon **must** bump `version` in `package.json`:
     - Default increment: **`+0.0.1`** (patch, e.g. `0.1.2` -> `0.1.3`).
     - Or explicitly set a higher stable SemVer version (`X.Y.Z`, e.g. `0.2.0`, `1.0.0`).
   - Prerelease suffixes (`-alpha`, `-beta`, `-rc`) and version reuse/downgrade are strictly forbidden.
4. **Build Before Committing & Commit `lib/` Together**:
   - After the final code edit, run `pnpm build` and `pnpm verify`.
   - If any file changes after building, rebuild before committing.
   - Stage and commit `lib/index.js` and all generated outputs under `lib/` together with source changes and the bumped `package.json`.
   - Never ignore `lib/` in `.gitignore`.
5. **Pre-Commit Hook Enforcement**:
   - `Run `pnpm hooks` once after cloning to activate `.githooks/pre-commit`. Do **not** add `prepare`/`postinstall` lifecycle scripts (they break DSH Git installation), and do **not** bypass the hook with `--no-verify`.

# React imports

Use named imports from `react` for hooks and other React APIs. Call the imported name directly, for example `useEffect(...)`. Import React types with `import type` or inline `type` specifiers. Use named imports throughout application code and examples.

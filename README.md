# Transo Bio Preview

English | [中文](README.zh.md)

## Summary

Local CSV molecule and PDB structure previews for Transo. The standalone examples and DSH adapter use the same React viewers; file contents remain local. The DSH adapter receives bytes from the existing authorized document preview.

## React modules

Import `MoleculeTable`, `parseCsv`, `hasSmilesColumn`, `CsvResult`, `en`, `zh`, and `BioPreviewLabels` from `@transo/transo-bio-preview/csv`. Import `ProteinViewer`, `pdbInfo`, `en`, `zh`, and `BioPreviewLabels` from `@transo/transo-bio-preview/pdb`. Each viewer takes complete `text`, the original `fileName`, and `labels`; use `en` or `zh`, or provide a complete `BioPreviewLabels` value. Both modules are ordinary ESM, share the consuming application's React 18 or 19, and include their own local graphics resources and styles. Styles use host DSH tokens when available and the example palette otherwise. They do not require Cordis; the optional Cordis peer belongs to the DSH adapter.

```tsx
import { MoleculeTable, en } from '@transo/transo-bio-preview/csv'
import { ProteinViewer } from '@transo/transo-bio-preview/pdb'

function Previews({ csvText, pdbText }: { csvText: string; pdbText: string }) {
  return <>
    <MoleculeTable text={csvText} fileName="molecules.csv" labels={en} />
    <ProteinViewer text={pdbText} fileName="protein.pdb" labels={en} />
  </>
}
```

## File previews

CSV trims and lowercases headers, then recognizes every header matching `/(^|[_\s-])smiles$/` (for example `SMILES`, `canonical_smiles`, `input smiles`, and `product-SMILES`). All matching columns are selected initially. The table Structures menu independently selects any CSV columns; selected cells show structures or invalid/empty notices, retain original text in their title and accessible label, and return to verbatim data when deselected. Clearing all selections shows a plain data table with display modes hidden. Grid uses an independent single selector over all columns; editing table selections clears that override and defaults to the first selected column in CSV order. Grid titles use an ID or name column when available, otherwise the row number. Fields and row order remain unchanged. Table and grid views paginate by 50 rows, and the grid can show selected fields. CSV is limited to 25 MiB, 100,000 data rows and 256 columns; oversized or malformed files are reported rather than truncated. Structures longer than 4,096 characters are reported as invalid. Ordinary CSV retains the DSH Excel preview.

PDB files show atom count and allow rotation, zoom, cartoon, stick, sphere and view reset. Protein coordinates default to cartoon; other structures default to stick. RDKit and 3Dmol run locally; the graphics canvas is isolated in a sandboxed iframe. RDKit compiles the bundled WASM through `instantiateWasm`, without fetching a remote resource. Each molecule viewer owns its runtime and bounded SVG cache. Reset restores the initial rotation, center and zoom.

For standalone examples, install Node.js and run from `examples/`:

```sh
npm ci
npm run dev
```

Open `/examples`, `/examples/molecules/atorvastatin`, or `/examples/protein` on the Vite server. The file picker reads local CSV and PDB files; the download link supplies the original content. `npm test` runs source tests and `npm run build` builds the examples. Neither command requires a Harness checkout or built DSH artifacts. Examples resolve the public module names to source files through local Vite aliases.

The viewer source tests replay English and Chinese visible-text fixtures in `tests/expected/` with `npm test` from `examples/`. They cover table/grid output, structure-column selection, invalid and empty structures, and PDB controls and invalid-file notices; molecule component fixtures use a test double. A separate real RDKit test draws the supplied atorvastatin SMILES with bundled WASM and no network access. Pagination tests cover 101 records in table and grid modes. These fixtures do not verify WebGL rendering.

DSH integration tests run from the Harness repository root with `pnpm exec vitest run packages/biotech/transo-bio-explorer/tests/dsh/loader-composition.client.spec.tsx`. They load a test-only `cordis.yml` through Loader and exercise preview selection, rendered bodies and plugin unloading; standalone `npm test` excludes this DSH-only directory.

After building the DSH client artifacts, run `node packages/biotech/transo-bio-explorer/tests/artifacts/client-bundle.mjs` from the Harness root to check the entry and lazy viewer factories against the module-table require API. This check consumes built `lib/` files and is separate from source tests. Run `node packages/biotech/transo-bio-explorer/tests/artifacts/public-exports.mjs` to import both public ESM modules through the package export map, parse the samples, and render with the consumer React instance.

The example CSV is the original `atorvastatin_analog_designs.csv` downloaded from the [Biomni task](https://biomni.phylo.bio/projects/proj_0d385645ed/tasks/sess_ae65e6e8b7d2); it has 21 records and 17 columns. The PDB sample is [1UBQ](https://www.rcsb.org/structure/1UBQ), downloaded from [RCSB PDB](https://files.rcsb.org/download/1UBQ.pdb).

## Model Experience

### File previews

#### What the model sees

The `@transo/transo-bio-preview` document previews add no tool, prompt, or Session event. File contents are displayed only to the user; existing attachment and file tools retain their own behavior.

#### Token effect

The viewers add no model-input tokens.

#### KV Cache effect

Changing display modes or structures does not change model prompt prefixes.

## Known Limitations and Deferred Work

- The DSH molecule preview requires a recognized SMILES header; it does not infer chemistry from arbitrary cells. Standalone CSV without a matching header starts as a plain data table and permits explicit column selection. The viewers display existing data and provide no property prediction, editing, or scientific validation.
- PDB graphics require browser WebGL. Initialization failures discard the failed frame and show a localized notice; reopen the file after restoring graphics support. Molecule runtime failures show a notice while preserving original cells; reopen the file to retry.
- PDF, additional structure formats, and backend processing are deferred.

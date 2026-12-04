---
description: "Local CSV molecule and protein structure previews for a dsh profile."
kind: "package-bundle"
---

# Transo Bio Preview

English | [中文](README.zh.md)

## Summary

Local CSV molecule and protein structure previews for Transo. The standalone examples and DSH adapter use the same React viewers; CSV contents remain local; recognized interaction tables download only their public PDB accession from RCSB. The DSH adapter receives bytes from the existing authorized document preview.

The package includes [third-party notices for Orca and 3Dmol.js](licenses/THIRD_PARTY_NOTICES.txt).

## Table of Contents

- [React modules](#react-modules)
- [File previews](#file-previews)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)
- [Dev Note](#dev-note)

<a id="react-modules"></a>
## React modules

Import `MoleculeTable`, `parseCsv`, `hasSmilesColumn`, `CsvResult`, `interactionStructures`, `loadPublicStructure`, `StructureLoader`, `en`, `zh`, and `BioPreviewLabels` from `@transo/transo-bio-preview/csv`. Import `ProteinViewer`, `ProteinEditor`, `ProteinDraft`, `pdbInfo`, `pdbDetails`, `PocketResidue`, `PdbLigand`, `en`, `zh`, and `BioPreviewLabels` from `@transo/transo-bio-preview/pdb`. Each viewer takes complete `text`, the original `fileName`, and `labels`; `MoleculeTable` also accepts an optional `loadStructure(accession, signal)` callback for offline coordinates, and `ProteinViewer` accepts optional exact `pocketResidues` from an interaction CSV; use `en` or `zh`, or provide a complete `BioPreviewLabels` value. Both modules are ordinary ESM; the CSV module lazily imports the independent PDB module for interaction structures. They share the consuming application's React 18 or 19, and include their own local graphics resources and styles. Styles use host DSH tokens when available and the example palette otherwise. They do not require Cordis; the optional Cordis peer belongs to the DSH adapter.

```tsx
import { MoleculeTable, en } from '@transo/transo-bio-preview/csv'
import { ProteinViewer } from '@transo/transo-bio-preview/pdb'

function Previews({ csvText, pdbText }: { csvText: string; pdbText: string }) {
  // The canvas and PNG use #f8f8f8 when bgColor is omitted.
  return <>
    <MoleculeTable text={csvText} fileName="molecules.csv" labels={en} />
    <ProteinViewer text={pdbText} fileName="protein.pdb" labels={en} bgColor="#eef4ff" />
  </>
}
```

<a id="file-previews"></a>
## File previews

CSV trims and lowercases headers, then recognizes every header matching `/(^|[_\s-])smiles$/` (for example `SMILES`, `canonical_smiles`, `input smiles`, and `product-SMILES`). All matching columns are selected initially. The table Structures menu independently selects any CSV columns; selected cells show structures or invalid/empty notices, retain original text in their title and accessible label, and return to verbatim data when deselected. Clearing all selections shows a plain data table with display modes hidden. Grid uses an independent single selector over all columns; editing table selections clears that override and defaults to the first selected column in CSV order. Grid titles use an ID or name column when available, otherwise the row number. Fields and row order remain unchanged. Table and grid views paginate by 50 rows, and the grid can show selected fields. CSV is limited to 25 MiB, 100,000 data rows and 256 columns; oversized or malformed files are reported rather than truncated. Structures longer than 4,096 characters are reported as invalid. Ordinary CSV retains the DSH Excel preview.

Interaction CSVs require the explicit `structure`, `chain`, `residue`, `interaction`, `atom_pair`, and `distance_A` headers (case-insensitive, trimmed), with a four-character public PDB accession at the start of at least one structure value. The first recognized structure loads automatically from `https://files.rcsb.org/download/{ID}.pdb`; switching structures cancels the preceding request and filters the original records without rewriting any field. Show all records includes unrecognized structure rows. Both record views paginate by 50 rows. Downloads send only the accession, omit credentials, and never upload CSV cells. A failure or invalid coordinate response preserves the table and offers Retry. `loadStructure` replaces the download for offline consumers and must honor the supplied abort signal.

Structure previews support these uncompressed coordinate formats:

| Extension | Contents | Preview | Editing |
| --- | --- | --- | --- |
| `.pdb`, `.ent` | PDB coordinates | 3D structure and ligand controls | Existing PDB atom table and source editor |
| `.cif`, `.mmcif` | PDBx/mmCIF coordinates with `_atom_site` records | Read-only 3D structure and ligand controls | Deferred |
| `.xml` | PDBML coordinates with `atom_site` records | Read-only 3D structure and ligand controls | Deferred |

CIF/mmCIF and PDBML previews use the first coordinate model and blank or `A` alternate locations. They retain rotation, spin and ligand appearance controls. These formats are not converted for writeback, and the original download retains the input file. Generic XML and CIF files containing only structure factors do not provide a coordinate preview. Gzip files must be decompressed before opening; the viewer does not decompress `.gz` automatically.

PDB files show atom count, title, chains and non-water HETATM ligand choices. Protein coordinates default to ribbons colored by secondary structure; other structures default to stick. The largest non-water HETATM residue is initially selected, without inferring its biological role. Ligands initially use green-carbon ball and stick. Click a ligand in the canvas or choose it from the list to change its visibility, stick/ball-and-stick/sphere representation, element/carbon/single coloring, bond radius and atom size in the ligand appearance panel. Appearance settings are stored separately by chain, residue number, insertion code and residue name in the current page; selection changes and coordinate edits preserve them, while opening a new file resets them. PNG captures include the current appearance; appearance settings do not modify the PDB. Pocket shows exact chain, residue name, number and insertion code from the CSV; standalone PDB instead labels residues within 5 Å as geometric neighbors, without assigning interaction classes. Cartoon, Stick and Sphere tabs share one graphics canvas and keep the current view. Other controls include pocket labels, transparent protein surface, spin, ligand focus, view reset and PNG download. RDKit and 3Dmol run locally; the graphics canvas is isolated in a sandboxed iframe. RDKit compiles the bundled WASM through `instantiateWasm`, without fetching a remote resource. Each molecule viewer owns its runtime and bounded SVG cache. Reset restores the initial rotation, center and zoom.

Writable DSH workspace `.pdb` and `.ent` files open the Atom table tab below the model. Switch to PDB source for a full-width scrolling editor. Each switch briefly shows a loading indicator before opening the selected view with the current draft and table page. The table shows 50 atoms per page. Press Enter or leave a cell to edit X/Y/Z, occupancy, or B factor without shifting other PDB columns or records. The source editor updates the table and model after all atom coordinates parse and at least one atom remains. The last valid model stays visible while the source is invalid. Valid edits save automatically to the original file, and conflicts or failed saves keep the draft. Outside files and Sessions without a writable policy remain viewable.

`.md` and `.markdown` files open in the Tiptap Markdown editor with the complete file loaded. It is editable and ranks ahead of the built-in Markdown renderer, which remains available from the viewer menu. Unloading the plugin restores that built-in renderer.

The editor's image button opens the file picker and embeds the selected images at the cursor.

For standalone examples, install Node.js and run from the repository root:

```sh
pnpm --dir examples install
pnpm dev
```

Open `/examples`, `/examples/molecules/atorvastatin`, `/examples/protein`, `/examples/protein/urat1`, or `/examples/interactions/urat1` on the Vite server. The format examples at `/examples/protein/formats/pdb`, `/examples/protein/formats/ent`, `/examples/protein/formats/cif`, `/examples/protein/formats/mmcif` and `/examples/protein/formats/xml` use 3VW9 coordinates. The URAT1 interaction route supplies bundled 9IRX/9IRW coordinates through `loadStructure`, so switching and graphics work without RCSB access. Other interaction files use the public resolver. The file picker reads local CSV and the coordinate formats listed above; the original download remains available. PDB edits stay in the page, and **Download edited PDB** exports the last valid draft as a copy. `pnpm test` runs source tests and `pnpm run build` builds the examples. Neither command requires a Harness checkout or built DSH artifacts. Examples resolve the public module names to source files through local Vite aliases.

The viewer source tests replay English and Chinese visible-text fixtures in `tests/expected/` with `pnpm test` from `examples/`. They cover table/grid output, structure-column selection, invalid and empty structures, and PDB controls and invalid-file notices; molecule component fixtures use a test double. A separate real RDKit test draws the supplied atorvastatin SMILES with bundled WASM and no network access. Pagination tests cover 101 records in table and grid modes. These fixtures do not verify WebGL rendering.

Run `pnpm run typecheck` from `examples/` to check the example app, the viewer source it imports, and the standalone tests without emitting files. In the Harness workspace, run `pnpm run typecheck` from the submodule root to compile the package and its TypeScript project references.

DSH integration tests run from the Harness repository root with `pnpm exec vitest run packages/biotech/transo-bio-preview/tests/dsh/loader-composition.client.spec.tsx`. They load a test-only `cordis.yml` through Loader and exercise preview selection, rendered bodies and plugin unloading; standalone `pnpm test` excludes this DSH-only directory.

After building the DSH client artifacts, run `node packages/biotech/transo-bio-preview/tests/artifacts/client-bundle.mjs` from the Harness root to check the entry and lazy viewer factories against the module-table require API. This check consumes built `lib/` files and is separate from source tests. Run `node packages/biotech/transo-bio-preview/tests/artifacts/public-exports.mjs` to import both public ESM modules through the package export map, parse the samples, and render with the consumer React instance.

The URAT1 CSV contains 38 original interaction records from the [Biomni task](https://biomni.phylo.bio/projects/proj_0d385645ed/tasks/sess_00f8b7474e09); its separate HTML viewer supplies the layout reference. Bundled [9IRX](https://files.rcsb.org/download/9IRX.pdb) and [9IRW](https://files.rcsb.org/download/9IRW.pdb) coordinates contain R75 A601 (22 atoms) and URC A701 (12 atoms), respectively.

The molecule example CSV is the original `atorvastatin_analog_designs.csv` downloaded from the [Biomni task](https://biomni.phylo.bio/projects/proj_0d385645ed/tasks/sess_ae65e6e8b7d2); it has 21 records and 17 columns. The PDB sample is [1UBQ](https://www.rcsb.org/structure/1UBQ), downloaded from [RCSB PDB](https://files.rcsb.org/download/1UBQ.pdb). The format examples use [3VW9](https://www.rcsb.org/structure/3VW9); the XML sample was decompressed from the supplied archive, with its compressed original retained. This sample preparation does not add automatic decompression to the viewer.

## Model Experience

### File previews

#### What the model sees

The `@transo/transo-bio-preview` document previews add no tool, prompt, or Session event. File contents are displayed only to the user; existing attachment and file tools retain their own behavior.

#### Token effect

The viewers add no model-input tokens.

#### KV Cache effect

Changing display modes or structures does not change model prompt prefixes.

## Known Limitations and Deferred Work

- The DSH CSV preview requires a recognized SMILES header or the explicit interaction schema with a public PDB accession; it does not infer chemistry from arbitrary cells. Standalone CSV without a matching header starts as a plain data table and permits explicit column selection. Public structures require network access unless a loader supplies local coordinates. The CSV viewers display existing data and provide no property prediction, editing, or scientific validation. PDB editing checks coordinate fields and does not validate chemistry or rewrite atom references.
- Protein structure graphics require browser WebGL. Initialization failures discard the failed frame and show a localized notice; reopen the file after restoring graphics support. Molecule runtime failures show a notice while preserving original cells; reopen the file to retry.
- TODO: BinaryCIF (`.bcif`), structure-factor visualization, automatic gzip (`.gz`) decompression, and editing or writeback for formats other than PDB (`.pdb`/`.ent`) are deferred. A `.cif` extension alone does not imply atomic coordinates; structure-factor CIF files have no coordinate preview.
- TODO: PDF preview, other unsupported structure formats, and backend processing remain deferred.

<a id="dev-note"></a>
### Dev Note

None.

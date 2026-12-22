# Transo Bio Preview

English | [中文](README.zh.md)

Interactive previews and editing for local molecular CSV datasets, ligand interaction tables, and 3D protein structures.

## 2D Molecule Preview (CSV / SMILES)

- **Automatic SMILES detection**: Detects columns whose headers end with `smiles` (e.g. `SMILES`, `canonical_smiles`, `input smiles`, `product-SMILES`) and renders 2D molecular structures locally.
- **Table & Grid views**: Switch between paginated table and grid views (50 rows per page).
- **Flexible column selection**: Select or deselect any CSV columns as structure columns in table view; independently pick the structure column and displayed attributes in grid view.
- **Validation & limits**: Preserves original cell text on hover, flags empty or invalid structures, and supports files up to 25 MiB, 100,000 rows, and 256 columns.

## Ligand Interaction Preview (Interaction CSV)

- **Automatic interaction schema detection**: Recognizes CSV files containing `structure`, `chain`, `residue`, `interaction`, `atom_pair`, and `distance_A` headers with public PDB accessions.
- **Linked 3D structure & pocket highlighting**: Loads the corresponding structure from RCSB PDB, highlights exact pocket residues from the CSV in 3D, and lets you switch structures or view all records.

## 3D Protein Structure Preview

Supports the following uncompressed coordinate formats:

| Format | Preview | Editing |
| --- | --- | --- |
| `.pdb` / `.ent` | 3D structure, surface, and ligand controls | Atom table & PDB source editor |
| `.cif` / `.mmcif` | 3D structure, surface, and ligand controls (read-only) | — |
| `.xml` (PDBML) | 3D structure, surface, and ligand controls (read-only) | — |

- **Multiple representations**: Switch seamlessly between **Ribbon**, **Stick**, and **Sphere** modes while keeping the current camera view; displays atom count, title, chains, and non-water ligands.
- **Ribbon & surface styling**: Customize ribbon coloring (secondary structure, by chain, single color, rainbow), thickness, width, and cross-section; toggle a protein surface with adjustable transparency and coloring (blue, secondary structure, white, hydrophobicity).
- **Per-ligand appearance controls**: Pick a ligand from the canvas or dropdown to configure visibility, representation (stick, ball-and-stick, sphere), coloring (by element, custom carbon, single color), bond radius, and atom size independently for each ligand.
- **Pocket & camera controls**: Use Ligand and pocket to control residue highlighting and labels separately. Standalone structures highlight neighbors within 5 Å of the ligand. Interaction CSV files also show labels for the specified residues by default. Rotate, zoom, pan, toggle spin, focus ligand, reset view, customize canvas background, and export PNG (with optional transparent background).

## PDB Editing

- **Dual-view editor**: Writable workspace `.pdb` and `.ent` files support both a paginated **Atom table** (edit X/Y/Z coordinates, occupancy, and B factor without shifting other columns) and a **PDB source** editor.
- **Live preview & auto-save**: Valid edits update the 3D model in real time and save back to the file automatically; invalid syntax or save conflicts preserve the current draft and keep the last valid model visible.

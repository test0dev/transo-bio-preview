/** Standalone PDB preview, coordinate metadata and localized labels; no Cordis runtime is required. */
export { ProteinEditor, ProteinViewer } from '../protein/ProteinViewer.tsx'
export type { ProteinDraft, ProteinEditorProps } from '../protein/ProteinEditor.tsx'
export { pdbInfo, pdbDetails, type PocketResidue, type PdbLigand } from '../protein/info.ts'
export { en, zh, type BioExplorerLabels as BioPreviewLabels } from '../locale.ts'

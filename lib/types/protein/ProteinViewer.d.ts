import type { BioExplorerLabels } from '../locale.ts';
import type { PocketResidue } from './info.ts';
import { type ProteinEditorProps } from './ProteinEditor.tsx';
interface ProteinProps {
    text: string;
    fileName: string;
    labels: BioExplorerLabels;
    pocketResidues?: PocketResidue[] | undefined;
    bgColor?: string | undefined;
    live?: boolean;
}
/**
 * Display PDB/ENT, coordinate CIF/mmCIF or PDBML XML using an isolated local graphics runtime.
 * @param props - Complete structure text, filename and labels. CIF/PDBML use the first model and blank/A alternative locations. `pocketResidues` selects exact CSV residues when supplied. Otherwise the pocket highlights neighbors within 5 Å. Residue labels start visible for CSV selections only. `bgColor` accepts a 3Dmol color string and defaults to `#f8f8f8`. The background selector overrides it until Default is selected; canvas and PNG updates preserve the view. `live` updates the structure inside the current frame while editing one file.
 * @returns Structure metadata, ligand choices and representation tabs sharing one canvas, or a localized invalid-file notice. The largest non-water HETATM residue is initially selected. The ligand choice remains editable.
 */
export declare function ProteinViewer(props: ProteinProps): import("react").JSX.Element;
/**
 * Display the last valid structure above tabs for its atom table and PDB source.
 * @param props - original PDB, current draft and the owner's edit callbacks.
 * @returns one model and the editors that update it.
 */
export declare function ProteinEditor(props: ProteinEditorProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=ProteinViewer.d.ts.map
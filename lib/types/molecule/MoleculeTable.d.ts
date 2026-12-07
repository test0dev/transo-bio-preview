import type { BioExplorerLabels } from '../locale.ts';
import { type StructureLoader } from '../csv/interactions.ts';
/**
 * Display CSV molecules and their original fields.
 * @param props - Complete CSV contents, original filename and labels; optional loadStructure replaces public RCSB downloads for interaction CSVs.
 * @returns An interaction model and original records, a 50-row molecule table/grid, or a parsing notice.
 */
export declare function MoleculeTable({ text, fileName, labels, loadStructure }: {
    text: string;
    fileName: string;
    labels: BioExplorerLabels;
    loadStructure?: StructureLoader | undefined;
}): import("react").JSX.Element;
//# sourceMappingURL=MoleculeTable.d.ts.map
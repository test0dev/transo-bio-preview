import type { BioExplorerLabels } from '../locale.ts';
import { type InteractionStructure, type StructureLoader } from './interactions.ts';
/**
 * Display explicit interaction CSV groups with public structures and unchanged original records.
 * @param props - Validated original cells, recognized groups and labels; an optional loader replaces RCSB downloads for offline consumers.
 * @returns Structure switching, an independently cancellable viewer and a 50-row original-data table that survives loading failures.
 */
export declare function InteractionViewer({ headers, rows, groups, fileName, labels, loadStructure }: {
    headers: string[];
    rows: string[][];
    groups: InteractionStructure[];
    fileName: string;
    labels: BioExplorerLabels;
    loadStructure?: StructureLoader | undefined;
}): import("react").JSX.Element | null;
//# sourceMappingURL=InteractionViewer.d.ts.map
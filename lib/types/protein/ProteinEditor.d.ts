import type { BioExplorerLabels } from '../locale.ts';
/** Editor state supplied by a tab or a local example. */
export interface ProteinDraft {
    readonly text: string;
    readonly validText: string | undefined;
    readonly status: 'invalid' | 'saving' | 'saved' | 'conflict' | 'failed' | 'local';
    readonly writing: boolean;
}
/** Complete PDB source and renderer-owned editing callbacks. */
export interface ProteinEditorProps {
    readonly text: string;
    readonly fileName: string;
    readonly labels: BioExplorerLabels;
    readonly draft: ProteinDraft | undefined;
    readonly edit: (text: string, valid: boolean) => void;
    readonly hold?: (pending: boolean) => void;
    readonly retry?: () => void;
    readonly discard?: () => void;
}
/**
 * Switch between synchronized atom and source editors while retaining the current draft.
 * @param props - original PDB, current draft, and its owner callbacks.
 * @returns synchronized editors with the draft's persistence status.
 */
export declare function ProteinEditPanel({ text, labels, draft, edit, hold, retry, discard }: ProteinEditorProps): import("react").JSX.Element;
//# sourceMappingURL=ProteinEditor.d.ts.map
import type { BioExplorerLabels } from '../locale.ts';
/** Draft retained by a document tab or a local example. */
export interface MarkdownDraft {
    readonly text: string;
    readonly validText: string | undefined;
    readonly status: 'invalid' | 'saving' | 'saved' | 'conflict' | 'failed' | 'local';
    readonly writing: boolean;
}
/** Complete Markdown source and the owning preview's editor callbacks. */
export interface MarkdownEditorProps {
    readonly text: string;
    readonly fileName: string;
    readonly labels: BioExplorerLabels;
    readonly draft?: MarkdownDraft | undefined;
    readonly edit?: ((text: string, valid: boolean) => void) | undefined;
    readonly hold?: ((pending: boolean) => void) | undefined;
    readonly retry?: (() => void) | undefined;
    readonly discard?: (() => void) | undefined;
}
/**
 * Official Tiptap Simple Editor for a complete Markdown file.
 * @param props - original Markdown, current draft, and owner callbacks.
 * @returns the editable document, or a read-only editor when the file cannot be saved.
 */
export declare function MarkdownEditor({ text, fileName, labels, draft, edit, hold, retry, discard }: MarkdownEditorProps): import("react").JSX.Element;
//# sourceMappingURL=MarkdownEditor.d.ts.map
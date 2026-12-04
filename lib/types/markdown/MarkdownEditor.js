import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from 'react';
import { SimpleEditor } from "./simple/components/tiptap-templates/simple/simple-editor.js";
import styles from './MarkdownEditor.module.css';
/**
 * Official Tiptap Simple Editor for a complete Markdown file.
 * @param props - original Markdown, current draft, and owner callbacks.
 * @returns the editable document, or a read-only editor when the file cannot be saved.
 */
export function MarkdownEditor({ text, fileName, labels, draft, edit, hold, retry, discard }) {
    const source = draft?.text ?? text;
    const writable = edit !== undefined;
    useEffect(() => () => { hold?.(false); }, [hold]);
    const message = draft === undefined ? undefined : labels[draft.status === 'local' ? 'editLocal'
        : draft.status === 'invalid' ? 'editInvalid' : draft.status === 'saving' ? 'editSaving'
            : draft.status === 'saved' ? 'editSaved' : draft.status === 'conflict' ? 'editConflict' : 'editFailed'];
    return (_jsxs("section", { className: styles.host, "aria-label": `${labels.markdownEditor} · ${fileName}`, children: [_jsx(SimpleEditor, { content: source, editable: writable, labels: labels, onHold: hold, onChange: next => { edit?.(next, true); } }), message !== undefined && _jsx("p", { className: styles.status, role: "status", children: message }), draft?.status === 'failed' && retry !== undefined && _jsx("button", { type: "button", className: styles.command, onClick: retry, children: labels.retry }), (draft?.status === 'conflict' || draft?.status === 'failed') && discard !== undefined
                && _jsx("button", { type: "button", className: styles.command, onClick: discard, children: labels.editDiscard })] }));
}
//# sourceMappingURL=MarkdownEditor.js.map
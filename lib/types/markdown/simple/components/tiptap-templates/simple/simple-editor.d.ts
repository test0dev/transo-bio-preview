import type { BioExplorerLabels } from "../../../../../locale.ts";
import "../../tiptap-node/blockquote-node/blockquote-node.css";
import "../../tiptap-node/code-block-node/code-block-node.css";
import "../../tiptap-node/horizontal-rule-node/horizontal-rule-node.css";
import "../../tiptap-node/list-node/list-node.css";
import "../../tiptap-node/image-node/image-node.css";
import "../../tiptap-node/heading-node/heading-node.css";
import "../../tiptap-node/paragraph-node/paragraph-node.css";
import "./simple-editor.css";
import "../../../tokens.css";
/** Markdown file bound to the official Simple Editor surface. */
export interface SimpleEditorProps {
    readonly content: string;
    readonly editable?: boolean;
    readonly labels: BioExplorerLabels;
    readonly onChange?: (markdown: string) => void;
    readonly onHold?: ((pending: boolean) => void) | undefined;
}
export declare function SimpleEditor({ content, editable, labels, onChange, onHold }: SimpleEditorProps): import("react").JSX.Element;
//# sourceMappingURL=simple-editor.d.ts.map
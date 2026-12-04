import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useTiptapEditor } from "../../../hooks/use-tiptap-editor";
import { Button } from "../../tiptap-ui-primitive/button";
import { Toolbar, ToolbarGroup, ToolbarSeparator, } from "../../tiptap-ui-primitive/toolbar";
import { BlockquoteButton } from "../../tiptap-ui/blockquote-button";
import { HeadingButton } from "../../tiptap-ui/heading-button";
import { ImageUploadButton } from "../../tiptap-ui/image-upload-button";
import { LinkPopover } from "../../tiptap-ui/link-popover";
import { ListButton } from "../../tiptap-ui/list-button";
import { MarkButton } from "../../tiptap-ui/mark-button";
// Toolbar layout adapted from Orca's RichMarkdownToolbar (MIT).
// https://github.com/stablyai/orca/blob/347a565acad469557b40039e2bad28fb405c35a8/src/renderer/src/components/editor/rich-markdown/commands/RichMarkdownToolbar.tsx
export function MarkdownToolbar({ labels }) {
    const { editor } = useTiptapEditor();
    const canEdit = editor?.isEditable === true;
    const isParagraph = editor?.isActive("paragraph") === true;
    return (_jsxs(Toolbar, { className: "simple-editor-toolbar", "aria-label": "Markdown formatting", children: [_jsxs(ToolbarGroup, { "aria-label": "Headings", children: [_jsx(Button, { type: "button", "data-style": "ghost", "data-active-state": isParagraph ? "on" : "off", "aria-label": "Body text", tooltip: "Body text", disabled: !canEdit || (!isParagraph && !editor.can().setParagraph()), "aria-pressed": isParagraph, onMouseDown: event => event.preventDefault(), onClick: () => editor?.chain().focus().setParagraph().run(), children: _jsx("span", { "aria-hidden": "true", className: "simple-editor-toolbar-symbol", children: "\u00B6" }) }), _jsx(HeadingButton, { level: 1 }), _jsx(HeadingButton, { level: 2 }), _jsx(HeadingButton, { level: 3 })] }), _jsx(ToolbarSeparator, {}), _jsxs(ToolbarGroup, { "aria-label": "Text styles", children: [_jsx(MarkButton, { type: "bold" }), _jsx(MarkButton, { type: "italic" }), _jsx(MarkButton, { type: "strike" })] }), _jsx(ToolbarSeparator, {}), _jsxs(ToolbarGroup, { "aria-label": "Lists", children: [_jsx(ListButton, { type: "bulletList" }), _jsx(ListButton, { type: "orderedList" }), _jsx(ListButton, { type: "taskList" })] }), _jsx(ToolbarSeparator, {}), _jsxs(ToolbarGroup, { "aria-label": "Insert", children: [_jsx(BlockquoteButton, {}), _jsx(LinkPopover, {}), _jsx(ImageUploadButton, { labels: labels })] })] }));
}
//# sourceMappingURL=markdown-toolbar.js.map
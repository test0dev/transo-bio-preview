import type { BioExplorerLabels } from "../../../../../locale.ts"
import { useTiptapEditor } from "../../../hooks/use-tiptap-editor"
import { Button } from "../../tiptap-ui-primitive/button"
import {
  Toolbar,
  ToolbarGroup,
  ToolbarSeparator,
} from "../../tiptap-ui-primitive/toolbar"
import { BlockquoteButton } from "../../tiptap-ui/blockquote-button"
import { HeadingButton } from "../../tiptap-ui/heading-button"
import { ImageUploadButton } from "../../tiptap-ui/image-upload-button"
import { LinkPopover } from "../../tiptap-ui/link-popover"
import { ListButton } from "../../tiptap-ui/list-button"
import { MarkButton } from "../../tiptap-ui/mark-button"

// Toolbar layout adapted from Orca's RichMarkdownToolbar (MIT).
// https://github.com/stablyai/orca/blob/347a565acad469557b40039e2bad28fb405c35a8/src/renderer/src/components/editor/rich-markdown/commands/RichMarkdownToolbar.tsx
export function MarkdownToolbar({ labels }: { labels: BioExplorerLabels }) {
  const { editor } = useTiptapEditor()
  const canEdit = editor?.isEditable === true
  const isParagraph = editor?.isActive("paragraph") === true

  return (
    <Toolbar className="simple-editor-toolbar" aria-label="Markdown formatting">
      <ToolbarGroup aria-label="Headings">
        <Button
          type="button"
          data-style="ghost"
          data-active-state={isParagraph ? "on" : "off"}
          aria-label="Body text"
          tooltip="Body text"
          disabled={!canEdit || (!isParagraph && !editor.can().setParagraph())}
          aria-pressed={isParagraph}
          onMouseDown={event => event.preventDefault()}
          onClick={() => editor?.chain().focus().setParagraph().run()}
        >
          <span aria-hidden="true" className="simple-editor-toolbar-symbol">¶</span>
        </Button>
        <HeadingButton level={1} />
        <HeadingButton level={2} />
        <HeadingButton level={3} />
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarGroup aria-label="Text styles">
        <MarkButton type="bold" />
        <MarkButton type="italic" />
        <MarkButton type="strike" />
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarGroup aria-label="Lists">
        <ListButton type="bulletList" />
        <ListButton type="orderedList" />
        <ListButton type="taskList" />
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarGroup aria-label="Insert">
        <BlockquoteButton />
        <LinkPopover />
        <ImageUploadButton labels={labels} />
      </ToolbarGroup>
    </Toolbar>
  )
}

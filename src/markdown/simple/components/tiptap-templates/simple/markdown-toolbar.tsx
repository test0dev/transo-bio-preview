import type { ChainedCommands } from "@tiptap/react"
import { useTiptapEditor } from "../../../hooks/use-tiptap-editor"
import { Button } from "../../tiptap-ui-primitive/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../tiptap-ui-primitive/dropdown-menu"
import {
  Toolbar,
  ToolbarGroup,
  ToolbarSeparator,
} from "../../tiptap-ui-primitive/toolbar"
import { BlockquoteButton } from "../../tiptap-ui/blockquote-button"
import { ColorHighlightPopover } from "../../tiptap-ui/color-highlight-popover"
import { HeadingButton } from "../../tiptap-ui/heading-button"
import { ImageUploadButton } from "../../tiptap-ui/image-upload-button"
import { LinkPopover } from "../../tiptap-ui/link-popover"
import { ListButton } from "../../tiptap-ui/list-button"
import { MarkButton } from "../../tiptap-ui/mark-button"
import { ThemeToggle } from "./theme-toggle"

const moreCommands: readonly {
  label: string
  command: (chain: ChainedCommands) => ChainedCommands
}[] = [
  { label: "Undo", command: chain => chain.undo() },
  { label: "Redo", command: chain => chain.redo() },
  { label: "Heading 4", command: chain => chain.toggleHeading({ level: 4 }) },
  { label: "Code block", command: chain => chain.toggleCodeBlock() },
  { label: "Inline code", command: chain => chain.toggleCode() },
  { label: "Underline", command: chain => chain.toggleUnderline() },
  { label: "Superscript", command: chain => chain.toggleSuperscript() },
  { label: "Subscript", command: chain => chain.toggleSubscript() },
  { label: "Align left", command: chain => chain.setTextAlign("left") },
  { label: "Align center", command: chain => chain.setTextAlign("center") },
  { label: "Align right", command: chain => chain.setTextAlign("right") },
  { label: "Align justify", command: chain => chain.setTextAlign("justify") },
]

// Toolbar layout adapted from Orca's RichMarkdownToolbar (MIT).
// https://github.com/stablyai/orca/blob/347a565acad469557b40039e2bad28fb405c35a8/src/renderer/src/components/editor/rich-markdown/commands/RichMarkdownToolbar.tsx
export function MarkdownToolbar({ dark, onToggleTheme }: {
  dark: boolean
  onToggleTheme: () => void
}) {
  const { editor } = useTiptapEditor()
  const canEdit = editor?.isEditable === true
  const isParagraph = editor?.isActive("paragraph") === true

  return (
    <Toolbar className="simple-editor-toolbar" aria-label="Markdown formatting">
      <div className="simple-editor-toolbar-actions">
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
        <ToolbarGroup aria-label="Insert and format">
          <BlockquoteButton />
          <LinkPopover />
          <ImageUploadButton />
          <ColorHighlightPopover />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" data-style="ghost" aria-label="More formatting" tooltip="More formatting" disabled={!canEdit}>
                <span aria-hidden="true" className="simple-editor-toolbar-symbol">…</span>
              </Button>
            </DropdownMenuTrigger>
            {editor && (
              <DropdownMenuContent
                portal
                align="end"
                onCloseAutoFocus={event => {
                  if (editor.isFocused) event.preventDefault()
                }}
                className={dark ? "simple-editor-toolbar-menu dark" : "simple-editor-toolbar-menu"}
              >
                {moreCommands.map(({ label, command }) => (
                  <DropdownMenuItem
                    key={label}
                    disabled={!command(editor.can().chain()).run()}
                    onSelect={() => command(editor.chain().focus()).run()}
                  >
                    {label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            )}
          </DropdownMenu>
        </ToolbarGroup>
      </div>
      <ToolbarGroup className="simple-editor-toolbar-theme" aria-label="Appearance">
        <ThemeToggle dark={dark} onToggle={onToggleTheme} />
      </ToolbarGroup>
    </Toolbar>
  )
}

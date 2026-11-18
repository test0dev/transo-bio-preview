"use client"

import { useEffect, useRef } from "react"
import { EditorContent, EditorContext, useEditor } from "@tiptap/react"

// --- Tiptap Core Extensions ---
import { StarterKit } from "@tiptap/starter-kit"
import { Image } from "@tiptap/extension-image"
import { TaskItem, TaskList } from "@tiptap/extension-list"
import { TextAlign } from "@tiptap/extension-text-align"
import { Typography } from "@tiptap/extension-typography"
import { Highlight } from "@tiptap/extension-highlight"
import { Subscript } from "@tiptap/extension-subscript"
import { Superscript } from "@tiptap/extension-superscript"
import { Selection } from "@tiptap/extensions"
import { Markdown } from "@tiptap/markdown"

// --- Tiptap Node ---
import { ImageUploadNode } from "../../tiptap-node/image-upload-node/image-upload-node-extension"
import { HorizontalRule } from "../../tiptap-node/horizontal-rule-node/horizontal-rule-node-extension"
import "../../tiptap-node/blockquote-node/blockquote-node.css"
import "../../tiptap-node/code-block-node/code-block-node.css"
import "../../tiptap-node/horizontal-rule-node/horizontal-rule-node.css"
import "../../tiptap-node/list-node/list-node.css"
import "../../tiptap-node/image-node/image-node.css"
import "../../tiptap-node/heading-node/heading-node.css"
import "../../tiptap-node/paragraph-node/paragraph-node.css"

import { MarkdownToolbar } from "./markdown-toolbar"
import { useEditorTheme } from "./theme-toggle"

// --- Lib ---
import { handleImageUpload, MAX_FILE_SIZE } from "../../../lib/tiptap-utils"

// --- Styles ---
import "./simple-editor.css"
import "../../../tokens.css"

/** Markdown file bound to the official Simple Editor surface. */
export interface SimpleEditorProps {
  readonly content: string
  readonly editable?: boolean
  readonly ariaLabel?: string
  readonly onChange?: (markdown: string) => void
  readonly onHold?: (pending: boolean) => void
}

export function SimpleEditor({ content, editable = true, ariaLabel = "Main content area, start typing to enter text.", onChange, onHold }: SimpleEditorProps) {
  const [dark, setDark] = useEditorTheme()
  const sourceRef = useRef(content)
  const changeRef = useRef(onChange)
  const holdRef = useRef(onHold)
  changeRef.current = onChange
  holdRef.current = onHold

  const editor = useEditor({
    // Start after commit so a suspended render cannot outlive its editor.
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    editable,
    content,
    contentType: "markdown",
    editorProps: {
      attributes: {
        autocomplete: "off",
        autocorrect: "off",
        autocapitalize: "off",
        "aria-label": ariaLabel,
        class: "simple-editor",
      },
      handleDOMEvents: {
        compositionstart: () => { holdRef.current?.(true); return false },
        compositionend: () => { holdRef.current?.(false); return false },
      },
    },
    onCreate: ({ editor: current }) => { sourceRef.current = current.getMarkdown() },
    onUpdate: ({ editor: current, transaction }) => {
      if (!transaction.docChanged) return
      const next = current.getMarkdown()
      if (next === sourceRef.current) return
      sourceRef.current = next
      changeRef.current?.(next)
    },
    extensions: [
      StarterKit.configure({
        horizontalRule: false,
        link: {
          openOnClick: false,
          enableClickSelection: true,
        },
      }),
      Markdown,
      HorizontalRule,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Highlight.configure({ multicolor: true }),
      Image.configure({ allowBase64: true }),
      Typography,
      Superscript,
      Subscript,
      Selection,
      ImageUploadNode.configure({
        accept: "image/*",
        maxSize: MAX_FILE_SIZE,
        limit: 3,
        upload: handleImageUpload,
        onError: (error) => console.error("Upload failed:", error),
      }),
    ],
  }, [ariaLabel, editable])

  useEffect(() => {
    if (editor === null || editor.isDestroyed || content === sourceRef.current || editor.getMarkdown() === content) return
    editor.commands.setContent(content, { contentType: "markdown", emitUpdate: false })
    sourceRef.current = editor.getMarkdown()
  }, [content, editor])

  return (
    <div className={dark ? "simple-editor-wrapper dark" : "simple-editor-wrapper"}>
      <EditorContext.Provider value={{ editor }}>
        <MarkdownToolbar dark={dark} onToggleTheme={() => setDark(current => !current)} />
        <EditorContent
          editor={editor}
          role="presentation"
          className="simple-editor-content"
        />
      </EditorContext.Provider>
    </div>
  )
}

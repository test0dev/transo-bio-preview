"use client"

import { useEffect, useRef, useState } from "react"
import { EditorContent, EditorContext, useEditor } from "@tiptap/react"
import { Selection } from "@tiptap/extensions"
import "katex/dist/katex.min.css"
import type { BioExplorerLabels } from "../../../../../locale.ts"
import { createMarkdownExtensions } from "../../../../extensions.ts"
import { ImageSourceContext } from "../../../../image-source.tsx"

// --- Tiptap Node ---
import { ImageUploadNode } from "../../tiptap-node/image-upload-node/image-upload-node-extension"
import "../../tiptap-node/blockquote-node/blockquote-node.css"
import "../../tiptap-node/code-block-node/code-block-node.css"
import "../../tiptap-node/horizontal-rule-node/horizontal-rule-node.css"
import "../../tiptap-node/list-node/list-node.css"
import "../../tiptap-node/image-node/image-node.css"
import "../../tiptap-node/heading-node/heading-node.css"
import "../../tiptap-node/paragraph-node/paragraph-node.css"
import "../../tiptap-node/table-node/table-node.css"
import "../../tiptap-node/math-node/math-node.css"

import { MarkdownToolbar } from "./markdown-toolbar"

// --- Lib ---
import { handleImageUpload, MAX_FILE_SIZE, MAX_IMAGE_UPLOAD_FILES } from "../../../lib/tiptap-utils"

// --- Styles ---
import "./simple-editor.css"
import "../../../tokens.css"

/** Markdown file bound to the official Simple Editor surface. */
export interface SimpleEditorProps {
  readonly content: string
  readonly editable?: boolean
  readonly labels: BioExplorerLabels
  readonly resolveImage?: ((source: string) => string | undefined) | undefined
  readonly onChange?: (markdown: string) => void
  readonly onHold?: ((pending: boolean) => void) | undefined
}

interface MathEditState {
  readonly kind: "inline" | "block"
  readonly pos: number
  readonly latex: string
}

export function SimpleEditor({ content, editable = true, labels, resolveImage, onChange, onHold }: SimpleEditorProps) {
  const ariaLabel = labels.markdownEditor
  const initialContentRef = useRef(content)
  const syncedRef = useRef(content)
  const serializedRef = useRef<string>()
  const changeRef = useRef(onChange)
  const holdRef = useRef(onHold)
  const imageRef = useRef(resolveImage)
  const editableRef = useRef(editable)
  changeRef.current = onChange
  holdRef.current = onHold
  imageRef.current = resolveImage
  editableRef.current = editable
  const [mathEdit, setMathEdit] = useState<MathEditState | null>(null)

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
    onCreate: ({ editor: current }) => {
      syncedRef.current = initialContentRef.current
      serializedRef.current = current.getMarkdown()
    },
    onUpdate: ({ editor: current, transaction }) => {
      if (!transaction.docChanged) return
      const next = current.getMarkdown()
      if (next === serializedRef.current) return
      serializedRef.current = next
      syncedRef.current = next
      changeRef.current?.(next)
    },
    extensions: createMarkdownExtensions({
      resolveImage: source => imageRef.current === undefined ? source : imageRef.current(source),
      onMathClick: (kind, node, pos) => {
        if (!editableRef.current) return
        setMathEdit({ kind, pos, latex: typeof node.attrs.latex === "string" ? node.attrs.latex : "" })
      },
      extra: [
        Selection,
        ImageUploadNode.configure({
          accept: "image/*",
          maxSize: MAX_FILE_SIZE,
          limit: MAX_IMAGE_UPLOAD_FILES,
          upload: handleImageUpload,
          onError: (error) => console.error("Upload failed:", error),
        }),
      ],
    }),
  }, [ariaLabel, editable])

  useEffect(() => {
    if (
      editor === null
      || editor.isDestroyed
      || content === syncedRef.current
      || content === serializedRef.current
      || editor.getMarkdown() === content
    ) return
    editor.commands.setContent(content, { contentType: "markdown", emitUpdate: false })
    syncedRef.current = content
    serializedRef.current = editor.getMarkdown()
  }, [content, editor])

  function applyMathEdit() {
    if (editor === null || mathEdit === null) return
    const nextLatex = mathEdit.latex.trim()
    if (nextLatex.length > 0) {
      if (mathEdit.kind === "block") editor.chain().focus().updateBlockMath({ pos: mathEdit.pos, latex: nextLatex }).run()
      else editor.chain().focus().updateInlineMath({ pos: mathEdit.pos, latex: nextLatex }).run()
    }
    setMathEdit(null)
  }

  return (
    <div className="simple-editor-wrapper">
      <EditorContext.Provider value={{ editor }}>
        <MarkdownToolbar labels={labels} />
        {mathEdit !== null && editable && (
          <form
            className="simple-editor-math-bar"
            aria-label="LaTeX"
            onSubmit={event => {
              event.preventDefault()
              applyMathEdit()
            }}
          >
            {mathEdit.kind === "block" ? (
              <textarea
                className="simple-editor-math-input"
                aria-label="LaTeX"
                rows={3}
                value={mathEdit.latex}
                autoFocus
                onChange={event => { setMathEdit({ ...mathEdit, latex: event.target.value }) }}
                onKeyDown={event => {
                  if (event.key === "Escape") { event.preventDefault(); setMathEdit(null) }
                  else if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); applyMathEdit() }
                }}
              />
            ) : (
              <input
                type="text"
                className="simple-editor-math-input"
                aria-label="LaTeX"
                value={mathEdit.latex}
                autoFocus
                onChange={event => { setMathEdit({ ...mathEdit, latex: event.target.value }) }}
                onKeyDown={event => {
                  if (event.key === "Escape") { event.preventDefault(); setMathEdit(null) }
                }}
              />
            )}
            <div className="simple-editor-math-actions">
              <button type="submit" className="simple-editor-math-button">{labels.markdownInsert}</button>
              <button type="button" className="simple-editor-math-button" onClick={() => { setMathEdit(null) }}>{labels.markdownCancel}</button>
            </div>
          </form>
        )}
        <ImageSourceContext.Provider value={resolveImage}>
          <EditorContent
            editor={editor}
            role="presentation"
            className="simple-editor-content"
          />
        </ImageSourceContext.Provider>
      </EditorContext.Provider>
    </div>
  )
}

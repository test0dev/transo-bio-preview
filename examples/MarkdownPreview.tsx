import { useEffect } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import 'katex/dist/katex.min.css'
import { createMarkdownExtensions } from '../src/markdown/extensions.ts'

/** Read-only rendering of the Markdown currently open in the editor. */
export function MarkdownPreview({ text }: { readonly text: string }) {
  const editor = useEditor({
    editable: false,
    immediatelyRender: true,
    content: text,
    contentType: 'markdown',
    editorProps: { attributes: { class: 'simple-editor', 'aria-label': 'Preview' } },
    extensions: createMarkdownExtensions(),
  }, [])
  useEffect(() => {
    if (editor === null || editor.getMarkdown() === text) return
    editor.commands.setContent(text, { contentType: 'markdown', emitUpdate: false })
  }, [editor, text])
  return <EditorContent editor={editor} className="simple-editor-content markdown-preview" />
}

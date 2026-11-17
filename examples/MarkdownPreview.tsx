import { useEffect } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import { StarterKit } from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import { Image } from '@tiptap/extension-image'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { TextAlign } from '@tiptap/extension-text-align'
import { Typography } from '@tiptap/extension-typography'
import { Highlight } from '@tiptap/extension-highlight'
import { Subscript } from '@tiptap/extension-subscript'
import { Superscript } from '@tiptap/extension-superscript'

/** Read-only rendering of the Markdown currently open in the editor. */
export function MarkdownPreview({ text }: { readonly text: string }) {
  const editor = useEditor({
    editable: false,
    immediatelyRender: true,
    content: text,
    contentType: 'markdown',
    editorProps: { attributes: { class: 'simple-editor', 'aria-label': 'Preview' } },
    extensions: [
      StarterKit.configure({ link: { openOnClick: false } }),
      Markdown,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Highlight.configure({ multicolor: true }),
      Image.configure({ allowBase64: true }),
      Typography,
      Superscript,
      Subscript,
    ],
  }, [])
  useEffect(() => {
    if (editor === null || editor.getMarkdown() === text) return
    editor.commands.setContent(text, { contentType: 'markdown', emitUpdate: false })
  }, [editor, text])
  return <EditorContent editor={editor} className="simple-editor-content markdown-preview" />
}

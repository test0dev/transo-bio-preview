import { useEffect } from 'react'
import type { BioExplorerLabels } from '../locale.ts'
import { SimpleEditor } from './simple/components/tiptap-templates/simple/simple-editor.tsx'
import styles from './MarkdownEditor.module.css'

/** Draft retained by a document tab or a local example. */
export interface MarkdownDraft {
  readonly text: string
  readonly validText: string | undefined
  readonly status: 'invalid' | 'saving' | 'saved' | 'conflict' | 'failed' | 'local'
  readonly writing: boolean
}

/** Complete Markdown source and the owning preview's editor callbacks. */
export interface MarkdownEditorProps {
  readonly text: string
  readonly fileName: string
  readonly labels: BioExplorerLabels
  readonly draft?: MarkdownDraft | undefined
  readonly edit?: ((text: string, valid: boolean) => void) | undefined
  readonly hold?: ((pending: boolean) => void) | undefined
  readonly retry?: (() => void) | undefined
  readonly discard?: (() => void) | undefined
}

/**
 * Official Tiptap Simple Editor for a complete Markdown file.
 * @param props - original Markdown, current draft, and owner callbacks.
 * @returns the editable document, or a read-only editor when the file cannot be saved.
 */
export function MarkdownEditor({ text, fileName, labels, draft, edit, hold, retry, discard }: MarkdownEditorProps) {
  const source = draft?.text ?? text
  const writable = edit !== undefined
  useEffect(() => () => { hold?.(false) }, [hold])
  const message = draft === undefined ? undefined : labels[draft.status === 'local' ? 'editLocal'
    : draft.status === 'invalid' ? 'editInvalid' : draft.status === 'saving' ? 'editSaving'
    : draft.status === 'saved' ? 'editSaved' : draft.status === 'conflict' ? 'editConflict' : 'editFailed']
  return (
    <section className={styles.host} aria-label={`${labels.markdownEditor} · ${fileName}`}>
      <SimpleEditor content={source} editable={writable} ariaLabel={labels.markdownEditor} onHold={hold} onChange={next => { edit?.(next, true) }} />
      {message !== undefined && <p className={styles.status} role="status">{message}</p>}
      {draft?.status === 'failed' && retry !== undefined && <button type="button" className={styles.command} onClick={retry}>{labels.retry}</button>}
      {(draft?.status === 'conflict' || draft?.status === 'failed') && discard !== undefined
        && <button type="button" className={styles.command} onClick={discard}>{labels.editDiscard}</button>}
    </section>
  )
}

import { useEffect, useRef } from 'react'
import type { BioExplorerLabels } from '../locale.ts'
import { SimpleEditor } from './simple/components/tiptap-templates/simple/simple-editor.tsx'
import { MarkdownCopyEditor } from './MarkdownCopyEditor.tsx'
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
  /** Resolve images for display while retaining their authored destinations when saving. */
  readonly resolveImage?: ((source: string) => string | undefined) | undefined
  readonly draft?: MarkdownDraft | undefined
  readonly edit?: ((text: string, valid: boolean) => void) | undefined
  readonly hold?: ((pending: boolean) => void) | undefined
  readonly retry?: (() => void) | undefined
  readonly discard?: (() => void) | undefined
}

/**
 * Official Tiptap Simple Editor for a complete Markdown file.
 * @param props - original Markdown, current draft, and owner callbacks.
 * @returns the document editor, with explicit copy editing when the host cannot save the original.
 */
export function MarkdownEditor({ text, fileName, labels, resolveImage, draft, edit, hold, retry, discard }: MarkdownEditorProps) {
  const source = draft?.text ?? text
  const writable = edit !== undefined
  const holdRef = useRef(hold)
  holdRef.current = hold
  useEffect(() => () => { holdRef.current?.(false) }, [])
  const message = draft === undefined ? undefined : labels[draft.status === 'local' ? 'editLocal'
    : draft.status === 'invalid' ? 'editInvalid' : draft.status === 'saving' ? 'editSaving'
    : draft.status === 'saved' ? 'editSaved' : draft.status === 'conflict' ? 'editConflict' : 'editFailed']
  if (!writable) return <MarkdownCopyEditor key={fileName} text={source} fileName={fileName} labels={labels} resolveImage={resolveImage} />
  return (
    <section className={styles.host} aria-label={`${labels.markdownEditor} · ${fileName}`}>
      <SimpleEditor content={source} editable={writable} labels={labels} resolveImage={resolveImage} onHold={hold} onChange={next => { edit?.(next, true) }} />
      {message !== undefined && <p className={styles.status} role="status">{message}</p>}
      {draft?.status === 'failed' && retry !== undefined && <button type="button" className={styles.command} onClick={retry}>{labels.retry}</button>}
      {(draft?.status === 'conflict' || draft?.status === 'failed') && discard !== undefined
        && <button type="button" className={styles.command} onClick={discard}>{labels.editDiscard}</button>}
    </section>
  )
}

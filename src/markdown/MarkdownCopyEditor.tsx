import { useEffect, useRef, useState } from 'react'
import type { MarkdownEditorProps } from './MarkdownEditor.tsx'
import { SimpleEditor } from './simple/components/tiptap-templates/simple/simple-editor.tsx'
import styles from './MarkdownEditor.module.css'

/** An explicit editable copy for hosts that cannot persist the original document. */
export function MarkdownCopyEditor({ text, fileName, labels, resolveImage }: Pick<MarkdownEditorProps, 'text' | 'fileName' | 'labels' | 'resolveImage'>) {
  const [copy, setCopy] = useState<string>()
  const [downloadFailed, setDownloadFailed] = useState(false)
  const downloadUrl = useRef<string>()
  useEffect(() => () => {
    if (downloadUrl.current !== undefined) URL.revokeObjectURL(downloadUrl.current)
  }, [])
  function download() {
    try {
      const url = URL.createObjectURL(new Blob([copy ?? text], { type: 'text/markdown;charset=utf-8' }))
      if (downloadUrl.current !== undefined) URL.revokeObjectURL(downloadUrl.current)
      downloadUrl.current = url
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      document.body.append(link)
      try { link.click() } finally { link.remove() }
      setDownloadFailed(false)
    } catch (_error) {
      setDownloadFailed(true)
    }
  }
  return (
    <section className={styles.host} aria-label={`${labels.markdownEditor} · ${fileName}`}>
      <p className={styles.status}>{labels.markdownCopyNotice}</p>
      {copy === undefined
        ? <button type="button" className={styles.command} onClick={() => setCopy(text)}>{labels.markdownEditCopy}</button>
        : <button type="button" className={styles.command} onClick={download}>{labels.markdownDownloadCopy}</button>}
      {downloadFailed && <p className={styles.status} role="alert">{labels.markdownCopyDownloadFailed}</p>}
      <SimpleEditor content={copy ?? text} editable={copy !== undefined} labels={labels} resolveImage={resolveImage} onChange={setCopy} />
    </section>
  )
}

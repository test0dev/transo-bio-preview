import { useEffect, useMemo, useRef, useState } from 'react'
import type { BioExplorerLabels } from '../locale.ts'
import { pdbInfo } from './info.ts'
import styles from '../Viewer.module.css'

type Style = 'cartoon' | 'stick' | 'sphere'
function ProteinFrame({ text, style, labels, reset }: { text: string; style: Style; labels: BioExplorerLabels; reset: number }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const token = useMemo(() => crypto.randomUUID(), [])
  const [document, setDocument] = useState<string>()
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const currentStyle = useRef(style)
  currentStyle.current = style
  useEffect(() => {
    let active = true
    void import('./frame.ts').then(({ proteinFrameDocument }) => { if (active) setDocument(proteinFrameDocument(token)) }, error => {
      if (active) {
        console.error('Protein viewer resource failed:', error)
        setFailed(true)
      }
    })
    const listener = (event: MessageEvent): void => {
      if (event.source !== frame.current?.contentWindow || typeof event.data !== 'object' || event.data === null || event.data.token !== token) return
      if (event.data.type === 'ready') {
        setReady(true)
        frame.current?.contentWindow?.postMessage({ token, type: 'load', text, style: currentStyle.current }, '*')
      } else if (event.data.type === 'error') {
        console.error('Protein viewer failed:', event.data.message)
        setFailed(true)
      }
    }
    window.addEventListener('message', listener)
    return () => { active = false; window.removeEventListener('message', listener) }
  }, [text, token])
  useEffect(() => {
    if (!ready) return
    frame.current?.contentWindow?.postMessage({ token, type: 'style', style }, '*')
  }, [style, ready, token])
  useEffect(() => {
    if (ready && reset > 0) frame.current?.contentWindow?.postMessage({ token, type: 'reset' }, '*')
  }, [ready, reset, token])
  useEffect(() => {
    const node = frame.current
    if (node === null || !ready) return
    const observer = new ResizeObserver(() => { node.contentWindow?.postMessage({ token, type: 'resize' }, '*') })
    observer.observe(node)
    return () => { observer.disconnect() }
  }, [ready, token])
  if (failed) return <p role="alert">{labels.graphicsError}</p>
  return <iframe ref={frame} title={labels.protein} sandbox="allow-scripts" srcDoc={document} className={styles.proteinFrame} />
}

/**
 * Display a PDB structure using an isolated local graphics runtime.
 * @param props - Complete PDB contents, original filename and localized labels.
 * @returns Structure controls and canvas, or a localized invalid-file notice.
 */
export function ProteinViewer({ text, fileName, labels }: { text: string; fileName: string; labels: BioExplorerLabels }) {
  const info = useMemo(() => pdbInfo(text), [text])
  const [selected, setSelected] = useState<Style>()
  useEffect(() => { setSelected(undefined) }, [text, fileName])
  const style = selected ?? (info.protein ? 'cartoon' : 'stick')
  const [reset, setReset] = useState(0)
  if (info.atoms === 0) return <p role="status">{labels.invalidProtein}</p>
  return <section className={styles.viewer}><p>{fileName} · {labels.atoms}: {info.atoms}</p>
    <div className={styles.controls}>{(['cartoon', 'stick', 'sphere'] as const).map(value => <button type="button" key={value} aria-pressed={style === value} onClick={() => setSelected(value)}>{labels[value]}</button>)}
    <button type="button" onClick={() => setReset(value => value + 1)}>{labels.reset}</button></div>
    <ProteinFrame key={fileName + text} text={text} style={style} labels={labels} reset={reset} />
  </section>
}

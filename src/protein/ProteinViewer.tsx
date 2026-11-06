import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { BioExplorerLabels } from '../locale.ts'
import { pdbInfo, pdbDetails, type PocketResidue } from './info.ts'
import { ProteinEditPanel, type ProteinEditorProps } from './ProteinEditor.tsx'
import { PreviewTabs } from './PreviewTabs.tsx'
import styles from '../Viewer.module.css'

interface ProteinProps { text: string; fileName: string; labels: BioExplorerLabels; pocketResidues?: PocketResidue[] | undefined; bgColor?: string | undefined; live?: boolean }
type Style = 'cartoon' | 'stick' | 'sphere'
const representations = ['cartoon', 'stick', 'sphere'] as const
interface Options { style: Style; ligand: PocketResidue | undefined; highlight: boolean; pocket: boolean; surface: boolean; spin: boolean; residues: PocketResidue[] | undefined; bgColor: string | undefined }
function ProteinFrame({ text, options, labels, reset, focus, capture, fileName }: { text: string; options: Options; labels: BioExplorerLabels; reset: number; focus: number; capture: number; fileName: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const token = useMemo(() => crypto.randomUUID(), [])
  const [document, setDocument] = useState<string>()
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [exportFailed, setExportFailed] = useState(false)
  const currentOptions = useRef(options)
  currentOptions.current = options
  const currentText = useRef(text)
  const sentText = useRef<string>(undefined)
  currentText.current = text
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
        sentText.current = currentText.current
        frame.current?.contentWindow?.postMessage({ token, type: 'load', text: sentText.current, options: currentOptions.current }, '*')
      } else if (event.data.type === 'loaded') {
        setReady(true)
      } else if (event.data.type === 'error') {
        console.error('Protein viewer failed:', event.data.message)
        setFailed(true)
      } else if (event.data.type === 'png' && typeof event.data.uri === 'string' && /^data:image\/png;base64,/u.test(event.data.uri)) {
        const link = window.document.createElement('a')
        link.href = event.data.uri
        link.download = `${fileName.replace(/\.pdb$/iu, '')}.png`
        window.document.body.append(link)
        try { link.click(); setExportFailed(false) } catch (error) { console.error('Protein image download failed:', error); setExportFailed(true) } finally { link.remove() }
      } else if (event.data.type === 'capture-error') setExportFailed(true)
    }
    window.addEventListener('message', listener)
    return () => { active = false; window.removeEventListener('message', listener) }
  }, [token, fileName])
  useEffect(() => {
    if (!ready || sentText.current === text) return
    sentText.current = text
    frame.current?.contentWindow?.postMessage({ token, type: 'load', text, options: currentOptions.current }, '*')
  }, [ready, text, token])
  useEffect(() => {
    if (ready) frame.current?.contentWindow?.postMessage({ token, type: 'options', options }, '*')
  }, [options, ready, token])
  useEffect(() => {
    if (ready && reset > 0) frame.current?.contentWindow?.postMessage({ token, type: 'reset' }, '*')
  }, [ready, reset, token])
  useEffect(() => {
    if (ready && focus > 0) frame.current?.contentWindow?.postMessage({ token, type: 'focus' }, '*')
  }, [ready, focus, token])
  useEffect(() => {
    if (ready && capture > 0) frame.current?.contentWindow?.postMessage({ token, type: 'png' }, '*')
  }, [ready, capture, token])
  useEffect(() => {
    const node = frame.current
    if (node === null || !ready) return
    const observer = new ResizeObserver(() => { node.contentWindow?.postMessage({ token, type: 'resize' }, '*') })
    observer.observe(node)
    return () => { observer.disconnect() }
  }, [ready, token])
  if (failed) return <p role="alert">{labels.graphicsError}</p>
  return <><iframe ref={frame} title={labels.protein} sandbox="allow-scripts" srcDoc={document} className={styles.proteinFrame} />{exportFailed && <p role="alert">{labels.exportError}</p>}</>
}

/**
 * Display a PDB structure using an isolated local graphics runtime.
 * @param props - Complete PDB, filename and labels. `pocketResidues` selects exact CSV residues when supplied. Otherwise pocket displays geometric neighbors within 5 Å. `bgColor` accepts a 3Dmol color string, defaults to `#f8f8f8`, and updates the canvas and PNG background without resetting the view. `live` updates the structure inside the current frame while editing one file.
 * @returns Structure metadata, ligand choices and representation tabs sharing one canvas, or a localized invalid-file notice. The largest non-water HETATM residue is initially selected. The ligand choice remains editable.
 */
export function ProteinViewer(props: ProteinProps) {
  return <ProteinModel key={props.live ? props.fileName : props.fileName + props.text} {...props} />
}

/**
 * Display the last valid structure above tabs for its atom table and PDB source.
 * @param props - original PDB, current draft and the owner's edit callbacks.
 * @returns one model and the editors that update it.
 */
export function ProteinEditor(props: ProteinEditorProps) {
  const text = (props.draft?.validText ?? props.text).replace(/^\uFEFF/u, '')
  return <>
    <ProteinViewer text={text} fileName={props.fileName} labels={props.labels} live />
    <ProteinEditPanel {...props} />
  </>
}

function ProteinModel({ text, fileName, labels, pocketResidues, bgColor }: ProteinProps) {
  const tabsId = useId()
  const info = useMemo(() => pdbInfo(text), [text])
  const details = useMemo(() => pdbDetails(text), [text])
  const [selected, setSelected] = useState<Style>()
  const [ligandIndex, setLigandIndex] = useState(0)
  const [highlight, setHighlight] = useState(true)
  const [pocket, setPocket] = useState(true)
  const [surface, setSurface] = useState(false)
  const [spin, setSpin] = useState(false)
  const [reset, setReset] = useState(0)
  const [focus, setFocus] = useState(0)
  const [capture, setCapture] = useState(0)
  const style = selected ?? (info.protein ? 'cartoon' : 'stick')
  const ligand = details.ligands[ligandIndex]
  const options = useMemo(() => ({ style, ligand, highlight, pocket, surface, spin, residues: pocketResidues, bgColor }), [style, ligand, highlight, pocket, surface, spin, pocketResidues, bgColor])
  if (info.atoms === 0) return <p role="status">{labels.invalidProtein}</p>
  return <section className={`${styles.viewer} ${styles.proteinViewer}`}>
    <div className={styles.proteinMetadata}><p>{fileName} · {labels.atoms}: {info.atoms}</p><span>{labels.chains}: {details.chains.map(chain => chain || labels.blankChain).join(', ')}</span></div>
    {details.title !== '' && <h3 className={styles.proteinTitle}>{details.title}</h3>}
    <div className={`${styles.controls} ${styles.proteinControls}`}>
      <PreviewTabs id={tabsId} label={labels.proteinTitle} items={representations.map(value => ({ value, label: labels[value] }))}
        value={style} onChange={setSelected} />
      {ligand !== undefined ? <><label>{labels.ligand}<select value={ligandIndex} onChange={event => setLigandIndex(Number(event.target.value))}>{details.ligands.map((value, index) => <option value={index} key={index}>{value.resn} · {value.chain || labels.blankChain}:{value.resi}{value.icode} · {value.atoms}</option>)}</select></label><label><input type="checkbox" checked={highlight} onChange={event => setHighlight(event.target.checked)} />{labels.highlightLigand}</label></> : <span>{labels.noLigand}</span>}
      <label><input type="checkbox" disabled={pocketResidues === undefined && ligand === undefined} checked={pocket} onChange={event => setPocket(event.target.checked)} />{pocketResidues === undefined ? labels.nearbyResidues : labels.pocketResidues}</label>
      <label><input type="checkbox" checked={surface} onChange={event => setSurface(event.target.checked)} />{labels.surface}</label>
      <label><input type="checkbox" checked={spin} onChange={event => setSpin(event.target.checked)} />{labels.spin}</label>
    <button type="button" disabled={ligand === undefined} onClick={() => setFocus(value => value + 1)}>{labels.focusLigand}</button><button type="button" onClick={() => { setSpin(false); setReset(value => value + 1) }}>{labels.reset}</button><button type="button" onClick={() => setCapture(value => value + 1)}>{labels.savePng}</button></div>
    <p className={styles.gestures}>{labels.gestures}</p>
    <div role="tabpanel" id={`${tabsId}-panel`} aria-labelledby={`${tabsId}-${style}`}>
      <ProteinFrame text={text} options={options} labels={labels} reset={reset} focus={focus} capture={capture} fileName={fileName} />
    </div>
  </section>
}

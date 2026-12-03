import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { BioExplorerLabels } from '../locale.ts'
import type { PocketResidue } from './info.ts'
import { prepareProtein, proteinFormat } from './formats.ts'
import { ProteinEditPanel, type ProteinEditorProps } from './ProteinEditor.tsx'
import { PreviewTabs } from './PreviewTabs.tsx'
import { surfacePalette, type SurfaceColor } from './surfaceColors.ts'
import { ribbonDefaults, ribbonPalette, type RibbonShape, type RibbonColor } from './ribbon.ts'
import { ligandDefaults, ligandKey, type LigandAppearance, type LigandStyle } from './ligand.ts'
import styles from '../Viewer.module.css'

interface ProteinProps { text: string; fileName: string; labels: BioExplorerLabels; pocketResidues?: PocketResidue[] | undefined; bgColor?: string | undefined; live?: boolean }
type Style = 'cartoon' | 'stick' | 'sphere'
type BackgroundColor = 'default' | '#ffffff' | '#d9dde3' | '#000000' | 'custom'
interface CaptureRequest { sequence: number; transparent: boolean }
const representations = ['cartoon', 'stick', 'sphere'] as const
const noLigandStyles: LigandStyle[] = []
interface Options { style: Style; showCartoon: boolean; cartoonThickness: number; cartoonWidthScale: number; cartoonShape: RibbonShape; cartoonColor: RibbonColor; cartoonCustomColor: string; ligand: PocketResidue | undefined; ligandStyles: LigandStyle[]; pocket: boolean; surface: boolean; surfaceOpacity: number; surfaceColor: SurfaceColor; spin: boolean; residues: PocketResidue[] | undefined; bgColor: string | undefined }
function ProteinFrame({ text, format, insertionCodes, options, labels, reset, focus, capture, fileName, onSelectLigand }: { text: string; format: 'pdb' | 'cif'; insertionCodes?: string[] | undefined; options: Options; labels: BioExplorerLabels; reset: number; focus: number; capture: CaptureRequest; fileName: string; onSelectLigand(residue: PocketResidue): void }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const token = useMemo(() => crypto.randomUUID(), [])
  const [document, setDocument] = useState<string>()
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [exportFailed, setExportFailed] = useState(false)
  const currentOptions = useRef(options)
  currentOptions.current = options
  const currentSelectLigand = useRef(onSelectLigand)
  currentSelectLigand.current = onSelectLigand
  const currentText = useRef(text)
  const sentText = useRef<string>(undefined)
  currentText.current = text
  const currentFormat = useRef({ format, insertionCodes })
  currentFormat.current = { format, insertionCodes }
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
        frame.current?.contentWindow?.postMessage({ token, type: 'load', text: sentText.current, ...currentFormat.current, options: currentOptions.current }, '*')
      } else if (event.data.type === 'loaded') {
        setReady(true)
      } else if (event.data.type === 'ligand-pick') {
        const value = event.data.residue
        if (value && typeof value.chain === 'string' && Number.isInteger(value.resi) && typeof value.resn === 'string' && typeof value.icode === 'string') currentSelectLigand.current(value)
      } else if (event.data.type === 'error') {
        console.error('Protein viewer failed:', event.data.message)
        setFailed(true)
      } else if (event.data.type === 'png' && typeof event.data.uri === 'string' && /^data:image\/png;base64,/u.test(event.data.uri)) {
        const link = window.document.createElement('a')
        link.href = event.data.uri
        link.download = `${fileName.replace(/\.(?:pdb|ent|cif|mmcif|xml)$/iu, '')}.png`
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
    frame.current?.contentWindow?.postMessage({ token, type: 'load', text, ...currentFormat.current, options: currentOptions.current }, '*')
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
    if (ready && capture.sequence > 0) frame.current?.contentWindow?.postMessage({ token, type: 'png', transparent: capture.transparent }, '*')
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
 * Display PDB/ENT, coordinate CIF/mmCIF or PDBML XML using an isolated local graphics runtime.
 * @param props - Complete structure text, filename and labels. CIF/PDBML use the first model and blank/A alternative locations. `pocketResidues` selects exact CSV residues when supplied. Otherwise pocket displays geometric neighbors within 5 Å. `bgColor` accepts a 3Dmol color string and defaults to `#f8f8f8`. The background selector overrides it until Default is selected; canvas and PNG updates preserve the view. `live` updates the structure inside the current frame while editing one file.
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
  if (proteinFormat(props.fileName) !== 'pdb') return <ProteinViewer text={props.text} fileName={props.fileName} labels={props.labels} />
  const text = (props.draft?.validText ?? props.text).replace(/^\uFEFF/u, '')
  return <>
    <ProteinViewer text={text} fileName={props.fileName} labels={props.labels} live />
    <ProteinEditPanel {...props} />
  </>
}

function ProteinModel({ text, fileName, labels, pocketResidues, bgColor }: ProteinProps) {
  const tabsId = useId()
  const source = useMemo(() => {
    try { return prepareProtein(text, fileName) } catch { return undefined }
  }, [text, fileName])
  const info = source?.info ?? { atoms: 0, protein: false }
  const details = source?.details ?? { title: '', chains: [], ligands: [] }
  const [selected, setSelected] = useState<Style>()
  const [showCartoon, setShowCartoon] = useState(true)
  const [cartoonThickness, setCartoonThickness] = useState<number>(ribbonDefaults.thickness)
  const [cartoonWidth, setCartoonWidth] = useState(ribbonDefaults.widthScale * 100)
  const [cartoonShape, setCartoonShape] = useState<RibbonShape>(ribbonDefaults.shape)
  const [cartoonColor, setCartoonColor] = useState<RibbonColor>(ribbonDefaults.color)
  const [cartoonCustomColor, setCartoonCustomColor] = useState<string>(ribbonPalette.single)
  const [selectedLigand, setSelectedLigand] = useState<string>()
  const [ligandAppearances, setLigandAppearances] = useState<Record<string, LigandAppearance>>({})
  const [pocket, setPocket] = useState(true)
  const [surface, setSurface] = useState(false)
  const [surfaceTransparency, setSurfaceTransparency] = useState(30)
  const [surfaceColor, setSurfaceColor] = useState<SurfaceColor>('white')
  const [backgroundColor, setBackgroundColor] = useState<BackgroundColor>('default')
  const [customBackgroundColor, setCustomBackgroundColor] = useState('#d9dde3')
  const [spin, setSpin] = useState(false)
  const [reset, setReset] = useState(0)
  const [focus, setFocus] = useState(0)
  const [transparentPng, setTransparentPng] = useState(false)
  const [capture, setCapture] = useState<CaptureRequest>({ sequence: 0, transparent: false })
  const style = selected ?? (info.protein ? 'cartoon' : 'stick')
  const ligand = details.ligands.find(value => ligandKey(value) === selectedLigand) ?? details.ligands[0]
  const selectedLigandKey = ligand === undefined ? undefined : ligandKey(ligand)
  const ligandAppearance = selectedLigandKey === undefined ? ligandDefaults : ligandAppearances[selectedLigandKey] ?? ligandDefaults
  const ligandStyles = useMemo(() => details.ligands.length === 0 ? noLigandStyles : details.ligands.flatMap(value => {
    const key = ligandKey(value)
    const appearance = ligandAppearances[key] ?? (key === selectedLigandKey ? ligandDefaults : undefined)
    return appearance === undefined ? [] : [{ residue: value, appearance }]
  }), [details, ligandAppearances, selectedLigandKey])
  const updateLigand = (patch: Partial<LigandAppearance>): void => {
    if (selectedLigandKey !== undefined) setLigandAppearances(previous => ({ ...previous, [selectedLigandKey]: { ...ligandDefaults, ...previous[selectedLigandKey], ...patch } }))
  }
  const selectLigand = (residue: PocketResidue): void => {
    const key = ligandKey(residue)
    if (details.ligands.some(value => ligandKey(value) === key)) setSelectedLigand(key)
  }
  const canvasBackground = backgroundColor === 'default' ? bgColor : backgroundColor === 'custom' ? customBackgroundColor : backgroundColor
  const options = useMemo(() => ({ style, showCartoon, cartoonThickness, cartoonWidthScale: cartoonWidth / 100, cartoonShape, cartoonColor, cartoonCustomColor, ligand, ligandStyles, pocket, surface, surfaceOpacity: (100 - surfaceTransparency) / 100, surfaceColor, spin, residues: pocketResidues, bgColor: canvasBackground }), [style, showCartoon, cartoonThickness, cartoonWidth, cartoonShape, cartoonColor, cartoonCustomColor, ligand, ligandStyles, pocket, surface, surfaceTransparency, surfaceColor, spin, pocketResidues, canvasBackground])
  if (proteinFormat(fileName) === undefined) return <p role="status">{labels.unsupportedProtein}</p>
  if (info.atoms === 0 || source === undefined) return <p role="status">{labels.invalidProtein}</p>
  return <section className={`${styles.viewer} ${styles.proteinViewer}`}>
    <div className={styles.proteinMetadata}><p>{fileName} · {labels.atoms}: {info.atoms}</p><span>{labels.chains}: {details.chains.map(chain => chain || labels.blankChain).join(', ')}</span></div>
    {details.title !== '' && <h3 className={styles.proteinTitle}>{details.title}</h3>}
    <div className={`${styles.controls} ${styles.proteinControls}`}>
      <PreviewTabs id={tabsId} label={labels.proteinTitle} items={representations.map(value => ({ value, label: labels[value] }))}
        value={style} onChange={setSelected} />
      {style === 'cartoon' && <>
        <label><input type="checkbox" checked={showCartoon} onChange={event => setShowCartoon(event.target.checked)} />{labels.showCartoon}</label>
        <label>{labels.cartoonColor}<select value={cartoonColor} disabled={!showCartoon} onChange={event => setCartoonColor(event.target.value as RibbonColor)}>
          <option value="secondary">{labels.cartoonSecondary}</option>
          <option value="chain">{labels.cartoonChain}</option>
          <option value="single">{labels.cartoonSingle}</option>
          <option value="spectrum">{labels.cartoonSpectrum}</option>
        </select></label>
        {cartoonColor === 'single' && <label>{labels.cartoonCustomColor}<input className={styles.colorPicker} type="color" value={cartoonCustomColor} disabled={!showCartoon} onChange={event => setCartoonCustomColor(event.target.value)} /></label>}
        <label>{labels.cartoonShape}<select value={cartoonShape} disabled={!showCartoon} onChange={event => setCartoonShape(event.target.value as RibbonShape)}>
          <option value="oval">{labels.cartoonOval}</option>
          <option value="rectangle">{labels.cartoonRectangle}</option>
          <option value="edged">{labels.cartoonEdged}</option>
        </select></label>
        <label className={styles.rangeControl} htmlFor={`${tabsId}-cartoon-width`}>{labels.cartoonWidth}
          <input id={`${tabsId}-cartoon-width`} aria-label={labels.cartoonWidth} type="range" min="50" max="200" step="5" value={cartoonWidth}
            disabled={!showCartoon} aria-valuetext={`${cartoonWidth}%`} onChange={event => setCartoonWidth(Number(event.target.value))} />
          <output htmlFor={`${tabsId}-cartoon-width`}>{cartoonWidth}%</output>
        </label>
        <label className={styles.rangeControl} htmlFor={`${tabsId}-cartoon-thickness`}>{labels.cartoonThickness}
          <input id={`${tabsId}-cartoon-thickness`} aria-label={labels.cartoonThickness} type="range" min="0.1" max="1" step="0.05" value={cartoonThickness}
            disabled={!showCartoon} aria-valuetext={`${cartoonThickness.toFixed(2)} Å`} onChange={event => setCartoonThickness(Number(event.target.value))} />
          <output htmlFor={`${tabsId}-cartoon-thickness`}>{cartoonThickness.toFixed(2)} Å</output>
        </label>
      </>}
      {ligand !== undefined ? <label>{labels.ligand}<select value={selectedLigandKey} onChange={event => setSelectedLigand(event.target.value)}>{details.ligands.map(value => <option value={ligandKey(value)} key={ligandKey(value)}>{value.resn} · {value.chain || labels.blankChain}:{value.resi}{value.icode} · {value.atoms}</option>)}</select></label> : <span>{labels.noLigand}</span>}
      <label><input type="checkbox" disabled={pocketResidues === undefined && ligand === undefined} checked={pocket} onChange={event => setPocket(event.target.checked)} />{pocketResidues === undefined ? labels.nearbyResidues : labels.pocketResidues}</label>
      <label><input type="checkbox" checked={surface} onChange={event => setSurface(event.target.checked)} />{labels.surface}</label>
      {surface && <label>{labels.surfaceColor}<select value={surfaceColor} onChange={event => setSurfaceColor(event.target.value as SurfaceColor)}>
        <option value="blue">{labels.surfaceBlue}</option>
        <option value="secondary">{labels.surfaceSecondary}</option>
        <option value="white">{labels.surfaceWhite}</option>
        <option value="hydrophobicity">{labels.surfaceHydrophobicity}</option>
      </select></label>}
      {surface && <label className={styles.rangeControl} htmlFor={`${tabsId}-surface-transparency`}>{labels.surfaceTransparency}
        <input id={`${tabsId}-surface-transparency`} aria-label={labels.surfaceTransparency} type="range" min="0" max="100" step="1" value={surfaceTransparency}
          aria-valuetext={`${surfaceTransparency}%`} onChange={event => setSurfaceTransparency(Number(event.target.value))} />
        <output htmlFor={`${tabsId}-surface-transparency`}>{surfaceTransparency}%</output>
      </label>}
      <label>{labels.backgroundColor}<select value={backgroundColor} onChange={event => setBackgroundColor(event.target.value as BackgroundColor)}>
        <option value="default">{labels.backgroundDefault}</option>
        <option value="#ffffff">{labels.backgroundWhite}</option>
        <option value="#d9dde3">{labels.backgroundGray}</option>
        <option value="#000000">{labels.backgroundBlack}</option>
        <option value="custom">{labels.backgroundCustom}</option>
      </select></label>
      {backgroundColor === 'custom' && <label>{labels.customBackgroundColor}<input className={styles.colorPicker} type="color" value={customBackgroundColor} onChange={event => setCustomBackgroundColor(event.target.value)} /></label>}
      <label><input type="checkbox" checked={spin} onChange={event => setSpin(event.target.checked)} />{labels.spin}</label>
      <button type="button" disabled={ligand === undefined} onClick={() => setFocus(value => value + 1)}>{labels.focusLigand}</button>
      <button type="button" onClick={() => { setSpin(false); setReset(value => value + 1) }}>{labels.reset}</button>
      <label><input type="checkbox" checked={transparentPng} onChange={event => setTransparentPng(event.target.checked)} />{labels.transparentPng}</label>
      <button type="button" onClick={() => setCapture(value => ({ sequence: value.sequence + 1, transparent: transparentPng }))}>{labels.savePng}</button>
    </div>
    {ligand !== undefined && <fieldset className={styles.ligandControls}>
      <legend>{labels.ligandAppearance} · {ligand.resn} · {ligand.chain || labels.blankChain}:{ligand.resi}{ligand.icode}</legend>
      <p>{labels.ligandPickHint}</p>
      <div className={styles.controls}>
        <label><input type="checkbox" checked={ligandAppearance.visible} onChange={event => updateLigand({ visible: event.target.checked })} />{labels.showLigand}</label>
        <label>{labels.ligandRepresentation}<select value={ligandAppearance.representation} onChange={event => updateLigand({ representation: event.target.value as LigandAppearance['representation'] })}>
          <option value="stick">{labels.stick}</option><option value="ballstick">{labels.ballstick}</option><option value="sphere">{labels.sphere}</option>
        </select></label>
        <label>{labels.ligandColorMode}<select value={ligandAppearance.colorMode} onChange={event => updateLigand({ colorMode: event.target.value as LigandAppearance['colorMode'] })}>
          <option value="element">{labels.ligandElement}</option><option value="carbon">{labels.ligandCarbon}</option><option value="single">{labels.cartoonSingle}</option>
        </select></label>
        {ligandAppearance.colorMode !== 'element' && <label>{labels.ligandCustomColor}<input type="color" className={styles.colorPicker} value={ligandAppearance.color} onChange={event => updateLigand({ color: event.target.value })} /></label>}
        {ligandAppearance.representation !== 'sphere' && <label className={styles.rangeControl} htmlFor={`${tabsId}-ligand-radius`}>{labels.ligandStickRadius}
          <input id={`${tabsId}-ligand-radius`} aria-label={labels.ligandStickRadius} type="range" min="0.08" max="0.5" step="0.01" value={ligandAppearance.stickRadius} onChange={event => updateLigand({ stickRadius: Number(event.target.value) })} />
          <output htmlFor={`${tabsId}-ligand-radius`}>{ligandAppearance.stickRadius.toFixed(2)} Å</output>
        </label>}
        {ligandAppearance.representation !== 'stick' && <label className={styles.rangeControl} htmlFor={`${tabsId}-ligand-spheres`}>{labels.ligandSphereScale}
          <input id={`${tabsId}-ligand-spheres`} aria-label={labels.ligandSphereScale} type="range" min="10" max="150" step="5" value={Math.round(ligandAppearance.sphereScale * 100)} onChange={event => updateLigand({ sphereScale: Number(event.target.value) / 100 })} />
          <output htmlFor={`${tabsId}-ligand-spheres`}>{Math.round(ligandAppearance.sphereScale * 100)}%</output>
        </label>}
        <button type="button" onClick={() => updateLigand(ligandDefaults)}>{labels.resetLigandAppearance}</button>
      </div>
    </fieldset>}
    {style === 'cartoon' && showCartoon && cartoonColor === 'secondary' && <div className={styles.surfaceLegend} role="group" aria-label={labels.cartoonLegend}>
      <span><i aria-hidden="true" style={{ backgroundColor: ribbonPalette.helix }} />{labels.surfaceHelix}</span>
      <span><i aria-hidden="true" style={{ backgroundColor: ribbonPalette.sheet }} />{labels.surfaceSheet}</span>
      <span><i aria-hidden="true" style={{ backgroundColor: ribbonPalette.coil }} />{labels.cartoonCoil}</span>
    </div>}
    {surface && (surfaceColor === 'secondary' || surfaceColor === 'hydrophobicity') && <div className={styles.surfaceLegend} role="group" aria-label={labels.surfaceLegend}>
      {surfaceColor === 'secondary' ? <>
        <span><i aria-hidden="true" style={{ backgroundColor: surfacePalette.helix }} />{labels.surfaceHelix}</span>
        <span><i aria-hidden="true" style={{ backgroundColor: surfacePalette.sheet }} />{labels.surfaceSheet}</span>
        <span><i aria-hidden="true" style={{ backgroundColor: surfacePalette.coil }} />{labels.surfaceCoil}</span>
      </> : <>
        <span>{labels.surfaceHydrophilic} (−4.5)</span>
        <span className={styles.surfaceGradient} aria-hidden="true" style={{ background: `linear-gradient(to right, ${surfacePalette.hydrophilic}, ${surfacePalette.neutral}, ${surfacePalette.hydrophobic})` }} />
        <span>{labels.surfaceHydrophobic} (+4.5)</span>
        <span>Kyte–Doolittle</span>
      </>}
      <span><i aria-hidden="true" style={{ backgroundColor: surfacePalette.unknown }} />{labels.surfaceUnknown}</span>
    </div>}
    <p className={styles.gestures}>{labels.gestures}</p>
    <div role="tabpanel" id={`${tabsId}-panel`} aria-labelledby={`${tabsId}-${style}`}>
      <ProteinFrame text={source.text} format={source.format} insertionCodes={source.format === 'cif' ? source.insertionCodes : undefined} options={options} labels={labels} reset={reset} focus={focus} capture={capture} fileName={fileName} onSelectLigand={selectLigand} />
    </div>
  </section>
}

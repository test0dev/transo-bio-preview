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
interface Options { style: Style; showCartoon: boolean; cartoonThickness: number; cartoonWidthScale: number; cartoonShape: RibbonShape; cartoonColor: RibbonColor; cartoonCustomColor: string; ligand: PocketResidue | undefined; ligandStyles: LigandStyle[]; pocket: boolean; residueLabels: boolean; surface: boolean; surfaceOpacity: number; surfaceColor: SurfaceColor; spin: boolean; residues: PocketResidue[] | undefined; bgColor: string | undefined }

const icons = {
  model: 'm12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5m-9 5L3 7m9 5v10',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
  spin: 'M3 12a9 5 0 1 0 3-3.7M2 5l1 5 5-1M12 3v18',
  focus: 'M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m13-5v4a1 1 0 0 1-1 1h-4M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  reset: 'M3 4v6h6M3.5 10a8.5 8.5 0 1 1 .8 6',
  settings: 'M3 6h9m4 0h5M3 12h4m4 0h10M3 18h9m4 0h5M12 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M12 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  ligand: 'm12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 4 4.5 2.5M7.5 10v5m9-.5L12 17',
  layers: 'm2 7 10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
  panel: 'M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5Zm11-1v16',
  expand: 'm6 9 6 6 6-6',
}

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={icons[name]} />
  </svg>
}

function RangeField({ label, value, min, max, step, unit, disabled, onChange }: {
  label: string; value: number; min: number; max: number; step: number; unit: '%' | 'Å'; disabled?: boolean; onChange(value: number): void
}) {
  const id = useId()
  const display = unit === '%' ? `${value}%` : `${value.toFixed(2)} Å`
  return <label className={styles.rangeControl} htmlFor={id}>{label}
    <input id={id} aria-label={label} type="range" min={min} max={max} step={step} value={value} disabled={disabled}
      style={{ backgroundSize: `${(value - min) * 100 / (max - min)}% 4px, 100% 4px` }}
      aria-valuetext={display} onChange={event => onChange(Number(event.target.value))} />
    <output htmlFor={id}>{display}</output>
  </label>
}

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
 * @param props - Complete structure text, filename and labels. CIF/PDBML use the first model and blank/A alternative locations. `pocketResidues` selects exact CSV residues when supplied. Otherwise the pocket highlights neighbors within 5 Å. Residue labels start visible for CSV selections only. `bgColor` accepts a 3Dmol color string and defaults to `#f8f8f8`. The background selector overrides it until Default is selected; canvas and PNG updates preserve the view. `live` updates the structure inside the current frame while editing one file.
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
  const [settingsOpen, setSettingsOpen] = useState(true)
  const [pocket, setPocket] = useState(true)
  const [residueLabels, setResidueLabels] = useState(pocketResidues !== undefined)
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
  const options = useMemo(() => ({ style, showCartoon, cartoonThickness, cartoonWidthScale: cartoonWidth / 100, cartoonShape, cartoonColor, cartoonCustomColor, ligand, ligandStyles, pocket, residueLabels, surface, surfaceOpacity: (100 - surfaceTransparency) / 100, surfaceColor, spin, residues: pocketResidues, bgColor: canvasBackground }), [style, showCartoon, cartoonThickness, cartoonWidth, cartoonShape, cartoonColor, cartoonCustomColor, ligand, ligandStyles, pocket, residueLabels, surface, surfaceTransparency, surfaceColor, spin, pocketResidues, canvasBackground])
  if (proteinFormat(fileName) === undefined) return <p role="status">{labels.unsupportedProtein}</p>
  if (info.atoms === 0 || source === undefined) return <p role="status">{labels.invalidProtein}</p>
  const hasPocket = pocketResidues !== undefined || ligand !== undefined
  const showRibbonLegend = style === 'cartoon' && showCartoon && cartoonColor === 'secondary'
  const showSurfaceLegend = surface && (surfaceColor === 'secondary' || surfaceColor === 'hydrophobicity')
  return <section className={`${styles.viewer} ${styles.proteinViewer}`}>
    <div className={styles.workbench}>
      <div className={styles.structureHeader}>
        <div className={styles.identity}>
          <span className={styles.modelIcon}><Icon name="model" /></span>
          <div>
            <h3 className={styles.proteinTitle}>{details.title || labels.proteinTitle}</h3>
            <div className={styles.proteinMetadata}>
              <p>{fileName} · {labels.atoms}: {info.atoms}</p>
              <span>{labels.chains}: {details.chains.map(chain => chain || labels.blankChain).join(', ')}</span>
            </div>
          </div>
        </div>
        <div className={styles.exportControls}>
          <label><input type="checkbox" checked={transparentPng} onChange={event => setTransparentPng(event.target.checked)} />{labels.transparentPng}</label>
          <button type="button" onClick={() => setCapture(value => ({ sequence: value.sequence + 1, transparent: transparentPng }))}><Icon name="download" />{labels.savePng}</button>
        </div>
      </div>
      <div className={styles.workspace}>
        <div className={styles.stage}>
          <div className={styles.viewTools}>
            <div>
              <label><input type="checkbox" checked={spin} onChange={event => setSpin(event.target.checked)} /><Icon name="spin" />{labels.spin}</label>
              {ligand !== undefined && <button type="button" onClick={() => setFocus(value => value + 1)}><Icon name="focus" />{labels.focusLigand}</button>}
              <button type="button" onClick={() => { setSpin(false); setReset(value => value + 1) }}><Icon name="reset" />{labels.reset}</button>
            </div>
            <button type="button" aria-label={labels.displaySettings} aria-expanded={settingsOpen} aria-controls={`${tabsId}-settings`} onClick={() => setSettingsOpen(open => !open)}>
              <Icon name="panel" /><span>{labels.displaySettings}</span>
            </button>
          </div>
          <div className={styles.viewport} role="tabpanel" id={`${tabsId}-panel`} aria-labelledby={`${tabsId}-${style}`}>
            <ProteinFrame text={source.text} format={source.format} insertionCodes={source.format === 'cif' ? source.insertionCodes : undefined} options={options} labels={labels} reset={reset} focus={focus} capture={capture} fileName={fileName} onSelectLigand={selectLigand} />
          </div>
          <div className={styles.canvasFooter}>
            {showRibbonLegend && <div className={styles.surfaceLegend} role="group" aria-label={labels.cartoonLegend}>
              {showSurfaceLegend && <span>{labels.cartoon}</span>}
              <span><i aria-hidden="true" style={{ backgroundColor: ribbonPalette.helix }} />{labels.surfaceHelix}</span>
              <span><i aria-hidden="true" style={{ backgroundColor: ribbonPalette.sheet }} />{labels.surfaceSheet}</span>
              <span><i aria-hidden="true" style={{ backgroundColor: ribbonPalette.coil }} />{labels.cartoonCoil}</span>
            </div>}
            {showSurfaceLegend && <div className={styles.surfaceLegend} role="group" aria-label={labels.surfaceLegend}>
              {showRibbonLegend && <span>{labels.surface}</span>}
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
          </div>
        </div>
        <div className={styles.inspector} hidden={!settingsOpen} id={`${tabsId}-settings`} role="group" aria-label={labels.displaySettings}>
          <div className={styles.controlGroup}>
            <div className={styles.groupHeading}>
              <h4><Icon name="settings" />{labels.structureStyle}</h4>
              {style === 'cartoon' && <label>{labels.showCartoon}<input type="checkbox" checked={showCartoon} onChange={event => setShowCartoon(event.target.checked)} /></label>}
            </div>
            <PreviewTabs id={tabsId} label={labels.proteinTitle} items={representations.map(value => ({ value, label: labels[value] }))}
              value={style} onChange={setSelected} />
            {style === 'cartoon' && <>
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
              <RangeField label={labels.cartoonWidth} value={cartoonWidth} min={50} max={200} step={5} unit="%" disabled={!showCartoon} onChange={setCartoonWidth} />
              <RangeField label={labels.cartoonThickness} value={cartoonThickness} min={0.1} max={1} step={0.05} unit="Å" disabled={!showCartoon} onChange={setCartoonThickness} />
            </>}
          </div>
          <div className={styles.controlGroup}>
            <div className={styles.groupHeading}>
              <h4><Icon name="ligand" />{labels.bindingSite}</h4>
              {ligand !== undefined && <label>{labels.showLigand}<input type="checkbox" checked={ligandAppearance.visible} onChange={event => updateLigand({ visible: event.target.checked })} /></label>}
            </div>
            {ligand !== undefined && <label className={styles.ligandPicker}>{labels.ligand}<select value={selectedLigandKey} onChange={event => setSelectedLigand(event.target.value)}>
              {details.ligands.map(value => <option value={ligandKey(value)} key={ligandKey(value)}>{value.resn} · {value.chain || labels.blankChain}:{value.resi}{value.icode} · {labels.atoms}: {value.atoms}</option>)}
            </select></label>}
            {!hasPocket && <p>{labels.noLigand}</p>}
            {hasPocket && <>
              <label>{pocketResidues === undefined ? labels.nearbyResidues : labels.pocketResidues}<input type="checkbox" checked={pocket} onChange={event => setPocket(event.target.checked)} /></label>
              <label>{labels.residueLabels}<input type="checkbox" disabled={!pocket} checked={residueLabels} onChange={event => setResidueLabels(event.target.checked)} /></label>
            </>}
            {ligand !== undefined && <details className={styles.ligandControls} onToggle={event => {
              if (event.currentTarget.open) event.currentTarget.scrollIntoView({ block: 'nearest' })
            }}>
              <summary>
                {labels.ligandAppearance}
                <span>
                  {ligandAppearance.colorMode !== 'element' && <i style={{ backgroundColor: ligandAppearance.color }} />}
                  {labels[ligandAppearance.representation]}<Icon name="expand" />
                </span>
              </summary>
              <div className={styles.appearanceFields}>
                <label>{labels.ligandRepresentation}<select value={ligandAppearance.representation} onChange={event => updateLigand({ representation: event.target.value as LigandAppearance['representation'] })}>
                  <option value="stick">{labels.stick}</option><option value="ballstick">{labels.ballstick}</option><option value="sphere">{labels.sphere}</option>
                </select></label>
                <label>{labels.ligandColorMode}<select value={ligandAppearance.colorMode} onChange={event => updateLigand({ colorMode: event.target.value as LigandAppearance['colorMode'] })}>
                  <option value="element">{labels.ligandElement}</option><option value="carbon">{labels.ligandCarbon}</option><option value="single">{labels.cartoonSingle}</option>
                </select></label>
                {ligandAppearance.colorMode !== 'element' && <label>{labels.ligandCustomColor}<input type="color" className={styles.colorPicker} value={ligandAppearance.color} onChange={event => updateLigand({ color: event.target.value })} /></label>}
                {ligandAppearance.representation !== 'sphere' && <RangeField label={labels.ligandStickRadius} value={ligandAppearance.stickRadius} min={0.08} max={0.5} step={0.01} unit="Å" onChange={stickRadius => updateLigand({ stickRadius })} />}
                {ligandAppearance.representation !== 'stick' && <RangeField label={labels.ligandSphereScale} value={Math.round(ligandAppearance.sphereScale * 100)} min={10} max={150} step={5} unit="%" onChange={value => updateLigand({ sphereScale: value / 100 })} />}
                <button type="button" onClick={() => updateLigand(ligandDefaults)}>{labels.resetLigandAppearance}</button>
                <p>{labels.ligandPickHint}</p>
              </div>
            </details>}
          </div>
          <div className={styles.controlGroup}>
            <div className={styles.groupHeading}><h4><Icon name="layers" />{labels.scene}</h4></div>
            <label>{labels.surface}<input type="checkbox" checked={surface} onChange={event => setSurface(event.target.checked)} /></label>
            {surface && <label>{labels.surfaceColor}<select value={surfaceColor} onChange={event => setSurfaceColor(event.target.value as SurfaceColor)}>
              <option value="blue">{labels.surfaceBlue}</option>
              <option value="secondary">{labels.surfaceSecondary}</option>
              <option value="white">{labels.surfaceWhite}</option>
              <option value="hydrophobicity">{labels.surfaceHydrophobicity}</option>
            </select></label>}
            {surface && <RangeField label={labels.surfaceTransparency} value={surfaceTransparency} min={0} max={100} step={1} unit="%" onChange={setSurfaceTransparency} />}
            <label>{labels.backgroundColor}<select value={backgroundColor} onChange={event => setBackgroundColor(event.target.value as BackgroundColor)}>
              <option value="default">{labels.backgroundDefault}</option>
              <option value="#ffffff">{labels.backgroundWhite}</option>
              <option value="#d9dde3">{labels.backgroundGray}</option>
              <option value="#000000">{labels.backgroundBlack}</option>
              <option value="custom">{labels.backgroundCustom}</option>
            </select></label>
            {backgroundColor === 'custom' && <label>{labels.customBackgroundColor}<input className={styles.colorPicker} type="color" value={customBackgroundColor} onChange={event => setCustomBackgroundColor(event.target.value)} /></label>}
          </div>
        </div>
      </div>
    </div>
  </section>
}

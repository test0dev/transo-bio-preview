import { useEffect, useMemo, useRef, useState } from 'react'
import type { BioExplorerLabels } from '../locale.ts'
import { parseCsv } from '../csv/parse.ts'
import { interactionStructures, type StructureLoader } from '../csv/interactions.ts'
import { InteractionViewer } from '../csv/InteractionViewer.tsx'
import { MoleculeRenderer } from './draw.ts'
import styles from '../Viewer.module.css'

const PAGE_SIZE = 50

function Molecule({ smiles, labels, renderer }: { smiles: string; labels: BioExplorerLabels; renderer: MoleculeRenderer }) {
  const [svg, setSvg] = useState<string | null | undefined>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    setSvg(undefined)
    setFailed(false)
    if (smiles.trim() === '') return () => { active = false }
    void renderer.draw(smiles).then(value => { if (active) setSvg(value) }, () => { if (active) setFailed(true) })
    return () => { active = false }
  }, [smiles, renderer])
  if (smiles.trim() === '') return <span>{labels.emptySmiles}</span>
  if (failed) return <span>{labels.runtimeError}</span>
  if (svg === undefined) return <span>{labels.loading}</span>
  if (svg === null) return <span>{labels.invalidSmiles}</span>
  return <img className={styles.molecule} alt={smiles} src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} />
}

/**
 * Display CSV molecules and their original fields.
 * @param props - Complete CSV contents, original filename and labels; optional loadStructure replaces public RCSB downloads for interaction CSVs.
 * @returns An interaction model and original records, a 50-row molecule table/grid, or a parsing notice.
 */
export function MoleculeTable({ text, fileName, labels, loadStructure }: { text: string; fileName: string; labels: BioExplorerLabels; loadStructure?: StructureLoader | undefined }) {
  const parsed = useMemo(() => parseCsv(text), [text])
  const interactions = useMemo(() => interactionStructures(parsed), [parsed])
  const renderer = useMemo(() => new MoleculeRenderer(), [])
  const [grid, setGrid] = useState(false)
  const [header, setHeader] = useState(true)
  const [columns, setColumns] = useState<number[] | undefined>()
  const [column, setColumn] = useState<number | undefined>()
  const [page, setPage] = useState(0)
  const [attributes, setAttributes] = useState<number[]>([])
  const structurePicker = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      const picker = structurePicker.current
      if (picker !== null && event.target instanceof Node && !picker.contains(event.target)) picker.open = false
    }
    const closeEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && structurePicker.current?.open) {
        structurePicker.current.open = false
        structurePicker.current.querySelector('summary')?.focus()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeEscape)
    }
  }, [])
  useEffect(() => { setColumns(undefined); setColumn(undefined); setGrid(false); setPage(0); setAttributes([]); setHeader(true) }, [text, fileName])
  if (parsed.kind !== 'ok') return <p role="status">{labels[parsed.kind === 'too-large' ? 'tooLarge' : parsed.kind]}</p>
  if (interactions.length > 0) return <InteractionViewer key={fileName + text} headers={parsed.headers} rows={parsed.rows} groups={interactions} fileName={fileName} labels={labels} loadStructure={loadStructure} />
  const selectedColumns = columns ?? parsed.smilesColumns
  const selected = column ?? selectedColumns[0] ?? 0
  const showGrid = grid && selectedColumns.length > 0
  const names = header ? parsed.headers : parsed.headers.map((_, index) => String(index + 1))
  const rows = header ? parsed.rows : [parsed.headers, ...parsed.rows]
  const displayed = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const identityColumn = parsed.headers.findIndex(name => /^(?:id|name|compound[ _-]?id|molecule[ _-]?id)$/iu.test(name.trim()))
  return <section className={styles.viewer}>
    <p>{fileName} · {rows.length}</p>
    <div className={styles.controls}>{selectedColumns.length > 0 && <><button type="button" aria-pressed={!grid} onClick={() => setGrid(false)}>{labels.table}</button>
    <button type="button" aria-pressed={grid} onClick={() => setGrid(true)}>{labels.grid}</button></>}
    {showGrid && <label>{labels.structureColumn}<select value={selected} onChange={event => setColumn(Number(event.target.value))}>{names.map((name, i) => <option value={i} key={i}>{name}</option>)}</select></label>}
    <label><input type="checkbox" checked={header} onChange={event => { setHeader(event.target.checked); setPage(0) }} />{labels.header}</label></div>
    {!showGrid && <details ref={structurePicker} className={styles.structurePicker}><summary>{labels.structures}: {selectedColumns.length === 0 ? labels.none : selectedColumns.length === 1 ? names[selectedColumns[0] ?? 0] : `${selectedColumns.length} ${labels.columns}`}</summary>
      <fieldset><legend>{labels.structures}</legend>{names.map((name, i) => <label key={i}><input type="checkbox" checked={selectedColumns.includes(i)} onChange={event => {
        setColumns(names.flatMap((_, j) => (j === i ? event.target.checked : selectedColumns.includes(j)) ? [j] : []))
        setColumn(undefined)
        setGrid(false)
      }} />{name}</label>)}</fieldset>
    </details>}
    {showGrid && <fieldset><legend>{labels.attributes}</legend>{names.map((name, i) => <label key={i}><input type="checkbox" checked={attributes.includes(i)} onChange={event => setAttributes(event.target.checked ? [...attributes, i] : attributes.filter(value => value !== i))} />{name}</label>)}</fieldset>}
    {showGrid ? <div className={styles.grid}>{displayed.map((row, i) => <article className={styles.card} key={page * PAGE_SIZE + i}><h3>{identityColumn >= 0 && row[identityColumn]?.trim() ? row[identityColumn] : `${labels.molecule} ${page * PAGE_SIZE + i + 1}`}</h3><div title={row[selected]} aria-label={row[selected]}><Molecule key={row[selected]} smiles={row[selected] ?? ''} labels={labels} renderer={renderer} /></div>{attributes.map(j => <p key={j}>{names[j]}: {row[j]}</p>)}</article>)}</div>
      : <div className={styles.tableScroll}><table><thead><tr>{names.map((name, i) => <th key={i}>{name}</th>)}</tr></thead><tbody>{displayed.map((row, i) => <tr key={page * PAGE_SIZE + i}>{row.map((value, j) => {
        const structure = selectedColumns.includes(j)
        const long = structure || value.length > 80 || /^(?:rationale|description|notes?|comments?)$/iu.test(parsed.headers[j]?.trim() ?? '')
        return <td key={j} title={structure ? value : undefined} aria-label={structure ? value : undefined} className={long ? styles.longCell : undefined}>
          {structure ? <Molecule key={value} smiles={value} labels={labels} renderer={renderer} /> : value}
        </td>
      })}</tr>)}</tbody></table></div>}
    <div className={styles.controls}><button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>{labels.previous}</button>
    <span>{labels.page} {page + 1}</span>
    <button type="button" disabled={(page + 1) * PAGE_SIZE >= rows.length} onClick={() => setPage(page + 1)}>{labels.next}</button></div>
  </section>
}

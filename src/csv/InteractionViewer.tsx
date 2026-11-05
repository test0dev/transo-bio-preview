import { lazy, Suspense, useEffect, useState } from 'react'
import type { BioExplorerLabels } from '../locale.ts'
import { pdbInfo } from '../protein/info.ts'
import { loadPublicStructure, type InteractionStructure, type StructureLoader } from './interactions.ts'
import styles from '../Viewer.module.css'

const ProteinViewer = lazy(async () => ({ default: (await import('../protein/ProteinViewer.tsx')).ProteinViewer }))
type LoadState = { kind: 'loading' } | { kind: 'ready'; text: string } | { kind: 'error' }

function Structure({ group, labels, loadStructure }: { group: InteractionStructure; labels: BioExplorerLabels; loadStructure: StructureLoader }) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setState({ kind: 'loading' })
    void Promise.resolve().then(() => loadStructure(group.accession, controller.signal)).then(text => {
      if (controller.signal.aborted) return
      setState(pdbInfo(text).atoms > 0 ? { kind: 'ready', text } : { kind: 'error' })
    }, () => { if (!controller.signal.aborted) setState({ kind: 'error' }) })
    return () => controller.abort()
  }, [group.accession, loadStructure, attempt])
  switch (state.kind) {
    case 'loading': return <div className={styles.structureStatus} role="status">{labels.loading}</div>
    case 'error': return <div className={styles.structureStatus}><p role="alert">{labels.structureError}</p><button type="button" onClick={() => setAttempt(value => value + 1)}>{labels.retry}</button></div>
    case 'ready': return <Suspense fallback={<div className={styles.structureStatus} role="status">{labels.loading}</div>}><ProteinViewer text={state.text} fileName={`${group.accession}.pdb`} labels={labels} pocketResidues={group.residues} /></Suspense>
    default: return assertNever(state)
  }
}
function assertNever(value: never): never { throw new Error(`Unexpected structure loading state: ${String(value)}`) }

/**
 * Display explicit interaction CSV groups with public structures and unchanged original records.
 * @param props - Validated original cells, recognized groups and labels; an optional loader replaces RCSB downloads for offline consumers.
 * @returns Structure switching, an independently cancellable viewer and a 50-row original-data table that survives loading failures.
 */
export function InteractionViewer({ headers, rows, groups, fileName, labels, loadStructure = loadPublicStructure }: {
  headers: string[]; rows: string[][]; groups: InteractionStructure[]; fileName: string; labels: BioExplorerLabels; loadStructure?: StructureLoader | undefined
}) {
  const [selected, setSelected] = useState(0)
  const [all, setAll] = useState(false)
  const [page, setPage] = useState(0)
  const group = groups[selected] ?? groups[0]
  if (group === undefined) return null
  const displayed = all ? rows : group.rows
  return <section className={styles.viewer}>
    <p>{fileName} · {rows.length}</p>
    <div className={styles.controls} role="group" aria-label={labels.structureChoice}>{groups.map((value, index) => <button type="button" key={value.name} aria-pressed={group === value} onClick={() => { setSelected(index); setPage(0) }}>{value.name}</button>)}</div>
    <div className={styles.interactionLayout}>
      <div className={styles.structurePane}><Structure key={group.name} group={group} labels={labels} loadStructure={loadStructure} /></div>
      <section className={styles.interactionPane} aria-label={labels.interactions}>
        <h3>{labels.interactions}</h3><p>{labels.originalRecords}</p>
        <label><input type="checkbox" checked={all} onChange={event => { setAll(event.target.checked); setPage(0) }} />{labels.allRecords}</label>
        <div className={styles.tableScroll}><table><thead><tr>{headers.map((header, index) => <th key={index}>{header}</th>)}</tr></thead><tbody>{displayed.slice(page * 50, (page + 1) * 50).map((row, index) => <tr key={page * 50 + index}>{headers.map((_, column) => <td className={styles.recordCell} key={column}>{row[column]}</td>)}</tr>)}</tbody></table></div>
        <div className={styles.controls}><button type="button" disabled={page === 0} onClick={() => setPage(value => value - 1)}>{labels.previous}</button><span>{labels.page} {page + 1} · {displayed.length}</span><button type="button" disabled={(page + 1) * 50 >= displayed.length} onClick={() => setPage(value => value + 1)}>{labels.next}</button></div>
      </section>
    </div>
  </section>
}

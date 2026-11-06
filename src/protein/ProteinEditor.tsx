import { useEffect, useId, useMemo, useState } from 'react'
import type { BioExplorerLabels } from '../locale.ts'
import styles from '../Viewer.module.css'
import { PreviewTabs } from './PreviewTabs.tsx'
import { parsePdbAtoms, replaceAtomField, restoreSourceNewlines, type AtomField } from './edit.ts'

/** Editor state supplied by a tab or a local example. */
export interface ProteinDraft {
  readonly text: string
  readonly validText: string | undefined
  readonly status: 'invalid' | 'saving' | 'saved' | 'conflict' | 'failed' | 'local'
  readonly writing: boolean
}

/** Complete PDB source and renderer-owned editing callbacks. */
export interface ProteinEditorProps {
  readonly text: string
  readonly fileName: string
  readonly labels: BioExplorerLabels
  readonly draft: ProteinDraft | undefined
  readonly edit: (text: string, valid: boolean) => void
  readonly hold?: (pending: boolean) => void
  readonly retry?: () => void
  readonly discard?: () => void
}

const pageSize = 50
const numericFields = ['x', 'y', 'z', 'occupancy', 'temperature'] as const satisfies readonly AtomField[]
const fieldName = { x: 'X', y: 'Y', z: 'Z' } as const
const editViews = ['atomTable', 'pdbSource'] as const
type EditView = typeof editViews[number]

interface CellDraft { readonly value: string; readonly invalid: boolean }

function AtomInput({ label, value, draft, change, commit, error }: {
  label: string; value: string; draft: CellDraft | undefined; change: (draft: CellDraft | undefined) => void;
  commit: (value: string) => boolean; error: string;
}) {
  const invalid = draft?.invalid === true
  return <><input aria-label={label} title={invalid ? error : undefined} aria-invalid={invalid || undefined} inputMode="decimal"
    value={draft?.value ?? value} onChange={event => { change({ value: event.target.value, invalid: false }) }}
    onBlur={() => {
      if (draft === undefined) return
      change(commit(draft.value) ? undefined : { ...draft, invalid: true })
    }}
    onKeyDown={event => {
      if (event.key === 'Enter') event.currentTarget.blur()
      if (event.key === 'Escape') change(undefined)
    }} />{invalid && <span className={styles.pdbCellError} role="alert">{error}</span>}</>
}

/**
 * Switch between synchronized atom and source editors while retaining the current draft.
 * @param props - original PDB, current draft, and its owner callbacks.
 * @returns synchronized editors with the draft's persistence status.
 */
export function ProteinEditPanel({ text, labels, draft, edit, hold, retry, discard }: ProteinEditorProps) {
  const tabsId = useId()
  const [view, setView] = useState<{ value: EditView; loading: boolean }>({ value: 'atomTable', loading: false })
  const [page, setPage] = useState(0)
  const [cells, setCells] = useState<ReadonlyMap<string, CellDraft>>(() => new Map())
  useEffect(() => () => { hold?.(false) }, [hold])
  useEffect(() => {
    if (!view.loading) return
    // Let the loading indicator paint before mounting the selected editor.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        setView(current => current === view ? { ...view, loading: false } : current)
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [view])
  const source = draft?.text ?? text
  const validText = draft?.validText ?? text
  const atoms = useMemo(() => parsePdbAtoms(validText) ?? [], [validText])
  const pages = Math.max(1, Math.ceil(atoms.length / pageSize))
  const current = Math.min(page, pages - 1)
  const invalid = draft?.status === 'invalid'
  const message = draft?.status === undefined ? undefined : labels[draft.status === 'local' ? 'editLocal'
    : draft.status === 'invalid' ? 'editInvalid' : draft.status === 'saving' ? 'editSaving'
    : draft.status === 'saved' ? 'editSaved' : draft.status === 'conflict' ? 'editConflict' : 'editFailed']
  const save = (next: string): void => {
    edit(next, parsePdbAtoms(next) !== undefined)
    if (cells.size > 0) {
      setCells(new Map())
      hold?.(false)
    }
  }
  const changeCell = (key: string, cell: CellDraft | undefined): void => {
    const next = new Map(cells)
    if (cell === undefined) next.delete(key)
    else next.set(key, cell)
    setCells(next)
    if ((cells.size > 0) !== (next.size > 0)) hold?.(next.size > 0)
  }
  const fieldLabel = (field: AtomField): string => field === 'occupancy' || field === 'temperature' ? labels[field] : fieldName[field]
  return (
    <section className={`${styles.viewer} ${styles.pdbEditor}`} aria-label={labels.editPdb}>
      <PreviewTabs id={tabsId} label={labels.editPdb} items={editViews.map(value => ({ value, label: labels[value] }))}
        value={view.value} onChange={value => setView(current => current.value === value ? current : { value, loading: true })} />
      <div className={styles.pdbEditView} role="tabpanel" id={`${tabsId}-panel`} aria-labelledby={`${tabsId}-${view.value}`}>
        {view.loading ? <div className={styles.pdbEditLoading} role="status" aria-label={labels.loading} /> : view.value === 'atomTable' ? <>
          <p>{labels.editCoordinates}</p>
          {atoms.length > 0 && <>
            <div className={styles.pdbAtomScroll} tabIndex={0} role="region" aria-label={labels.atomTable}>
              <table className={styles.pdbAtomTable} aria-label={labels.atomTable}>
                <thead><tr><th scope="col">{labels.atomSerial}</th><th scope="col">{labels.atomName}</th>
                  {numericFields.map(field => <th key={field} scope="col">{fieldLabel(field)}</th>)}
                  <th scope="col">{labels.residue}</th><th scope="col">{labels.chain}</th><th scope="col">{labels.atomRecord}</th>
                </tr></thead>
                <tbody>{atoms.slice(current * pageSize, (current + 1) * pageSize).map(row => <tr key={row.line}>
                  <th scope="row">{row.serial}</th><td>{row.name}</td>
                  {numericFields.map(field => <td key={field}>{invalid ? row.coordinates[field] : <AtomInput
                    label={`${fieldLabel(field)} · ${labels.sourceLine} ${row.line}`} value={row.coordinates[field]} error={labels.editCellInvalid}
                    draft={cells.get(`${row.line}:${field}`)} change={cell => { changeCell(`${row.line}:${field}`, cell) }}
                    commit={value => {
                      const next = replaceAtomField(validText, row, field, value)
                      if (next === undefined) return false
                      if (next !== validText) edit(next, true)
                      return true
                    }} />}</td>)}
                  <td>{row.residue}</td><td>{row.chain}</td><td>{row.kind}</td>
                </tr>)}</tbody>
              </table>
            </div>
            <div className={`${styles.controls} ${styles.pdbEditPager}`}>
              <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)}>{labels.previous}</button>
              <span>{labels.page} {current + 1} / {pages}</span>
              <button type="button" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}>{labels.next}</button>
            </div>
          </>}
        </> : <textarea className={styles.pdbSource} aria-label={labels.pdbSource} spellCheck={false} wrap="off" aria-invalid={invalid || undefined}
          value={source} onChange={event => save(restoreSourceNewlines(source, event.target.value))} />}
      </div>
      {message !== undefined && <p role={invalid || draft?.status === 'conflict' || draft?.status === 'failed' ? 'alert' : 'status'}
        data-pdb-edit-status={draft?.status}>{message}</p>}
      {draft?.status === 'failed' && retry !== undefined && <button type="button" onClick={retry}>{labels.retry}</button>}
      {draft !== undefined && draft.status !== 'saved' && draft.status !== 'local' && draft.status !== 'saving' && discard !== undefined
        && <button type="button" disabled={draft.writing} onClick={discard}>{labels.editDiscard}</button>}
    </section>
  )
}

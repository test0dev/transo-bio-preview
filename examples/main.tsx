import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { ProteinDraft } from '@transo/transo-bio-preview/pdb'
import type { MarkdownDraft } from '@transo/transo-bio-preview/markdown'
const MoleculeTable = lazy(async () => ({ default: (await import('@transo/transo-bio-preview/csv')).MoleculeTable }))
const ProteinEditor = lazy(async () => ({ default: (await import('@transo/transo-bio-preview/pdb')).ProteinEditor }))
const MarkdownEditor = lazy(async () => ({ default: (await import('@transo/transo-bio-preview/markdown')).MarkdownEditor }))
import { loadPublicStructure, type StructureLoader } from '../src/csv/interactions.ts'
import { en } from '../src/locale.ts'
import './style.css'

const localStructure: StructureLoader = async (accession, signal) => {
  if (accession !== '9IRX' && accession !== '9IRW') return loadPublicStructure(accession, signal)
  const response = await fetch(`/samples/${accession}.pdb`, { signal })
  if (!response.ok) throw new Error('Local structure unavailable')
  return response.text()
}

type Source = { name: string; text: string; kind: 'csv' | 'pdb' | 'markdown' }
function App() {
  const [source, setSource] = useState<Source>()
  const [draft, setDraft] = useState<ProteinDraft>()
  const [markdownDraft, setMarkdownDraft] = useState<MarkdownDraft>()
  const [error, setError] = useState(false)
  const request = useRef(0)
  useEffect(() => {
    const path = window.location.pathname
    const sample = path === '/examples/molecules/atorvastatin' ? ['atorvastatin_analog_designs.csv', 'csv'] as const
      : path === '/examples/protein' ? ['1ubq.pdb', 'pdb'] as const
      : path === '/examples/protein/urat1' ? ['9IRX.pdb', 'pdb'] as const
      : path === '/examples/interactions/urat1' ? ['urat1_ligand_interactions.csv', 'csv'] as const
      : path === '/examples/markdown' ? ['notes.md', 'markdown'] as const : undefined
    if (sample === undefined) return
    const revision = ++request.current
    const controller = new AbortController()
    void fetch(`/samples/${sample[0]}`, { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('sample unavailable')
      return response.text()
    }).then(text => {
      if (request.current === revision) setSource({ name: sample[0], kind: sample[1], text })
    }, () => { if (!controller.signal.aborted && request.current === revision) setError(true) })
    return () => controller.abort()
  }, [])
  const openFile = (file: File | undefined): void => {
    if (file === undefined) return
    const lower = file.name.toLowerCase()
    const kind = lower.endsWith('.pdb') ? 'pdb' : lower.endsWith('.csv') ? 'csv' : lower.endsWith('.md') || lower.endsWith('.markdown') ? 'markdown' : undefined
    if (kind === undefined) { setError(true); return }
    const revision = ++request.current
    void file.arrayBuffer().then(bytes => {
      if (request.current !== revision) return
      const text = new TextDecoder('utf-8', { ignoreBOM: kind === 'pdb', fatal: kind === 'pdb' }).decode(bytes)
      setDraft(undefined)
      setMarkdownDraft(undefined)
      setSource({ name: file.name, text, kind })
      setError(false)
    }).catch(() => { if (request.current === revision) setError(true) })
  }
  return <main><header><h1>Transo Bio Preview</h1><nav><a href="/examples">{en.examples}</a> <a href="/examples/molecules/atorvastatin">{en.molecules}</a> <a href="/examples/protein">{en.protein}</a> <a href="/examples/interactions/urat1">{en.interactions}</a> <a href="/examples/protein/urat1">URAT1 PDB</a> <a href="/examples/markdown">{en.markdownTitle}</a></nav></header>
    <div className="fileControls"><label>{en.chooseFile}<input type="file" accept=".csv,.pdb,.md,.markdown" onChange={event => openFile(event.target.files?.[0])} /></label>
    {error && <p role="alert">{en.fileError}</p>}
    {source !== undefined && <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(source.text)}`} download={source.name}>{en.download}</a>}
    {source?.kind === 'pdb' && draft?.validText !== undefined && <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(draft.validText)}`} download={source.name}>{en.downloadEdited}</a>}
    </div>
    {source?.kind === 'pdb' && <p className="fileNotice">{en.editLocalNotice}</p>}
    {source !== undefined && <>
      <Suspense fallback={<p>{en.loading}</p>}>{source.kind === 'csv' ? <MoleculeTable text={source.text} fileName={source.name} labels={en} loadStructure={window.location.pathname === '/examples/interactions/urat1' ? localStructure : undefined} /> : source.kind === 'markdown' ? <MarkdownEditor
        key={source.name + source.text} text={source.text} fileName={source.name} labels={en} draft={markdownDraft}
        edit={(next, valid) => setMarkdownDraft({ text: next, validText: valid ? next : markdownDraft?.validText, status: valid ? 'local' : 'invalid', writing: false })} /> : <ProteinEditor
        key={source.name + source.text} text={source.text} fileName={source.name} labels={en} draft={draft}
        edit={(next, valid) => setDraft(previous => ({ text: next, validText: valid ? next : previous?.validText, status: valid ? 'local' : 'invalid', writing: false }))} />}</Suspense></>}
  </main>
}
const root = document.getElementById('root')
if (root !== null) createRoot(root).render(<App />)

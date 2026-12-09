import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { proteinFormat } from '../src/protein/formats.ts'
import type { ProteinDraft } from '@transo/transo-bio-preview/pdb'
import type { MarkdownDraft } from '@transo/transo-bio-preview/markdown'
const MoleculeTable = lazy(async () => ({ default: (await import('@transo/transo-bio-preview/csv')).MoleculeTable }))
const ProteinViewer = lazy(async () => ({ default: (await import('@transo/transo-bio-preview/pdb')).ProteinViewer }))
const ProteinEditor = lazy(async () => ({ default: (await import('@transo/transo-bio-preview/pdb')).ProteinEditor }))
const MarkdownEditor = lazy(async () => ({ default: (await import('@transo/transo-bio-preview/markdown')).MarkdownEditor }))
import { loadPublicStructure, type StructureLoader } from '../src/csv/interactions.ts'
import { en } from '../src/locale.ts'
import { MarkdownPreview } from './MarkdownPreview.tsx'
import './style.css'

const localStructure: StructureLoader = async (accession, signal) => {
  if (accession !== '9IRX' && accession !== '9IRW') return loadPublicStructure(accession, signal)
  const response = await fetch(`/samples/${accession}.pdb`, { signal })
  if (!response.ok) throw new Error('Local structure unavailable')
  return response.text()
}

const structureSamples = ['pdb', 'ent', 'cif', 'mmcif', 'xml'] as const
type Source = { name: string; text: string; kind: 'csv' | 'pdb' | 'structure' | 'markdown' }
function App() {
  const path = ['/', '/examples', '/examples/'].includes(window.location.pathname) ? '/examples/molecules/atorvastatin' : window.location.pathname
  const [source, setSource] = useState<Source>()
  const [draft, setDraft] = useState<ProteinDraft>()
  const [markdownDraft, setMarkdownDraft] = useState<MarkdownDraft>()
  const [error, setError] = useState(false)
  const request = useRef(0)
  useEffect(() => {
    const formatSample = structureSamples.find(extension => path === `/examples/protein/formats/${extension}`)
    const sample = formatSample !== undefined ? [`formats/3VW9.${formatSample === 'ent' ? 'pdb' : formatSample === 'mmcif' ? 'cif' : formatSample}`, proteinFormat(`file.${formatSample}`) === 'pdb' ? 'pdb' : 'structure'] as const : path === '/examples/molecules/atorvastatin' ? ['atorvastatin_analog_designs.csv', 'csv'] as const
      : path === '/examples/protein' ? ['1ubq.pdb', 'pdb'] as const
      : path === '/examples/protein/urat1' ? ['9IRX.pdb', 'pdb'] as const
      : path === '/examples/interactions/urat1' ? ['urat1_ligand_interactions.csv', 'csv'] as const
      : path === '/examples/markdown' ? ['full-markdown-coverage.md', 'markdown'] as const
      : path === '/examples/markdown/notes' ? ['notes.md', 'markdown'] as const : undefined
    if (sample === undefined) return
    const revision = ++request.current
    const controller = new AbortController()
    void fetch(`/samples/${sample[0]}`, { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('sample unavailable')
      return response.text()
    }).then(text => {
      if (request.current === revision) setSource({ name: formatSample === undefined ? sample[0] : `3VW9.${formatSample}`, kind: sample[1], text })
    }, () => { if (!controller.signal.aborted && request.current === revision) setError(true) })
    return () => controller.abort()
  }, [])
  const openFile = (file: File | undefined): void => {
    if (file === undefined) return
    const lower = file.name.toLowerCase()
    const format = proteinFormat(file.name)
    const kind = format === 'pdb' ? 'pdb' : format !== undefined ? 'structure' : lower.endsWith('.csv') ? 'csv' : lower.endsWith('.md') || lower.endsWith('.markdown') ? 'markdown' : undefined
    if (kind === undefined) { setError(true); return }
    const revision = ++request.current
    void file.arrayBuffer().then(bytes => {
      if (request.current !== revision) return
      const text = new TextDecoder('utf-8', { ignoreBOM: kind === 'pdb' || kind === 'structure', fatal: kind === 'pdb' || kind === 'structure' }).decode(bytes)
      setDraft(undefined)
      setMarkdownDraft(undefined)
      setSource({ name: file.name, text, kind })
      setError(false)
    }).catch(() => { if (request.current === revision) setError(true) })
  }
  const tab = path.startsWith('/examples/protein') ? 'pdb'
    : path.startsWith('/examples/molecules') ? 'molecules'
    : path.startsWith('/examples/interactions') ? 'interactions'
    : path.startsWith('/examples/markdown') ? 'markdown' : undefined
  const markdownText = markdownDraft?.text ?? source?.text
  return <main>
    <header><h1>Transo Bio Preview</h1></header>
    <nav className="tabs" aria-label={en.examples}>
      <a href="/examples/molecules/atorvastatin" aria-current={tab === 'molecules' ? 'page' : undefined}>{en.molecules}</a>
      <a href="/examples/protein" aria-current={tab === 'pdb' ? 'page' : undefined}>{en.protein}</a>
      <a href="/examples/interactions/urat1" aria-current={tab === 'interactions' ? 'page' : undefined}>{en.interactions}</a>
      <a href="/examples/markdown" aria-current={tab === 'markdown' ? 'page' : undefined}>{en.markdownTitle}</a>
    </nav>
    {tab === 'pdb' && <nav className="options" aria-label={en.protein}>
      <a href="/examples/protein" aria-current={path === '/examples/protein' ? 'page' : undefined}>1UBQ .pdb</a>
      <a href="/examples/protein/urat1" aria-current={path === '/examples/protein/urat1' ? 'page' : undefined}>URAT1 .pdb</a>
      {structureSamples.map(extension => <a key={extension} href={`/examples/protein/formats/${extension}`} aria-current={path === `/examples/protein/formats/${extension}` ? 'page' : undefined}>3VW9 .{extension}</a>)}
    </nav>}
    {tab === 'markdown' && <nav className="options" aria-label={en.markdownTitle}>
      <a href="/examples/markdown" aria-current={path === '/examples/markdown' ? 'page' : undefined}>Full coverage .md</a>
      <a href="/examples/markdown/notes" aria-current={path === '/examples/markdown/notes' ? 'page' : undefined}>Notes .md</a>
    </nav>}
    <div className="fileControls"><label>{en.chooseFile}<input type="file" accept=".csv,.pdb,.ent,.cif,.mmcif,.xml,.md,.markdown" onChange={event => openFile(event.target.files?.[0])} /></label>
    {error && <p role="alert">{en.fileError}</p>}
    {source !== undefined && <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(source.text)}`} download={source.name}>{en.download}</a>}
    {source?.kind === 'pdb' && draft?.validText !== undefined && <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(draft.validText)}`} download={source.name}>{en.downloadEdited}</a>}
    </div>
    {source?.kind === 'pdb' && <p className="fileNotice">{en.editLocalNotice}</p>}
    {source !== undefined && <>
      <Suspense fallback={<p>{en.loading}</p>}>{source.kind === 'csv' ? <MoleculeTable text={source.text} fileName={source.name} labels={en} loadStructure={path === '/examples/interactions/urat1' ? localStructure : undefined} /> : source.kind === 'markdown' && markdownText !== undefined ? <div className="markdownSplit">
        <section className="markdownPane"><h2>{en.markdownEditor}</h2><MarkdownEditor
          key={source.name + source.text} text={source.text} fileName={source.name} labels={en} draft={markdownDraft}
          edit={(next, valid) => setMarkdownDraft({ text: next, validText: valid ? next : markdownDraft?.validText, status: valid ? 'local' : 'invalid', writing: false })} /></section>
        <section className="markdownPane"><h2>Preview</h2><MarkdownPreview text={markdownText} /></section>
      </div> : source.kind === 'structure' ? <ProteinViewer text={source.text} fileName={source.name} labels={en} /> : <ProteinEditor
        key={source.name + source.text} text={source.text} fileName={source.name} labels={en} draft={draft}
        edit={(next, valid) => setDraft(previous => ({ text: next, validText: valid ? next : previous?.validText, status: valid ? 'local' : 'invalid', writing: false }))} />}</Suspense></>}
  </main>
}
const root = document.getElementById('root')
if (root !== null) createRoot(root).render(<App />)

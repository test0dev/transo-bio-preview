import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { proteinFormat } from '../src/protein/formats.ts'
import type { ProteinDraft } from '@transo/transo-bio-preview/pdb'
const MoleculeTable = lazy(async () => ({ default: (await import('@transo/transo-bio-preview/csv')).MoleculeTable }))
const ProteinViewer = lazy(async () => ({ default: (await import('@transo/transo-bio-preview/pdb')).ProteinViewer }))
const ProteinEditor = lazy(async () => ({ default: (await import('@transo/transo-bio-preview/pdb')).ProteinEditor }))
import { loadPublicStructure, type StructureLoader } from '../src/csv/interactions.ts'
import { en, zh } from '../src/locale.ts'
import './style.css'

const labels = navigator.language.startsWith('zh') ? zh : en
const localStructure: StructureLoader = async (accession, signal) => {
  if (accession !== '9IRX' && accession !== '9IRW') return loadPublicStructure(accession, signal)
  const response = await fetch(`/samples/${accession}.pdb`, { signal })
  if (!response.ok) throw new Error('Local structure unavailable')
  return response.text()
}

const structureSamples = ['pdb', 'ent', 'cif', 'mmcif', 'xml'] as const
type Source = { name: string; text: string; kind: 'csv' | 'pdb' | 'structure' }
function App() {
  const path = ['/', '/examples', '/examples/'].includes(window.location.pathname) ? '/examples/molecules/atorvastatin' : window.location.pathname
  const [source, setSource] = useState<Source>()
  const [draft, setDraft] = useState<ProteinDraft>()
  const [error, setError] = useState(false)
  const request = useRef(0)
  useEffect(() => {
    const formatSample = structureSamples.find(extension => path === `/examples/protein/formats/${extension}`)
    const sample = formatSample !== undefined ? [`formats/3VW9.${formatSample === 'ent' ? 'pdb' : formatSample === 'mmcif' ? 'cif' : formatSample}`, proteinFormat(`file.${formatSample}`) === 'pdb' ? 'pdb' : 'structure'] as const : path === '/examples/molecules/atorvastatin' ? ['atorvastatin_analog_designs.csv', 'csv'] as const
      : path === '/examples/protein' ? ['1ubq.pdb', 'pdb'] as const
      : path === '/examples/protein/urat1' ? ['9IRX.pdb', 'pdb'] as const
      : path === '/examples/interactions/urat1' ? ['urat1_ligand_interactions.csv', 'csv'] as const : undefined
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
    const kind = format === 'pdb' ? 'pdb' : format !== undefined ? 'structure' : lower.endsWith('.csv') ? 'csv' : undefined
    if (kind === undefined) { setError(true); return }
    const revision = ++request.current
    void file.arrayBuffer().then(bytes => {
      if (request.current !== revision) return
      const text = new TextDecoder('utf-8', { ignoreBOM: kind === 'pdb' || kind === 'structure', fatal: kind === 'pdb' || kind === 'structure' }).decode(bytes)
      setDraft(undefined)
      setSource({ name: file.name, text, kind })
      setError(false)
    }).catch(() => { if (request.current === revision) setError(true) })
  }
  const tab = path.startsWith('/examples/protein') ? 'pdb'
    : path.startsWith('/examples/molecules') ? 'molecules'
    : path.startsWith('/examples/interactions') ? 'interactions' : undefined
  return <main>
    <header><h1>Transo Bio Preview</h1></header>
    <nav className="tabs" aria-label={labels.examples}>
      <a href="/examples/molecules/atorvastatin" aria-current={tab === 'molecules' ? 'page' : undefined}>{labels.molecules}</a>
      <a href="/examples/protein" aria-current={tab === 'pdb' ? 'page' : undefined}>{labels.protein}</a>
      <a href="/examples/interactions/urat1" aria-current={tab === 'interactions' ? 'page' : undefined}>{labels.interactions}</a>
    </nav>
    {tab === 'pdb' && <nav className="options" aria-label={labels.protein}>
      <a href="/examples/protein" aria-current={path === '/examples/protein' ? 'page' : undefined}>1UBQ .pdb</a>
      <a href="/examples/protein/urat1" aria-current={path === '/examples/protein/urat1' ? 'page' : undefined}>URAT1 .pdb</a>
      {structureSamples.map(extension => <a key={extension} href={`/examples/protein/formats/${extension}`} aria-current={path === `/examples/protein/formats/${extension}` ? 'page' : undefined}>3VW9 .{extension}</a>)}
    </nav>}
    <div className="fileControls"><label>{labels.chooseFile}<input type="file" accept=".csv,.pdb,.ent,.cif,.mmcif,.xml" onChange={event => openFile(event.target.files?.[0])} /></label>
    {error && <p role="alert">{labels.fileError}</p>}
    {source !== undefined && <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(source.text)}`} download={source.name}>{labels.download}</a>}
    {source?.kind === 'pdb' && draft?.validText !== undefined && <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(draft.validText)}`} download={source.name}>{labels.downloadEdited}</a>}
    </div>
    {source?.kind === 'pdb' && <p className="fileNotice">{labels.editLocalNotice}</p>}
    {source !== undefined && <>
      <Suspense fallback={<p>{labels.loading}</p>}>{source.kind === 'csv' ? <MoleculeTable text={source.text} fileName={source.name} labels={labels} loadStructure={path === '/examples/interactions/urat1' ? localStructure : undefined} /> : source.kind === 'structure' ? <ProteinViewer text={source.text} fileName={source.name} labels={labels} /> : <ProteinEditor
        key={source.name + source.text} text={source.text} fileName={source.name} labels={labels} draft={draft}
        edit={(next, valid) => setDraft(previous => ({ text: next, validText: valid ? next : previous?.validText, status: valid ? 'local' : 'invalid', writing: false }))} />}</Suspense></>}
  </main>
}
const root = document.getElementById('root')
if (root !== null) createRoot(root).render(<App />)

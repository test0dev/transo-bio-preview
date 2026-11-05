import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
const MoleculeTable = lazy(async () => ({ default: (await import('@transo/transo-bio-preview/csv')).MoleculeTable }))
const ProteinViewer = lazy(async () => ({ default: (await import('@transo/transo-bio-preview/pdb')).ProteinViewer }))
import { en } from '../src/locale.ts'
import './style.css'

type Source = { name: string; text: string; kind: 'csv' | 'pdb' }
function App() {
  const [source, setSource] = useState<Source>()
  const [error, setError] = useState(false)
  useEffect(() => {
    const path = window.location.pathname
    const sample = path === '/examples/molecules/atorvastatin' ? ['atorvastatin_analog_designs.csv', 'csv'] as const
      : path === '/examples/protein' ? ['1ubq.pdb', 'pdb'] as const : undefined
    if (sample === undefined) return
    const controller = new AbortController()
    void fetch(`/samples/${sample[0]}`, { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('sample unavailable')
      return response.text()
    }).then(text => setSource({ name: sample[0], kind: sample[1], text }), () => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [])
  const openFile = (file: File | undefined): void => {
    if (file === undefined) return
    const kind = file.name.toLowerCase().endsWith('.pdb') ? 'pdb' : file.name.toLowerCase().endsWith('.csv') ? 'csv' : undefined
    if (kind === undefined) { setError(true); return }
    void file.text().then(text => { setSource({ name: file.name, text, kind }); setError(false) }, () => setError(true))
  }
  return <main><h1>Transo Bio Preview</h1><nav><a href="/examples">{en.examples}</a> <a href="/examples/molecules/atorvastatin">{en.molecules}</a> <a href="/examples/protein">{en.protein}</a></nav>
    <label>{en.chooseFile}<input type="file" accept=".csv,.pdb" onChange={event => openFile(event.target.files?.[0])} /></label>
    {error && <p role="alert">{en.fileError}</p>}
    {source !== undefined && <><a href={`data:text/plain;charset=utf-8,${encodeURIComponent(source.text)}`} download={source.name}>{en.download}</a>
      <Suspense fallback={<p>{en.loading}</p>}>{source.kind === 'csv' ? <MoleculeTable text={source.text} fileName={source.name} labels={en} /> : <ProteinViewer text={source.text} fileName={source.name} labels={en} />}</Suspense></>}
  </main>
}
const root = document.getElementById('root')
if (root !== null) createRoot(root).render(<App />)

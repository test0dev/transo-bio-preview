import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

vi.mock('3dmol/build/3Dmol-min.js?raw', () => ({ default: '' }))
import { proteinFrameDocument } from '../src/protein/frame.ts'

function harness() {
  const initialView = [0, 0, 0, -40, 0, 0, 0, 1]
  const viewer = {
    clear: vi.fn(), addModel: vi.fn(), setStyle: vi.fn(), addStyle: vi.fn(), zoomTo: vi.fn(), zoom: vi.fn(), getView: () => initialView,
    setView: vi.fn(), render: vi.fn(), removeAllLabels: vi.fn(), addResLabels: vi.fn(), removeAllSurfaces: vi.fn(),
    addSurface: vi.fn().mockResolvedValue(1), spin: vi.fn(), pngURI: vi.fn(() => 'data:image/png;base64,cG5n'), resize: vi.fn(),
    setBackgroundColor: vi.fn(),
  }
  const createViewer = vi.fn(() => viewer)
  const parent = { postMessage: vi.fn() }
  let listener: (event: { source: object; data: object }) => void = () => { throw new Error('Missing message listener') }
  const document = proteinFrameDocument('secret')
  const script = document.slice(document.lastIndexOf('<script>') + '<script>'.length, document.lastIndexOf('</script>'))
  runInNewContext(script, {
    parent, window: { '3Dmol': { createViewer, SurfaceType: { VDW: 1 } } }, document: { getElementById: () => ({}) },
    addEventListener: (_name: string, value: typeof listener) => { listener = value },
  })
  const send = (data: object, source: object = parent) => listener({ source, data: { token: 'secret', ...data } })
  return { createViewer, viewer, parent, send, initialView }
}
const ligand = { chain: 'A', resi: 601, resn: 'R75', icode: '' }
const options = { style: 'cartoon', ligand, highlight: true, pocket: true, surface: false, spin: false, residues: [{ chain: 'B', resi: 32, resn: 'CYS', icode: 'A' }] }

describe('protein frame messages', () => {
  it('applies authenticated background options without reloading or moving the structure', () => {
    const h = harness()
    expect(h.createViewer).toHaveBeenCalledWith(expect.any(Object), { backgroundColor: '#f8f8f8' })
    h.send({ type: 'load', text: 'coordinates', options: { ...options, bgColor: '#eef4ff' } })
    expect(h.viewer.setBackgroundColor).toHaveBeenCalledWith('#eef4ff')
    const update = { type: 'options', options: { ...options, bgColor: 'ivory' } }
    h.send(update, {})
    h.send({ ...update, token: 'other' })
    expect(h.viewer.setBackgroundColor).toHaveBeenCalledTimes(1)
    h.send(update)
    expect(h.viewer.setBackgroundColor).toHaveBeenLastCalledWith('ivory')
    h.send({ type: 'options', options })
    expect(h.viewer.setBackgroundColor).toHaveBeenLastCalledWith('#f8f8f8')
    expect(h.viewer.addModel).toHaveBeenCalledTimes(1)
    expect(h.viewer.zoomTo).toHaveBeenCalledTimes(1)
    expect(h.viewer.setView).not.toHaveBeenCalled()
  })

  it('accepts only its parent and token and restores the complete initial view', () => {
    const h = harness()
    h.send({ type: 'load', text: 'untrusted', options }, {})
    h.send({ token: 'other', type: 'load', text: 'untrusted', options })
    expect(h.viewer.addModel).not.toHaveBeenCalled()
    h.send({ type: 'load', text: 'coordinates', options })
    h.send({ type: 'reset' })
    expect(h.viewer.addModel).toHaveBeenCalledWith('coordinates', 'pdb')
    expect(h.viewer.setView).toHaveBeenCalledWith(h.initialView)
    expect(h.viewer.setStyle).toHaveBeenCalledWith({}, { cartoon: { color: 'spectrum' } })
    expect(h.parent.postMessage).toHaveBeenCalledWith({ token: 'secret', type: 'loaded', message: undefined }, '*')
  })

  it('selects exact chain and insertion code, keeps labels and exports the actual PNG', async () => {
    const h = harness()
    h.send({ type: 'load', text: 'coordinates', options })
    expect(h.viewer.addStyle).toHaveBeenCalledWith({ or: [{ chain: 'B', resi: 32, resn: 'CYS', icode: 'A' }], hetflag: false }, expect.any(Object))
    expect(h.viewer.setStyle).toHaveBeenCalledWith({ chain: 'A', resi: 601, resn: 'R75', icode: ' ' }, expect.objectContaining({ stick: expect.objectContaining({ colorscheme: 'greenCarbon' }) }))
    h.send({ type: 'focus' })
    expect(h.viewer.zoomTo).toHaveBeenLastCalledWith({ chain: 'A', resi: 601, resn: 'R75', icode: ' ' })
    expect(h.viewer.zoom).toHaveBeenCalledWith(0.75)
    h.send({ type: 'options', options: { ...options, surface: true, spin: true } })
    await Promise.resolve()
    expect(h.viewer.addSurface).toHaveBeenCalledWith(1, expect.objectContaining({ opacity: 0.2 }), { hetflag: false })
    expect(h.viewer.spin).toHaveBeenLastCalledWith('y')
    h.send({ type: 'options', options: { ...options, pocket: false, highlight: false } })
    expect(h.viewer.removeAllSurfaces).toHaveBeenCalledTimes(2)
    expect(h.viewer.spin).toHaveBeenLastCalledWith(false)
    h.send({ type: 'png' })
    expect(h.parent.postMessage).toHaveBeenCalledWith({ token: 'secret', type: 'png', uri: 'data:image/png;base64,cG5n' }, '*')
    h.viewer.pngURI.mockImplementation(() => { throw new Error('No image') })
    h.send({ type: 'png' })
    expect(h.parent.postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'capture-error' }), '*')
  })

  it('uses geometric proximity only when CSV residue selections are absent', () => {
    const h = harness()
    h.send({ type: 'load', text: 'coordinates', options: { ...options, residues: undefined } })
    expect(h.viewer.addStyle).toHaveBeenCalledWith({ hetflag: false, within: { distance: 5, sel: { ...ligand, icode: ' ' } }, byres: true }, expect.any(Object))
  })
})

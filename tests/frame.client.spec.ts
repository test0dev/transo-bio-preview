import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

vi.mock('3dmol/build/3Dmol-min.js?raw', () => ({ default: '' }))
import { proteinFrameDocument } from '../src/protein/frame.ts'

describe('protein frame messages', () => {
  it('accepts only its parent and token and restores the complete initial view', () => {
    const initialView = [0, 0, 0, -40, 0, 0, 0, 1]
    const viewer = { clear: vi.fn(), addModel: vi.fn(), setStyle: vi.fn(), zoomTo: vi.fn(), getView: () => initialView, setView: vi.fn(), render: vi.fn() }
    const parent = { postMessage: vi.fn() }
    let listener: (event: { source: object; data: object }) => void = () => { throw new Error('Missing message listener') }
    const document = proteinFrameDocument('secret')
    const script = document.slice(document.lastIndexOf('<script>') + '<script>'.length, document.lastIndexOf('</script>'))
    runInNewContext(script, {
      parent, window: { '3Dmol': { createViewer: () => viewer } }, document: { getElementById: () => ({}) },
      addEventListener: (_name: string, value: typeof listener) => { listener = value },
    })
    listener({ source: {}, data: { token: 'secret', type: 'load', text: 'untrusted', style: 'stick' } })
    listener({ source: parent, data: { token: 'other', type: 'load', text: 'untrusted', style: 'stick' } })
    expect(viewer.addModel).not.toHaveBeenCalled()
    listener({ source: parent, data: { token: 'secret', type: 'load', text: 'coordinates', style: 'cartoon' } })
    listener({ source: parent, data: { token: 'secret', type: 'reset' } })
    expect(viewer.addModel).toHaveBeenCalledWith('coordinates', 'pdb')
    expect(viewer.setView).toHaveBeenCalledWith(initialView)
  })
})

import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

vi.mock('3dmol/build/3Dmol-min.js?raw', () => ({ default: '' }))
// Message tests isolate the viewer. ribbon.client.spec.ts exercises the real runtime.
vi.mock('../src/protein/ribbon.ts', async importOriginal => ({
  ...await importOriginal<typeof import('../src/protein/ribbon.ts')>(),
  scaleRibbonRuntime: (source: string) => source,
}))
import { proteinFrameDocument } from '../src/protein/frame.ts'
import { ligandDefaults } from '../src/protein/ligand.ts'

function harness() {
  const initialView = [0, 0, 0, -40, 0, 0, 0, 1]
  const viewer = {
    clear: vi.fn(), addModel: vi.fn(), setStyle: vi.fn(), addStyle: vi.fn(), zoomTo: vi.fn(), zoom: vi.fn(), getView: () => initialView,
    setView: vi.fn(), render: vi.fn(), removeAllLabels: vi.fn(), addResLabels: vi.fn(), removeAllSurfaces: vi.fn(),
    addSurface: vi.fn((_type: number, _style: object, _selection: object) => Object.assign(Promise.resolve(0), { surfid: 0 })), setSurfaceMaterialStyle: vi.fn(),
    spin: vi.fn(), pngURI: vi.fn(() => 'data:image/png;base64,cG5n'), resize: vi.fn(),
    setBackgroundColor: vi.fn(), setClickable: vi.fn(),
  }
  const createViewer = vi.fn(() => viewer)
  const parent = { postMessage: vi.fn() }
  let listener: (event: { source: object; data: object }) => void = () => { throw new Error('Missing message listener') }
  const document = proteinFrameDocument('secret')
  const script = document.slice(document.lastIndexOf('<script>') + '<script>'.length, document.lastIndexOf('</script>'))
  runInNewContext(script, {
    parent, window: { '3Dmol': { createViewer, SurfaceType: { VDW: 1 }, elementColors: { Jmol: { C: 0x909090, N: 0x3050f8, O: 0xff0d0d } } } }, document: { getElementById: () => ({}) },
    addEventListener: (_name: string, value: typeof listener) => { listener = value },
  })
  const send = (data: object, source: object = parent) => listener({ source, data: { token: 'secret', ...data } })
  return { createViewer, viewer, parent, send, initialView }
}
const ligand = { chain: 'A', resi: 601, resn: 'R75', icode: '' }
const ligandSelection = { chain: 'A', resi: 601, resn: 'R75', icode: ' ', hetflag: true, not: { resn: ['HOH', 'WAT', 'DOD'] } }
const options = { style: 'cartoon', ligand, ligandStyles: [{ residue: ligand, appearance: ligandDefaults }], pocket: true, surface: false, spin: false, residues: [{ chain: 'B', resi: 32, resn: 'CYS', icode: 'A' }] }
const defaultCartoon = { colorfunc: expect.any(Function), hidden: false, thickness: 0.4, widthScale: 1.25, style: 'oval', ribbon: false, arrows: true }

describe('protein frame messages', () => {
  it('loads normalized CIF with exact insertion codes and rejects unknown formats', () => {
    const h = harness()
    const atoms = [{ chain: '.', icode: undefined as string | undefined }, { chain: '"_AB"', resn: '"_LIG"', icode: undefined as string | undefined }]
    h.viewer.addModel.mockReturnValue({ selectedAtoms: () => atoms })
    h.send({ type: 'load', text: 'normalized CIF', format: 'cif', insertionCodes: ['', 'B'], options })
    expect(h.viewer.addModel).toHaveBeenCalledWith('normalized CIF', 'cif', { doAssembly: false })
    expect(atoms).toEqual([{ chain: ' ', icode: ' ' }, { chain: '_AB', resn: '_LIG', icode: 'B' }])
    h.send({ type: 'load', text: 'compressed', format: 'gz', options })
    expect(h.viewer.addModel).toHaveBeenCalledTimes(1)
    h.send({ type: 'load', text: 'normalized CIF', format: 'cif', insertionCodes: [], options })
    expect(h.parent.postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'error' }), '*')
  })

  it('reports clicked non-water ligands with exact identity without moving the view', () => {
    const h = harness()
    h.send({ type: 'load', text: 'coordinates', options })
    const [selection, enabled, pick] = h.viewer.setClickable.mock.lastCall! as unknown as [object, boolean, (atom: object) => void]
    expect(selection).toEqual({ hetflag: true, not: { resn: ['HOH', 'WAT', 'DOD'] } })
    expect(enabled).toBe(true)
    h.viewer.zoomTo.mockClear()
    pick({ chain: ' B ', resi: 601, resn: 'R75', icode: ' A ' })
    expect(h.parent.postMessage).toHaveBeenLastCalledWith({ token: 'secret', type: 'ligand-pick', residue: { chain: 'B', resi: 601, resn: 'R75', icode: 'A' } }, '*')
    pick({ chain: ' ', resi: 1, resn: 'ZN' })
    expect(h.parent.postMessage).toHaveBeenLastCalledWith({ token: 'secret', type: 'ligand-pick', residue: { chain: '', resi: 1, resn: 'ZN', icode: '' } }, '*')
    expect(h.viewer.zoomTo).not.toHaveBeenCalled()
    expect(h.viewer.setView).not.toHaveBeenCalled()
  })

  it('styles exact ligands independently and preserves heteroatom colors, surfaces and camera', async () => {
    const h = harness()
    h.send({ type: 'load', text: 'coordinates', options: { ...options, surface: true } })
    await Promise.resolve()
    h.viewer.setStyle.mockClear()
    h.viewer.setSurfaceMaterialStyle.mockClear()
    const second = { ...ligand, chain: 'B', icode: 'A' }
    const appearance = { ...ligandDefaults, color: '#57a9dc', stickRadius: 0.4, sphereScale: 0.65 }
    h.send({ type: 'options', options: { ...options, surface: true, ligand: second, ligandStyles: [
      { residue: ligand, appearance }, { residue: second, appearance: { ...ligandDefaults, representation: 'stick', colorMode: 'single', color: '#b45abc' } },
    ] } })
    const coloring = { colorscheme: { prop: 'elem', map: { C: '#57a9dc', N: 0x3050f8, O: 0xff0d0d } } }
    expect(h.viewer.setStyle).toHaveBeenCalledWith(ligandSelection, { stick: { ...coloring, radius: 0.4 }, sphere: { ...coloring, scale: 0.65 } })
    expect(h.viewer.setStyle).toHaveBeenCalledWith({ ...ligandSelection, chain: 'B', icode: 'A' }, { stick: { color: '#b45abc', radius: 0.22 } })
    h.send({ type: 'options', options: { ...options, surface: true, ligandStyles: [{ residue: ligand, appearance: { ...appearance, representation: 'sphere', colorMode: 'element' } }] } })
    expect(h.viewer.setStyle).toHaveBeenLastCalledWith(ligandSelection, { sphere: { colorscheme: 'Jmol', scale: 0.65 } })
    h.send({ type: 'options', options: { ...options, surface: true, ligandStyles: [{ residue: ligand, appearance: { ...appearance, visible: false } }] } })
    expect(h.viewer.setStyle).toHaveBeenLastCalledWith(ligandSelection, {})
    expect(h.viewer.addModel).toHaveBeenCalledTimes(1)
    expect(h.viewer.addSurface).toHaveBeenCalledTimes(1)
    expect(h.viewer.setSurfaceMaterialStyle).not.toHaveBeenCalled()
    expect(h.viewer.zoomTo).toHaveBeenCalledTimes(1)
    expect(h.viewer.setView).not.toHaveBeenCalled()
  })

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
    expect(h.viewer.setStyle).toHaveBeenCalledWith({}, { cartoon: defaultCartoon })
    expect(h.parent.postMessage).toHaveBeenCalledWith({ token: 'secret', type: 'loaded', message: undefined }, '*')
  })

  it('selects exact chain and insertion code, keeps labels and exports the actual PNG', async () => {
    const h = harness()
    h.send({ type: 'load', text: 'coordinates', options })
    expect(h.viewer.addStyle).toHaveBeenCalledWith({ or: [{ chain: 'B', resi: 32, resn: 'CYS', icode: 'A' }], hetflag: false }, expect.any(Object))
    expect(h.viewer.setStyle).toHaveBeenCalledWith(ligandSelection, expect.objectContaining({ stick: expect.objectContaining({ colorscheme: expect.objectContaining({ map: expect.objectContaining({ C: '#4daf85' }) }) }) }))
    h.send({ type: 'focus' })
    expect(h.viewer.zoomTo).toHaveBeenLastCalledWith({ chain: 'A', resi: 601, resn: 'R75', icode: ' ' })
    expect(h.viewer.zoom).toHaveBeenCalledWith(0.75)
    h.send({ type: 'options', options: { ...options, surface: true, spin: true } })
    await Promise.resolve()
    expect(h.viewer.addSurface).toHaveBeenCalledWith(1, expect.objectContaining({ opacity: 0.2 }), { hetflag: false })
    expect(h.viewer.spin).toHaveBeenLastCalledWith('y')
    h.send({ type: 'options', options: { ...options, pocket: false } })
    expect(h.viewer.removeAllSurfaces).toHaveBeenCalledTimes(1)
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

  it('hides and resizes only cartoon ribbons while retaining surface, ligand, pocket and camera', async () => {
    const h = harness()
    const surfaceOptions = { ...options, surface: true }
    h.send({ type: 'load', text: 'coordinates', options: surfaceOptions })
    await Promise.resolve()
    h.viewer.setStyle.mockClear()
    h.viewer.addStyle.mockClear()
    h.viewer.addResLabels.mockClear()
    h.send({ type: 'options', options: { ...surfaceOptions, showCartoon: false, cartoonThickness: 0.75 } })
    expect(h.viewer.setStyle).toHaveBeenCalledWith({}, { cartoon: { ...defaultCartoon, hidden: true, thickness: 0.75 } })
    expect(h.viewer.setStyle).toHaveBeenCalledWith(ligandSelection, expect.objectContaining({ stick: expect.any(Object), sphere: expect.any(Object) }))
    expect(h.viewer.addStyle).toHaveBeenCalledWith(expect.objectContaining({ hetflag: false }), expect.objectContaining({ stick: expect.any(Object) }))
    expect(h.viewer.addResLabels).toHaveBeenCalledOnce()
    for (const style of ['stick', 'sphere']) {
      h.viewer.setStyle.mockClear()
      h.send({ type: 'options', options: { ...surfaceOptions, style, showCartoon: false, cartoonThickness: 0.75 } })
      expect(h.viewer.setStyle).toHaveBeenCalledWith({}, { [style]: { colorscheme: 'Jmol' } })
    }
    for (const thickness of [0.1, 0.75, 1]) {
      h.viewer.setStyle.mockClear()
      h.send({ type: 'options', options: { ...surfaceOptions, showCartoon: true, cartoonThickness: thickness } })
      expect(h.viewer.setStyle).toHaveBeenCalledWith({}, { cartoon: { ...defaultCartoon, thickness } })
    }
    for (const widthScale of [0.5, 1.25, 2]) {
      h.viewer.setStyle.mockClear()
      h.send({ type: 'options', options: { ...surfaceOptions, cartoonWidthScale: widthScale } })
      expect(h.viewer.setStyle).toHaveBeenCalledWith({}, { cartoon: { ...defaultCartoon, widthScale } })
    }
    for (const style of ['rectangle', 'edged', 'oval']) {
      h.viewer.setStyle.mockClear()
      h.send({ type: 'options', options: { ...surfaceOptions, cartoonShape: style } })
      expect(h.viewer.setStyle).toHaveBeenCalledWith({}, { cartoon: { ...defaultCartoon, style } })
    }
    expect(h.viewer.addSurface).toHaveBeenCalledTimes(1)
    expect(h.viewer.removeAllSurfaces).not.toHaveBeenCalled()
    expect(h.viewer.addModel).toHaveBeenCalledTimes(1)
    expect(h.viewer.zoomTo).toHaveBeenCalledTimes(1)
    expect(h.viewer.setView).not.toHaveBeenCalled()
  })

  it('recolors ribbons, including sheet arrowheads, independently of surfaces and camera', async () => {
    const h = harness()
    const surfaceOptions = { ...options, surface: true, surfaceColor: 'white' }
    const ribbon = () => h.viewer.setStyle.mock.calls.find(call => Object.keys(call[0]).length === 0)![1].cartoon
    h.send({ type: 'load', text: 'coordinates', options: surfaceOptions })
    await Promise.resolve()
    const secondary = ribbon().colorfunc
    expect(secondary({ ss: 'h' })).toBe('#ec3e4f')
    for (const ss of ['s', 'arrow start', 'arrow end']) expect(secondary({ ss })).toBe('#e6d34a')
    expect(secondary({ ss: 'c' })).toBe('#a9c3dd')
    expect(secondary({})).toBe('#a9c3dd')
    h.viewer.setStyle.mockClear()
    h.viewer.setSurfaceMaterialStyle.mockClear()
    h.send({ type: 'options', options: { ...surfaceOptions, cartoonColor: 'chain' } })
    const chain = ribbon().colorfunc
    expect(chain({ chain: 'A' })).toBe('#cc8394')
    expect(chain({ chain: 'B' })).toBe('#86ad99')
    expect(chain({ chain: 'AA' })).toBe('#7399bb')
    expect(chain({})).toBe('#7399bb')
    for (const [value, expected] of [['#7694b8', '#7694b8'], ['invalid', '#7399bb']]) {
      h.viewer.setStyle.mockClear()
      h.send({ type: 'options', options: { ...surfaceOptions, cartoonColor: 'single', cartoonCustomColor: value } })
      expect(ribbon().color).toBe(expected)
      expect(ribbon().colorfunc).toBeUndefined()
    }
    h.viewer.setStyle.mockClear()
    h.send({ type: 'options', options: { ...surfaceOptions, cartoonColor: 'spectrum' } })
    expect(ribbon().color).toBe('spectrum')
    expect(ribbon().colorfunc).toBeUndefined()
    h.viewer.setStyle.mockClear()
    h.send({ type: 'options', options: surfaceOptions })
    expect(ribbon().color).toBeUndefined()
    expect(ribbon().colorfunc({ ss: 'h' })).toBe('#ec3e4f')
    expect(h.viewer.addSurface).toHaveBeenCalledTimes(1)
    expect(h.viewer.setSurfaceMaterialStyle).not.toHaveBeenCalled()
    expect(h.viewer.addModel).toHaveBeenCalledTimes(1)
    expect(h.viewer.zoomTo).toHaveBeenCalledTimes(1)
    expect(h.viewer.setView).not.toHaveBeenCalled()
  })

  it.each([undefined, 'ivory', '#283747'])('captures transparent PNG and restores background %s even on failure', bgColor => {
    const h = harness()
    const background = bgColor ?? '#f8f8f8'
    h.send({ type: 'load', text: 'coordinates', options: { ...options, bgColor } })
    h.viewer.setBackgroundColor.mockClear()
    h.parent.postMessage.mockClear()
    h.send({ type: 'png', transparent: true }, {})
    h.send({ type: 'png', transparent: true, token: 'other' })
    expect(h.viewer.pngURI).not.toHaveBeenCalled()
    h.viewer.pngURI.mockImplementation(() => {
      expect(h.viewer.setBackgroundColor).toHaveBeenLastCalledWith(background, 0)
      return 'data:image/png;base64,cG5n'
    })
    h.send({ type: 'png', transparent: true })
    expect(h.parent.postMessage).toHaveBeenCalledExactlyOnceWith({ token: 'secret', type: 'png', uri: 'data:image/png;base64,cG5n' }, '*')
    expect(h.viewer.setBackgroundColor.mock.calls).toEqual([[background, 0], [background, 1]])
    h.viewer.setBackgroundColor.mockClear()
    h.parent.postMessage.mockClear()
    h.viewer.pngURI.mockImplementationOnce(() => { throw new Error('No image') })
    h.send({ type: 'png', transparent: true })
    expect(h.viewer.setBackgroundColor.mock.calls).toEqual([[background, 0], [background, 1]])
    expect(h.parent.postMessage).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'capture-error' }), '*')
    h.viewer.setBackgroundColor.mockClear()
    h.viewer.pngURI.mockReturnValue('data:image/png;base64,cG5n')
    h.send({ type: 'png', transparent: false })
    expect(h.viewer.setBackgroundColor).not.toHaveBeenCalled()
    expect(h.viewer.addModel).toHaveBeenCalledTimes(1)
    expect(h.viewer.zoomTo).toHaveBeenCalledTimes(1)
    expect(h.viewer.setView).not.toHaveBeenCalled()
  })

  it('updates a pending surface in place and ignores completion after it is hidden', async () => {
    const h = harness()
    let complete!: () => void
    h.viewer.addSurface.mockReturnValueOnce(Object.assign(new Promise<number>(resolve => { complete = () => resolve(0) }), { surfid: 0 }))
    h.send({ type: 'load', text: 'coordinates', options: { ...options, surface: true, surfaceOpacity: 0.2 } })
    for (const opacity of [0.65, 0, 1]) {
      h.send({ type: 'options', options: { ...options, surface: true, surfaceOpacity: opacity } })
      expect(h.viewer.setSurfaceMaterialStyle).toHaveBeenLastCalledWith(0, { opacity, color: '#729db5' })
    }
    expect(h.viewer.addSurface).toHaveBeenCalledTimes(1)
    expect(h.viewer.addModel).toHaveBeenCalledTimes(1)
    expect(h.viewer.zoomTo).toHaveBeenCalledTimes(1)
    expect(h.viewer.setView).not.toHaveBeenCalled()
    h.send({ type: 'options', options })
    expect(h.viewer.removeAllSurfaces).toHaveBeenCalledTimes(1)
    const renders = h.viewer.render.mock.calls.length
    complete()
    await new Promise<void>(resolve => setImmediate(resolve))
    expect(h.viewer.render).toHaveBeenCalledTimes(renders)
  })

  it('colors the existing surface by secondary structure, white and residue hydropathy', async () => {
    const h = harness()
    let complete!: () => void
    h.viewer.addSurface.mockReturnValueOnce(Object.assign(new Promise<number>(resolve => { complete = () => resolve(0) }), { surfid: 0 }))
    h.send({ type: 'load', text: 'coordinates', options: { ...options, surface: true, surfaceColor: 'secondary', surfaceOpacity: 0.4 } })
    const secondary = h.viewer.addSurface.mock.calls[0]![1] as unknown as { colorfunc: (atom: object) => string }
    expect(secondary.colorfunc({ ss: 'h' })).toBe('#ff0000')
    expect(secondary.colorfunc({ ss: 's' })).toBe('#ffff00')
    expect(secondary.colorfunc({ ss: 'c' })).toBe('#00ff00')
    expect(secondary.colorfunc({})).toBe('#9ca3af')
    h.send({ type: 'options', options: { ...options, surface: true, surfaceColor: 'white', surfaceOpacity: 0.4 } })
    expect(h.viewer.setSurfaceMaterialStyle).toHaveBeenLastCalledWith(0, { opacity: 0.4, color: '#ffffff' })
    h.send({ type: 'options', options: { ...options, surface: true, surfaceColor: 'hydrophobicity', surfaceOpacity: 0.4 } })
    // Geometry may finish after the user changes colors; its initial cached colors must not return.
    h.viewer.setSurfaceMaterialStyle.mockClear()
    complete()
    await vi.waitFor(() => expect(h.viewer.setSurfaceMaterialStyle).toHaveBeenCalledOnce())
    const [id, hydrophobicity] = h.viewer.setSurfaceMaterialStyle.mock.lastCall!
    expect(id).toBe(0)
    expect(hydrophobicity.opacity).toBe(0.4)
    expect(hydrophobicity.colorfunc({ resn: 'ARG' })).toBe('#3b82f6')
    expect(hydrophobicity.colorfunc({ resn: 'ILE' })).toBe('#f59e0b')
    expect(hydrophobicity.colorfunc({ resn: ' ile ' })).toBe('#f59e0b')
    expect(hydrophobicity.colorfunc({ resn: 'UNK' })).toBe('#9ca3af')
    expect(hydrophobicity.colorfunc({ resn: 'MSE' })).toBe('#9ca3af')
    expect(h.viewer.addSurface).toHaveBeenCalledTimes(1)
    expect(h.viewer.removeAllSurfaces).not.toHaveBeenCalled()
    expect(h.viewer.addModel).toHaveBeenCalledTimes(1)
    expect(h.viewer.zoomTo).toHaveBeenCalledTimes(1)
    expect(h.viewer.setView).not.toHaveBeenCalled()
  })
})

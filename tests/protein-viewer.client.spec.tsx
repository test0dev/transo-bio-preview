// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProteinEditor, ProteinViewer } from '../src/protein/ProteinViewer.tsx'
import { en, zh } from '../src/locale.ts'
import { ligandKey } from '../src/protein/ligand.ts'

vi.mock('../src/protein/frame.ts', () => ({ proteinFrameDocument: () => '<html></html>' }))
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

it.each(['cif', 'mmcif', 'xml'])('previews %s without offering PDB editing and forwards normalized coordinates', async extension => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  const token = '11111111-1111-1111-1111-111111111111'
  vi.spyOn(crypto, 'randomUUID').mockReturnValue(token)
  const fields = { group_PDB: 'ATOM', auth_atom_id: 'CA', auth_comp_id: 'ALA', auth_asym_id: 'AB', auth_seq_id: '12', type_symbol: 'C', Cartn_x: '1', Cartn_y: '2', Cartn_z: '3', pdbx_PDB_ins_code: 'B' }
  const text = extension === 'xml'
    ? `<datablock><atom_siteCategory><atom_site>${Object.entries(fields).map(([key, value]) => `<${key}>${value}</${key}>`).join('')}</atom_site></atom_siteCategory></datablock>`
    : `data_preview\n${Object.entries(fields).map(([key, value]) => `_atom_site.${key} ${value}`).join('\n')}\n`
  const edit = vi.fn()
  const view = render(<ProteinEditor text={text} fileName={`model.${extension}`} labels={en} draft={undefined} edit={edit} />)
  await waitFor(() => expect(view.container.querySelector('iframe')?.srcdoc).toBe('<html></html>'))
  expect(screen.queryByRole('region', { name: en.editPdb })).toBeNull()
  expect(screen.getByText(`model.${extension} · Atoms: 1`)).toBeDefined()
  const frame = view.container.querySelector('iframe')!
  const post = vi.spyOn(frame.contentWindow!, 'postMessage')
  await act(async () => { window.dispatchEvent(new MessageEvent('message', { source: frame.contentWindow, data: { token, type: 'ready' } })) })
  expect(post).toHaveBeenCalledWith(expect.objectContaining({ type: 'load', format: 'cif', text: expect.stringContaining('_atom_site.Cartn_x'), insertionCodes: expect.any(Array) }), '*')
  expect(post.mock.calls[0]![0].insertionCodes).toEqual(['B'])
  expect(edit).not.toHaveBeenCalled()
})

it.each([['model.pdb.gz', en.unsupportedProtein], ['structure-factors.cif', en.invalidProtein]])('shows a notice instead of a model for %s', (fileName, notice) => {
  const view = render(<ProteinViewer text="data_factors\n_refln.index_h 1\n" fileName={fileName} labels={en} />)
  expect(screen.getByRole('status').textContent).toBe(notice)
  expect(view.container.querySelector('iframe')).toBeNull()
})

it.each([en, zh])('picks ligands securely and retains independent appearance by chain and insertion code', async labels => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  const token = '11111111-1111-1111-1111-111111111111'
  vi.spyOn(crypto, 'randomUUID').mockReturnValue(token)
  const protein = 'ATOM      1  CA  MET A   1      11.104  13.207   9.012  1.00 10.00           C\n'
  const atom = 'HETATM    2  C1  LIG A 601      12.000  14.000  10.000  1.00 10.00           C\n'
  const text = protein + atom + atom.slice(0, 21) + 'B' + atom.slice(22, 26) + 'A' + atom.slice(27)
  const first = { chain: 'A', resi: 601, resn: 'LIG', icode: '' }
  const second = { chain: 'B', resi: 601, resn: 'LIG', icode: 'A' }
  const view = render(<ProteinViewer text={text} fileName="two-ligands.pdb" labels={labels} live />)
  await waitFor(() => expect(view.container.querySelector('iframe')?.srcdoc).toBe('<html></html>'))
  const frame = view.container.querySelector('iframe')!
  const post = vi.spyOn(frame.contentWindow!, 'postMessage')
  const send = async (residue: object, overrides: object = {}, source: Window | null = frame.contentWindow) => act(async () => {
    window.dispatchEvent(new MessageEvent('message', { source, data: { token, type: 'ligand-pick', residue, ...overrides } }))
  })
  for (const type of ['ready', 'loaded']) await act(async () => {
    window.dispatchEvent(new MessageEvent('message', { source: frame.contentWindow, data: { token, type } }))
  })
  const selection = screen.getByRole('combobox', { name: labels.ligand })
  expect(selection).toHaveProperty('value', ligandKey(first))
  fireEvent.change(screen.getByLabelText(labels.ligandCustomColor), { target: { value: '#57a9dc' } })
  fireEvent.change(screen.getByRole('slider', { name: labels.ligandStickRadius }), { target: { value: '0.4' } })
  fireEvent.change(screen.getByRole('slider', { name: labels.ligandSphereScale }), { target: { value: '65' } })
  const lastOptions = () => post.mock.lastCall![0].options
  expect(lastOptions().ligandStyles).toEqual([expect.objectContaining({ residue: expect.objectContaining(first), appearance: expect.objectContaining({ color: '#57a9dc', stickRadius: 0.4, sphereScale: 0.65 }) })])
  post.mockClear()
  await send(second, {}, null)
  await send(second, { token: 'wrong' })
  await send({ ...second, chain: 'Z' })
  await send({ ...second, resi: '601' })
  expect(selection).toHaveProperty('value', ligandKey(first))
  expect(post).not.toHaveBeenCalled()
  await send(second)
  expect(selection).toHaveProperty('value', ligandKey(second))
  expect(screen.getByRole('slider', { name: labels.ligandStickRadius })).toHaveProperty('value', '0.22')
  fireEvent.change(screen.getByRole('combobox', { name: labels.ligandColorMode }), { target: { value: 'single' } })
  fireEvent.change(screen.getByLabelText(labels.ligandCustomColor), { target: { value: '#b45abc' } })
  fireEvent.change(screen.getByRole('combobox', { name: labels.ligandRepresentation }), { target: { value: 'sphere' } })
  expect(screen.queryByRole('slider', { name: labels.ligandStickRadius })).toBeNull()
  fireEvent.click(screen.getByRole('checkbox', { name: labels.showLigand }))
  expect(lastOptions().ligandStyles).toHaveLength(2)
  expect(lastOptions().ligandStyles[1].appearance).toEqual(expect.objectContaining({ visible: false, representation: 'sphere', colorMode: 'single', color: '#b45abc' }))
  fireEvent.change(selection, { target: { value: ligandKey(first) } })
  expect(screen.getByLabelText(labels.ligandCustomColor)).toHaveProperty('value', '#57a9dc')
  expect(screen.getByRole('slider', { name: labels.ligandStickRadius })).toHaveProperty('value', '0.4')
  expect(screen.getByRole('slider', { name: labels.ligandSphereScale })).toHaveProperty('value', '65')
  expect(screen.getByRole('checkbox', { name: labels.showLigand })).toHaveProperty('checked', true)
  fireEvent.click(screen.getByRole('tab', { name: labels.sphere }))
  view.rerender(<ProteinViewer text={text.replace('11.104', '12.104')} fileName="two-ligands.pdb" labels={labels} live />)
  expect(screen.getByLabelText(labels.ligandCustomColor)).toHaveProperty('value', '#57a9dc')
  expect(view.container.querySelector('iframe')).toBe(frame)
  expect(lastOptions().ligandStyles).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: labels.resetLigandAppearance }))
  expect(screen.getByRole('slider', { name: labels.ligandStickRadius })).toHaveProperty('value', '0.22')
  fireEvent.change(selection, { target: { value: ligandKey(second) } })
  expect(screen.getByLabelText(labels.ligandCustomColor)).toHaveProperty('value', '#b45abc')
  expect(screen.getByRole('checkbox', { name: labels.showLigand })).toHaveProperty('checked', false)
  view.rerender(<ProteinViewer text={text} fileName="new.pdb" labels={labels} live />)
  expect(screen.getByRole('combobox', { name: labels.ligand })).toHaveProperty('value', ligandKey(first))
  expect(screen.getByLabelText(labels.ligandCustomColor)).toHaveProperty('value', '#4daf85')
})

describe('protein viewer', () => {
  it.each([{ locale: 'en', labels: en }, { locale: 'zh', labels: zh }])('shows controls and rejects invalid PDB in $locale', async ({ locale, labels }) => {
    const atom = 'ATOM      1  CA  MET A   1      11.104  13.207   9.012  1.00 10.00           C\n'
    const view = render(<ProteinViewer text={atom} fileName="one.pdb" labels={labels} />)
    expect(screen.getByText(`one.pdb · ${labels.atoms}: 1`)).toBeDefined()
    expect(screen.getByRole('button', { name: labels.reset })).toBeDefined()
    await expect(`${view.container.textContent}\n`).toMatchFileSnapshot(`./expected/protein-controls-${locale}.txt`)
    const frame = view.container.querySelector('iframe')
    const cartoon = screen.getByRole('tab', { name: labels.cartoon, selected: true })
    const stick = screen.getByRole('tab', { name: labels.stick })
    const sphere = screen.getByRole('tab', { name: labels.sphere })
    fireEvent.keyDown(cartoon, { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: labels.stick, selected: true })).toBe(stick)
    expect(document.activeElement).toBe(stick)
    fireEvent.keyDown(stick, { key: 'End' })
    expect(screen.getByRole('tabpanel', { name: labels.sphere }).querySelector('iframe')).toBe(frame)
    fireEvent.keyDown(sphere, { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: labels.cartoon, selected: true })).toBe(cartoon)
    expect(document.activeElement).toBe(cartoon)
    view.rerender(<ProteinViewer text="invalid" fileName="two.pdb" labels={labels} />)
    expect(screen.getByText(labels.invalidProtein)).toBeDefined()
    expect(view.container.querySelector('iframe')).toBeNull()
    await expect(`${view.container.textContent}\n`).toMatchFileSnapshot(`./expected/protein-invalid-${locale}.txt`)
  })

  it.each([en, zh])('sends surface color and transparency to the existing frame and retains them across toggles', async labels => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    const token = '11111111-1111-1111-1111-111111111111'
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(token)
    const atom = 'ATOM      1  CA  MET A   1      11.104  13.207   9.012  1.00 10.00           C\n'
    const view = render(<ProteinViewer text={atom} fileName="one.pdb" labels={labels} />)
    await waitFor(() => expect(view.container.querySelector('iframe')?.srcdoc).toBe('<html></html>'))
    const frame = view.container.querySelector('iframe')!
    const post = vi.spyOn(frame.contentWindow!, 'postMessage')
    for (const type of ['ready', 'loaded']) await act(async () => {
      window.dispatchEvent(new MessageEvent('message', { source: frame.contentWindow, data: { token, type } }))
    })
    expect(screen.queryByRole('slider', { name: labels.surfaceTransparency })).toBeNull()
    fireEvent.click(screen.getByRole('checkbox', { name: labels.surface }))
    const slider = screen.getByRole('slider', { name: labels.surfaceTransparency })
    expect(slider).toHaveProperty('value', '30')
    expect(screen.getByRole('combobox', { name: labels.surfaceColor })).toHaveProperty('value', 'white')
    post.mockClear()
    for (const [transparency, opacity] of [[35, 0.65], [0, 1], [100, 0]]) {
      fireEvent.change(slider, { target: { value: String(transparency) } })
      expect(post).toHaveBeenLastCalledWith(expect.objectContaining({
        type: 'options', options: expect.objectContaining({ surface: true, surfaceOpacity: opacity }),
      }), '*')
      expect(slider.getAttribute('aria-valuetext')).toBe(`${transparency}%`)
    }
    const colors = screen.getByRole('combobox', { name: labels.surfaceColor })
    for (const color of ['secondary', 'white', 'hydrophobicity']) {
      fireEvent.change(colors, { target: { value: color } })
      expect(post).toHaveBeenLastCalledWith(expect.objectContaining({
        type: 'options', options: expect.objectContaining({ surface: true, surfaceColor: color, surfaceOpacity: 0 }),
      }), '*')
      if (color === 'white') expect(screen.queryByRole('group', { name: labels.surfaceLegend })).toBeNull()
      else {
        const legend = screen.getByRole('group', { name: labels.surfaceLegend })
        expect(legend.textContent).toContain(labels.surfaceUnknown)
        expect(legend.textContent).toContain(color === 'secondary' ? labels.surfaceHelix : labels.surfaceHydrophilic)
        expect(legend.textContent).toContain(color === 'secondary' ? labels.surfaceSheet : labels.surfaceHydrophobic)
      }
    }
    fireEvent.click(screen.getByRole('checkbox', { name: labels.surface }))
    expect(screen.queryByRole('slider', { name: labels.surfaceTransparency })).toBeNull()
    expect(screen.queryByRole('combobox', { name: labels.surfaceColor })).toBeNull()
    expect(screen.queryByRole('group', { name: labels.surfaceLegend })).toBeNull()
    fireEvent.click(screen.getByRole('checkbox', { name: labels.surface }))
    expect(screen.getByRole('slider', { name: labels.surfaceTransparency })).toHaveProperty('value', '100')
    expect(screen.getByRole('combobox', { name: labels.surfaceColor })).toHaveProperty('value', 'hydrophobicity')
    expect(view.container.querySelector('iframe')).toBe(frame)
    expect(post.mock.calls.every(call => call[0].type === 'options')).toBe(true)
  })

  it.each([en, zh])('retains ribbon appearance across representation changes and live edits', async labels => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    const token = '11111111-1111-1111-1111-111111111111'
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(token)
    const atom = 'ATOM      1  CA  MET A   1      11.104  13.207   9.012  1.00 10.00           C\n'
    const view = render(<ProteinViewer text={atom} fileName="one.pdb" labels={labels} live />)
    await waitFor(() => expect(view.container.querySelector('iframe')?.srcdoc).toBe('<html></html>'))
    const frame = view.container.querySelector('iframe')!
    const post = vi.spyOn(frame.contentWindow!, 'postMessage')
    for (const type of ['ready', 'loaded']) await act(async () => {
      window.dispatchEvent(new MessageEvent('message', { source: frame.contentWindow, data: { token, type } }))
    })
    const visibility = screen.getByRole('checkbox', { name: labels.showCartoon })
    const thickness = screen.getByRole('slider', { name: labels.cartoonThickness })
    const width = screen.getByRole('slider', { name: labels.cartoonWidth })
    const shape = screen.getByRole('combobox', { name: labels.cartoonShape })
    const color = screen.getByRole('combobox', { name: labels.cartoonColor })
    expect(visibility).toHaveProperty('checked', true)
    expect(thickness).toHaveProperty('value', '0.4')
    expect(width).toHaveProperty('value', '125')
    expect(shape).toHaveProperty('value', 'oval')
    expect(color).toHaveProperty('value', 'secondary')
    expect(screen.getByRole('group', { name: labels.cartoonLegend }).textContent).toContain(labels.cartoonCoil)
    fireEvent.change(color, { target: { value: 'single' } })
    const picker = screen.getByLabelText(labels.cartoonCustomColor)
    fireEvent.change(picker, { target: { value: '#7694b8' } })
    expect(post).toHaveBeenLastCalledWith(expect.objectContaining({
      type: 'options', options: expect.objectContaining({ cartoonColor: 'single', cartoonCustomColor: '#7694b8' }),
    }), '*')
    for (const value of ['chain', 'spectrum', 'secondary', 'single']) {
      fireEvent.change(color, { target: { value } })
      expect(post).toHaveBeenLastCalledWith(expect.objectContaining({
        type: 'options', options: expect.objectContaining({ cartoonColor: value }),
      }), '*')
      expect(screen.queryByRole('group', { name: labels.cartoonLegend }) !== null).toBe(value === 'secondary')
    }
    expect(screen.getByLabelText(labels.cartoonCustomColor)).toHaveProperty('value', '#7694b8')
    for (const value of ['50', '150', '200']) {
      fireEvent.change(width, { target: { value } })
      expect(width.getAttribute('aria-valuetext')).toBe(`${value}%`)
      expect(post).toHaveBeenLastCalledWith(expect.objectContaining({
        type: 'options', options: expect.objectContaining({ cartoonWidthScale: Number(value) / 100, cartoonThickness: 0.4 }),
      }), '*')
    }
    for (const value of ['edged', 'oval', 'rectangle']) {
      fireEvent.change(shape, { target: { value } })
      expect(post).toHaveBeenLastCalledWith(expect.objectContaining({
        type: 'options', options: expect.objectContaining({ cartoonShape: value, cartoonWidthScale: 2 }),
      }), '*')
    }
    for (const value of ['0.1', '0.75', '1']) {
      fireEvent.change(thickness, { target: { value } })
      expect(thickness.getAttribute('aria-valuetext')).toBe(`${Number(value).toFixed(2)} Å`)
      expect(post).toHaveBeenLastCalledWith(expect.objectContaining({
        type: 'options', options: expect.objectContaining({ showCartoon: true, cartoonThickness: Number(value) }),
      }), '*')
    }
    fireEvent.click(screen.getByRole('checkbox', { name: labels.surface }))
    post.mockClear()
    fireEvent.click(visibility)
    expect(thickness).toHaveProperty('disabled', true)
    expect(width).toHaveProperty('disabled', true)
    expect(shape).toHaveProperty('disabled', true)
    expect(color).toHaveProperty('disabled', true)
    expect(screen.getByLabelText(labels.cartoonCustomColor)).toHaveProperty('disabled', true)
    expect(post).toHaveBeenLastCalledWith(expect.objectContaining({
      type: 'options', options: expect.objectContaining({ style: 'cartoon', showCartoon: false, cartoonThickness: 1, cartoonWidthScale: 2, cartoonShape: 'rectangle', surface: true }),
    }), '*')
    fireEvent.click(screen.getByRole('tab', { name: labels.stick }))
    expect(screen.queryByRole('checkbox', { name: labels.showCartoon })).toBeNull()
    expect(screen.queryByRole('slider', { name: labels.cartoonThickness })).toBeNull()
    expect(post).toHaveBeenLastCalledWith(expect.objectContaining({
      type: 'options', options: expect.objectContaining({ style: 'stick' }),
    }), '*')
    fireEvent.click(screen.getByRole('tab', { name: labels.cartoon }))
    expect(screen.getByRole('checkbox', { name: labels.showCartoon })).toHaveProperty('checked', false)
    expect(screen.getByRole('slider', { name: labels.cartoonThickness })).toHaveProperty('value', '1')
    expect(screen.getByRole('slider', { name: labels.cartoonWidth })).toHaveProperty('value', '200')
    expect(screen.getByRole('combobox', { name: labels.cartoonShape })).toHaveProperty('value', 'rectangle')
    expect(screen.getByRole('combobox', { name: labels.cartoonColor })).toHaveProperty('value', 'single')
    expect(screen.getByLabelText(labels.cartoonCustomColor)).toHaveProperty('value', '#7694b8')
    expect(view.container.querySelector('iframe')).toBe(frame)
    expect(post.mock.calls.every(call => call[0].type === 'options')).toBe(true)
    view.rerender(<ProteinViewer text={atom.replace('11.104', '12.104')} fileName="one.pdb" labels={labels} live />)
    expect(view.container.querySelector('iframe')).toBe(frame)
    expect(post).toHaveBeenLastCalledWith(expect.objectContaining({
      type: 'load', options: expect.objectContaining({ showCartoon: false, cartoonThickness: 1, cartoonWidthScale: 2, cartoonShape: 'rectangle', cartoonColor: 'single', cartoonCustomColor: '#7694b8', surface: true }),
    }), '*')
    fireEvent.click(screen.getByRole('checkbox', { name: labels.showCartoon }))
    expect(screen.getByRole('slider', { name: labels.cartoonThickness })).toHaveProperty('disabled', false)
    expect(post).toHaveBeenLastCalledWith(expect.objectContaining({
      type: 'options', options: expect.objectContaining({ showCartoon: true, cartoonThickness: 1, cartoonWidthScale: 2, cartoonShape: 'rectangle', surface: true }),
    }), '*')
    view.rerender(<ProteinViewer text={atom} fileName="two.pdb" labels={labels} live />)
    expect(screen.getByRole('checkbox', { name: labels.showCartoon })).toHaveProperty('checked', true)
    expect(screen.getByRole('slider', { name: labels.cartoonThickness })).toHaveProperty('value', '0.4')
    expect(screen.getByRole('slider', { name: labels.cartoonWidth })).toHaveProperty('value', '125')
    expect(screen.getByRole('combobox', { name: labels.cartoonShape })).toHaveProperty('value', 'oval')
    expect(screen.getByRole('combobox', { name: labels.cartoonColor })).toHaveProperty('value', 'secondary')
  })
})

it('updates the background in place, downloads authenticated PNG and clears actions on file change', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  const token = '11111111-1111-1111-1111-111111111111'
  const uuid = vi.spyOn(crypto, 'randomUUID').mockReturnValue(token)
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { expect(this.isConnected).toBe(true) })
  const atom = 'HETATM    1  C   LIG A   1      11.104  13.207   9.012  1.00 10.00           C\n'
  const view = render(<ProteinViewer text={atom} fileName="first.pdb" labels={en} bgColor="#eef4ff" />)
  const connect = async () => {
    await waitFor(() => expect(view.container.querySelector('iframe')?.srcdoc).toBe('<html></html>'))
    const frame = view.container.querySelector('iframe')
    if (frame?.contentWindow === null || frame?.contentWindow === undefined) throw new Error('No frame')
    const post = vi.spyOn(frame.contentWindow, 'postMessage')
    for (const type of ['ready', 'loaded']) await act(async () => { window.dispatchEvent(new MessageEvent('message', { source: frame.contentWindow, data: { token, type } })) })
    return { frame, post }
  }
  const old = await connect()
  expect(screen.getByRole('tab', { name: en.stick, selected: true })).toBeDefined()
  expect(old.post).toHaveBeenNthCalledWith(1, expect.objectContaining({
    type: 'load', options: expect.objectContaining({ bgColor: '#eef4ff' }),
  }), '*')
  fireEvent.click(screen.getByRole('tab', { name: en.sphere }))
  old.post.mockClear()
  view.rerender(<ProteinViewer text={atom} fileName="first.pdb" labels={en} bgColor="ivory" />)
  expect(view.container.querySelector('iframe')).toBe(old.frame)
  expect(old.post).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    type: 'options', options: expect.objectContaining({ style: 'sphere', bgColor: 'ivory' }),
  }), '*')
  const background = screen.getByRole('combobox', { name: en.backgroundColor })
  expect(background).toHaveProperty('value', 'default')
  old.post.mockClear()
  for (const color of ['#ffffff', '#d9dde3', '#000000']) {
    fireEvent.change(background, { target: { value: color } })
    expect(old.post).toHaveBeenLastCalledWith(expect.objectContaining({
      type: 'options', options: expect.objectContaining({ style: 'sphere', bgColor: color }),
    }), '*')
  }
  fireEvent.change(background, { target: { value: 'custom' } })
  const picker = screen.getByLabelText(en.customBackgroundColor)
  expect(picker).toHaveProperty('type', 'color')
  fireEvent.change(picker, { target: { value: '#283747' } })
  expect(old.post).toHaveBeenLastCalledWith(expect.objectContaining({
    type: 'options', options: expect.objectContaining({ style: 'sphere', bgColor: '#283747' }),
  }), '*')
  fireEvent.change(background, { target: { value: '#ffffff' } })
  expect(screen.queryByLabelText(en.customBackgroundColor)).toBeNull()
  fireEvent.change(background, { target: { value: 'custom' } })
  expect(screen.getByLabelText(en.customBackgroundColor)).toHaveProperty('value', '#283747')
  old.post.mockClear()
  view.rerender(<ProteinViewer text={atom} fileName="first.pdb" labels={en} bgColor="#aabbcc" />)
  expect(old.post).not.toHaveBeenCalled()
  fireEvent.change(background, { target: { value: 'default' } })
  expect(old.post).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    type: 'options', options: expect.objectContaining({ style: 'sphere', bgColor: '#aabbcc' }),
  }), '*')
  expect(view.container.querySelector('iframe')).toBe(old.frame)
  expect(screen.getByRole('checkbox', { name: en.surface })).toHaveProperty('checked', false)
  fireEvent.change(background, { target: { value: '#000000' } })
  fireEvent.click(screen.getByRole('button', { name: en.savePng }))
  expect(old.post).toHaveBeenLastCalledWith({ token, type: 'png', transparent: false }, '*')
  old.post.mockClear()
  fireEvent.click(screen.getByRole('checkbox', { name: en.transparentPng }))
  expect(old.post).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: en.savePng }))
  expect(old.post).toHaveBeenCalledExactlyOnceWith({ token, type: 'png', transparent: true }, '*')
  fireEvent.click(screen.getByRole('checkbox', { name: en.transparentPng }))
  expect(old.post).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: en.savePng }))
  expect(old.post).toHaveBeenLastCalledWith({ token, type: 'png', transparent: false }, '*')
  expect(old.post.mock.calls.every(call => call[0].type === 'png')).toBe(true)
  fireEvent.click(screen.getByRole('checkbox', { name: en.transparentPng }))
  fireEvent.click(screen.getByRole('button', { name: en.focusLigand }))
  fireEvent.click(screen.getByRole('button', { name: en.reset }))
  expect(old.post.mock.calls.map(call => call[0].type)).toEqual(expect.arrayContaining(['png', 'focus', 'reset']))
  await act(async () => { window.dispatchEvent(new MessageEvent('message', { source: old.frame.contentWindow, data: { token, type: 'png', uri: 'data:image/png;base64,cG5n' } })) })
  expect(click).toHaveBeenCalledTimes(1)
  expect(click.mock.contexts[0]).toHaveProperty('download', 'first.png')
  expect(click.mock.contexts[0]).toHaveProperty('isConnected', false)
  view.rerender(<ProteinViewer text={atom.replace('11.104', '12.104')} fileName="second.pdb" labels={en} />)
  const next = await connect()
  expect(next.frame).not.toBe(old.frame)
  expect(next.post.mock.calls.map(call => call[0].type)).toEqual(['load', 'options'])
  expect(screen.getByRole('checkbox', { name: en.spin })).toHaveProperty('checked', false)
  expect(screen.getByRole('checkbox', { name: en.transparentPng })).toHaveProperty('checked', false)
  expect(screen.getByRole('combobox', { name: en.backgroundColor })).toHaveProperty('value', 'default')
  expect(next.post).toHaveBeenLastCalledWith(expect.objectContaining({
    type: 'options', options: expect.objectContaining({ bgColor: undefined }),
  }), '*')
  click.mockRestore()
  uuid.mockRestore()
})

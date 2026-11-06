// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProteinViewer } from '../src/protein/ProteinViewer.tsx'
import { en, zh } from '../src/locale.ts'

vi.mock('../src/protein/frame.ts', () => ({ proteinFrameDocument: () => '<html></html>' }))
afterEach(() => { cleanup(); vi.unstubAllGlobals() })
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
  fireEvent.click(screen.getByRole('button', { name: en.savePng }))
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
  click.mockRestore()
  uuid.mockRestore()
})

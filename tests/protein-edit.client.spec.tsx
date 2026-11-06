// @vitest-environment jsdom
import { useState } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { ProteinEditor } from '../src/protein/ProteinViewer.tsx'
import type { ProteinDraft } from '../src/protein/ProteinEditor.tsx'
import { parsePdbAtoms, replaceAtomField } from '../src/protein/edit.ts'
import { en, zh, type BioExplorerLabels } from '../src/locale.ts'

vi.mock('../src/protein/frame.ts', () => ({ proteinFrameDocument: () => '<html></html>' }))
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

const atom = 'ATOM      1  CA  MET A   1      11.104  13.207   9.012  1.00 10.00           C'
const original = `HEADER    EDIT EXAMPLE\r\n${atom}\r\nTER\r\nEND\r\n`

function Example({ text = original, labels = en, changed, hold }: { text?: string; labels?: BioExplorerLabels; changed?: (text: string) => void; hold?: (pending: boolean) => void }) {
  const [draft, setDraft] = useState<ProteinDraft>()
  return <ProteinEditor text={text} fileName="example.pdb" labels={labels} draft={draft} {...hold === undefined ? {} : { hold }} edit={(text, valid) => {
    setDraft(previous => ({ text, validText: valid ? text : previous?.validText, status: valid ? 'local' : 'invalid', writing: false }))
    if (valid) changed?.(text)
  }} />
}

it('changes exactly one fixed column without disturbing BOM, records, mixed line endings, or a missing final newline', () => {
  const source = `\uFEFFHEADER    EDIT EXAMPLE\r\n${atom}\nTER\r\nEND`
  const rows = parsePdbAtoms(source)
  const row = rows?.[0]
  if (row === undefined) throw new Error('Expected a parsed atom')
  expect(replaceAtomField(source, row, 'x', '-999.999')).toBe(source.replace('  11.104', '-999.999'))
  expect(replaceAtomField(source, row, 'x', '-1000')).toBeUndefined()
  expect(replaceAtomField(source, row, 'x', '1.0001')).toBeUndefined()
  expect(replaceAtomField(source, row, 'x', '1000000000000000000000')).toBeUndefined()
  expect(replaceAtomField(source, row, 'occupancy', '')).toBe(source.replace('  1.00', '      '))
})

it('synchronizes table edits and valid source, retaining the last valid frame and model on malformed source', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  const token = '11111111-1111-1111-1111-111111111111'
  vi.spyOn(crypto, 'randomUUID').mockReturnValue(token)
  const changed = vi.fn()
  const view = render(<Example changed={changed} />)
  await waitFor(() => expect(view.container.querySelector('iframe')?.srcdoc).toBe('<html></html>'))
  const frame = view.container.querySelector('iframe')
  if (frame?.contentWindow == null) throw new Error('Expected a protein frame')
  const post = vi.spyOn(frame.contentWindow, 'postMessage')
  for (const type of ['ready', 'loaded']) await act(async () => {
    window.dispatchEvent(new MessageEvent('message', { source: frame.contentWindow, data: { token, type } }))
  })
  post.mockClear()
  const x = screen.getByRole('textbox', { name: 'X · line 2' })
  fireEvent.change(x, { target: { value: '12.304' } })
  fireEvent.blur(x)
  const fromTable = original.replace('11.104', '12.304')
  expect(changed).toHaveBeenLastCalledWith(fromTable)
  expect(screen.queryByRole('textbox', { name: en.pdbSource })).toBeNull()
  const sourceTab = screen.getByRole('tab', { name: en.pdbSource })
  const tableTab = screen.getByRole('tab', { name: en.atomTable })
  fireEvent.click(sourceTab)
  expect(within(screen.getByRole('tabpanel', { name: en.pdbSource })).getByRole('status', { name: en.loading })).toBeDefined()
  expect(screen.queryByRole('table')).toBeNull()
  const source = await screen.findByRole('textbox', { name: en.pdbSource })
  expect(source).toHaveProperty('value', fromTable.replace(/\r\n/gu, '\n'))
  expect(post).toHaveBeenCalledWith(expect.objectContaining({ type: 'load', text: fromTable }), '*')
  const fromRaw = fromTable.replace('12.304', '16.904')
  fireEvent.change(source, { target: { value: fromRaw.replace(/\r\n/gu, '\n') } })
  expect(changed).toHaveBeenLastCalledWith(fromRaw)
  expect(post).toHaveBeenCalledWith(expect.objectContaining({ type: 'load', text: fromRaw }), '*')
  post.mockClear()
  fireEvent.change(source, { target: { value: fromRaw.replace('16.904', 'broken') } })
  expect(source).toHaveProperty('value', expect.stringContaining('broken'))
  expect(screen.getByRole('alert').textContent).toBe(en.editInvalid)
  fireEvent.click(tableTab)
  expect(screen.queryByRole('textbox', { name: en.pdbSource })).toBeNull()
  expect(within(await screen.findByRole('table')).getByText('16.904')).toBeDefined()
  expect(screen.queryByRole('textbox', { name: 'X · line 2' })).toBeNull()
  fireEvent.click(sourceTab)
  expect(await screen.findByRole('textbox', { name: en.pdbSource })).toHaveProperty('value', expect.stringContaining('broken'))
  expect(view.container.querySelector('iframe')).toBe(frame)
  expect(post).not.toHaveBeenCalled()
  expect(changed).toHaveBeenCalledTimes(2)
})

it('retains the atom page and a cell draft that cannot fit its PDB column when switching tabs', async () => {
  const text = Array.from({ length: 51 }, () => atom).join('\n')
  const changed = vi.fn()
  const hold = vi.fn()
  render(<Example text={text} changed={changed} hold={hold} />)
  expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(51)
  fireEvent.click(screen.getByRole('button', { name: en.next }))
  const x = screen.getByRole('textbox', { name: 'X · line 51' })
  fireEvent.change(x, { target: { value: '-1000' } })
  expect(hold).toHaveBeenLastCalledWith(true)
  fireEvent.blur(x)
  expect(x).toHaveProperty('value', '-1000')
  expect(screen.getByRole('alert').textContent).toBe(en.editCellInvalid)
  const sourceTab = screen.getByRole('tab', { name: en.pdbSource })
  const tableTab = screen.getByRole('tab', { name: en.atomTable })
  fireEvent.click(sourceTab)
  expect(await screen.findByRole('textbox', { name: en.pdbSource })).toHaveProperty('value', text)
  expect(changed).not.toHaveBeenCalled()
  expect(hold).toHaveBeenLastCalledWith(true)
  fireEvent.click(tableTab)
  expect(await screen.findByRole('textbox', { name: 'X · line 51' })).toHaveProperty('value', '-1000')
  expect(screen.getByRole('alert').textContent).toBe(en.editCellInvalid)
  const fromRaw = `${text.slice(0, -atom.length)}${atom.replace('11.104', '12.304')}`
  fireEvent.click(sourceTab)
  fireEvent.change(await screen.findByRole('textbox', { name: en.pdbSource }), { target: { value: fromRaw } })
  fireEvent.click(tableTab)
  expect(await screen.findByRole('textbox', { name: 'X · line 51' })).toHaveProperty('value', '12.304')
  expect(hold).toHaveBeenLastCalledWith(false)
})

it('loads only the last editor tab selected by keyboard during rapid switching', async () => {
  render(<Example />)
  const table = screen.getByRole('tab', { name: en.atomTable, selected: true })
  const source = screen.getByRole('tab', { name: en.pdbSource })
  fireEvent.keyDown(table, { key: 'End' })
  expect(document.activeElement).toBe(source)
  expect(screen.getByRole('tabpanel', { name: en.pdbSource })).toBeDefined()
  fireEvent.keyDown(source, { key: 'Home' })
  expect(document.activeElement).toBe(table)
  const panel = screen.getByRole('tabpanel', { name: en.atomTable })
  expect(within(panel).getByRole('status', { name: en.loading })).toBeDefined()
  expect(await within(panel).findByRole('table')).toBeDefined()
  expect(screen.queryByRole('textbox', { name: en.pdbSource })).toBeNull()
})

it.each([{ locale: 'en', labels: en }, { locale: 'zh', labels: zh }])('shows the editor in $locale', async ({ locale, labels }) => {
  render(<Example labels={labels} />)
  const editor = screen.getByRole('region', { name: labels.editPdb })
  const table = within(editor).getByRole('table', { name: labels.atomTable })
  const tabList = within(editor).getByRole('tablist', { name: labels.editPdb })
  const tabs = within(tabList).getAllByRole('tab').map(tab => tab.textContent).join(' | ')
  const instruction = editor.querySelector('p')?.textContent
  const headers = within(table).getAllByRole('columnheader').map(column => column.textContent).join(' | ')
  fireEvent.click(within(tabList).getByRole('tab', { name: labels.pdbSource }))
  const source = await within(editor).findByRole('textbox', { name: labels.pdbSource })
  fireEvent.change(source, { target: { value: 'broken PDB' } })
  const copy = [tabs, instruction, headers, within(editor).getByRole('alert').textContent].join('\n')
  await expect(`${copy}\n`).toMatchFileSnapshot(`./expected/protein-edit-${locale}.txt`)
})

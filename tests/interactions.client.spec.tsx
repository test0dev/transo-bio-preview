// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MoleculeTable } from '../src/molecule/MoleculeTable.tsx'
import { parseCsv } from '../src/csv/parse.ts'
import { interactionStructures, loadPublicStructure, type StructureLoader } from '../src/csv/interactions.ts'
import { en, zh } from '../src/locale.ts'
vi.mock('../src/protein/ProteinViewer.tsx', () => ({ ProteinViewer: ({ fileName }: { fileName: string }) => <div>{fileName}</div> }))
const csv = readFileSync(join(import.meta.dirname, '../examples/public/samples/urat1_ligand_interactions.csv'), 'utf8')
const atom = 'ATOM      1  CA  MET A   1      11.104  13.207   9.012  1.00 10.00           C\n'
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('interaction CSV', () => {
  it('recognizes explicit records and retains every original field without matching arbitrary PDB-like cells', () => {
    const parsed = parseCsv(csv)
    const groups = interactionStructures(parsed)
    expect(groups.map(group => [group.accession, group.rows.length])).toEqual([['9IRX', 19], ['9IRW', 19]])
    expect(groups[0]?.residues[0]).toEqual({ chain: 'A', resi: 32, resn: 'CYS', icode: '' })
    expect(interactionStructures(parseCsv('structure,name\n9IRX,example'))).toEqual([])
    expect(interactionStructures(parseCsv(csv.replaceAll('9IRX', 'javascript:').replaceAll('9IRW', '../1ABC')))).toEqual([])
    expect(interactionStructures(parseCsv('structure,chain,residue,interaction,atom_pair,distance_A\n1abc_label,B,CYS32A,verbatim,x,3'))[0]?.residues).toEqual([{ chain: 'B', resi: 32, resn: 'CYS', icode: 'A' }])
    if (parsed.kind !== 'ok') throw new Error('Invalid sample')
    expect(groups.flatMap(group => group.rows)).toEqual(parsed.rows)
  })

  it.each([{ locale: 'en', labels: en }, { locale: 'zh', labels: zh }])('automatically loads the first structure, switches and keeps original labels in $locale', async ({ locale, labels }) => {
    const loader = vi.fn<StructureLoader>().mockResolvedValue(atom)
    const view = render(<MoleculeTable text={csv} fileName="urat1_ligand_interactions.csv" labels={labels} loadStructure={loader} />)
    expect(await screen.findByText('9IRX.pdb')).toBeDefined()
    expect(loader.mock.calls[0]?.[0]).toBe('9IRX')
    expect(screen.getByText('CAT...CA')).toBeDefined()
    await expect(`${view.container.textContent}\n`).toMatchFileSnapshot(`./expected/interactions-${locale}.txt`)
    fireEvent.click(screen.getByRole('button', { name: '9IRW_urate' }))
    expect(await screen.findByText('9IRW.pdb')).toBeDefined()
    expect(loader.mock.calls[1]?.[0]).toBe('9IRW')
    expect(screen.queryByText('CAT...CA')).toBeNull()
    expect(screen.getAllByText('potential H-bond / polar')).toHaveLength(2)
    fireEvent.click(screen.getByRole('checkbox', { name: labels.allRecords }))
    expect(screen.getByText('CAT...CA')).toBeDefined()
  })

  it('cancels switching and disposal, rejects stale successful loads, and retries without losing CSV data', async () => {
    let resolveOld: (value: string) => void = () => { throw new Error('No old load') }
    const loader = vi.fn<StructureLoader>().mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve })).mockRejectedValueOnce(new Error('Offline')).mockResolvedValue(atom)
    const view = render(<MoleculeTable text={csv} fileName="interactions.csv" labels={en} loadStructure={loader} />)
    await waitFor(() => expect(loader).toHaveBeenCalledTimes(1))
    const firstSignal = loader.mock.calls[0]?.[1]
    fireEvent.click(screen.getByRole('button', { name: '9IRW_urate' }))
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', en.structureError)
    expect(firstSignal?.aborted).toBe(true)
    await act(async () => { resolveOld(atom) })
    expect(screen.queryByText('9IRX.pdb')).toBeNull()
    expect(screen.getByText('O24...NZ')).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: en.retry }))
    expect(await screen.findByText('9IRW.pdb')).toBeDefined()
    view.unmount()
    expect(loader.mock.calls.at(-1)?.[1].aborted).toBe(true)
  })

  it('paginates all original columns and unmatched records in batches of 50', async () => {
    const text = `structure,chain,residue,interaction,atom_pair,distance_A,extra\n${Array.from({ length: 101 }, (_, i) => `${i === 100 ? 'unrecognized' : '9IRX'},A,CYS32,source,pair${i},3,original${i}`).join('\n')}`
    render(<MoleculeTable text={text} fileName="many.csv" labels={en} loadStructure={async () => atom} />)
    expect(screen.getAllByRole('row')).toHaveLength(51)
    fireEvent.click(screen.getByRole('checkbox', { name: en.allRecords }))
    fireEvent.click(screen.getByRole('button', { name: en.next }))
    expect(screen.getByText('original50')).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: en.next }))
    expect(screen.getByText('original100')).toBeDefined()
    expect(screen.getAllByRole('row')).toHaveLength(2)
    await screen.findByText('9IRX.pdb')
  })

  it('restricts downloads to the public endpoint with cancellation and omitted credentials', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, text: async () => atom })
    vi.stubGlobal('fetch', fetcher)
    const controller = new AbortController()
    expect(await loadPublicStructure('9irx', controller.signal)).toBe(atom)
    expect(fetcher).toHaveBeenCalledWith('https://files.rcsb.org/download/9IRX.pdb', { signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
    await expect(loadPublicStructure('https://host/1ABC', controller.signal)).rejects.toThrow('Invalid public PDB accession')
    expect(fetcher).toHaveBeenCalledTimes(1)
    fetcher.mockResolvedValue({ ok: false, status: 404 })
    await expect(loadPublicStructure('1ABC', controller.signal)).rejects.toThrow('404')
  })
})

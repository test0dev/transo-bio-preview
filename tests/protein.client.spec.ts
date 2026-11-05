import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { pdbInfo, pdbDetails } from '../src/protein/info.ts'

describe('PDB information', () => {
  it('counts atoms with numeric coordinates and identifies protein records', () => {
    const text = 'ATOM      1  CA  MET A   1      11.104  13.207   9.012  1.00 10.00           C\nHETATM    2  O   HOH A   2      12.000  14.000  10.000  1.00 10.00           O\n'
    expect(pdbInfo(text)).toEqual({ atoms: 2, protein: true })
    expect(pdbInfo('ATOM invalid')).toEqual({ atoms: 0, protein: false })
  })
})

describe('PDB ligands', () => {
  it.each([['9IRX', 'R75', 601, 22], ['9IRW', 'URC', 701, 12]] as const)('identifies actual ligand records in %s', (accession, resn, resi, atoms) => {
    const text = readFileSync(new URL(`../examples/public/samples/${accession}.pdb`, import.meta.url), 'utf8')
    const details = pdbDetails(text)
    expect(details.ligands).toEqual([{ chain: 'A', resi, resn, icode: '', atoms }])
    expect(details.chains).toEqual(['A'])
    expect(details.title).toContain('URAT1')
  })
})

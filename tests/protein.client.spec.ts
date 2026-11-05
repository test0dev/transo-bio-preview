import { describe, expect, it } from 'vitest'
import { pdbInfo } from '../src/protein/info.ts'

describe('PDB information', () => {
  it('counts atoms with numeric coordinates and identifies protein records', () => {
    const text = 'ATOM      1  CA  MET A   1      11.104  13.207   9.012  1.00 10.00           C\nHETATM    2  O   HOH A   2      12.000  14.000  10.000  1.00 10.00           O\n'
    expect(pdbInfo(text)).toEqual({ atoms: 2, protein: true })
    expect(pdbInfo('ATOM invalid')).toEqual({ atoms: 0, protein: false })
  })
})

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { hasSmilesColumn, parseCsv } from '../src/csv/parse.ts'

describe('molecule CSV', () => {
  it('retains the original example fields and molecules', () => {
    const source = readFileSync(new URL('../examples/public/samples/atorvastatin_analog_designs.csv', import.meta.url), 'utf8')
    const result = parseCsv(source)
    expect(result.kind).toBe('ok')
    if (result.kind !== 'ok') return
    expect(result.headers).toHaveLength(17)
    expect(result.rows).toHaveLength(21)
    expect(result.smilesColumns).toEqual([2])
  })

  it('detects normalized candidate headers and preserves quoted fields', () => {
    const text = '\ufeff Name , canonical_SMILES,Note\r\n"A, one",CCO,"line 1\nline ""2"""\r\n'
    expect(hasSmilesColumn(text)).toBe(true)
    const result = parseCsv(text)
    expect(result.kind).toBe('ok')
    if (result.kind !== 'ok') return
    expect(result.headers).toEqual([' Name ', ' canonical_SMILES', 'Note'])
    expect(result.rows).toEqual([['A, one', 'CCO', 'line 1\nline "2"']])
    expect(result.smilesColumns).toEqual([1])
  })

  it('recognizes SMILES suffix headers with separators but not arbitrary values', () => {
    expect(hasSmilesColumn('SMILES,isomeric_smiles,canonical_smiles\nC,C,C')).toBe(true)
    const headers = 'SMILES, canonical_smiles ,isomeric_smiles,input smiles,product-SMILES,other_smiles,nonsmiles,smiles_score'
    const result = parseCsv(`${headers}\nC,C,C,C,C,C,C,C`)
    expect(result.kind).toBe('ok')
    if (result.kind === 'ok') expect(result.smilesColumns).toEqual([0, 1, 2, 3, 4, 5])
    expect(hasSmilesColumn('nonsmiles,smiles_score\nCCO,CC')).toBe(false)
    expect(hasSmilesColumn('name,value\na,CCO')).toBe(false)
    expect(hasSmilesColumn('SMILES,name\n"C,name')).toBe(true)
  })

  it('preserves an explicit empty record', () => {
    const result = parseCsv('SMILES,name\nC,first\n,\nO,last\n')
    expect(result.kind).toBe('ok')
    if (result.kind !== 'ok') return
    expect(result.rows).toEqual([['C', 'first'], ['', ''], ['O', 'last']])
  })

  it('reports empty, malformed, and nonrectangular input', () => {
    expect(parseCsv('').kind).toBe('empty')
    expect(parseCsv('SMILES,name\n"C,name').kind).toBe('invalid')
    expect(parseCsv('SMILES,name\nC').kind).toBe('invalid')
  })
})

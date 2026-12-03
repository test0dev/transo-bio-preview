// @vitest-environment jsdom
/// <reference path="../src/assets.d.ts" />

import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { TextEncoder, TextDecoder } from 'node:util'
import { URL as NodeURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import library from '3dmol/build/3Dmol-min.js?raw'
import { isPdbml, prepareProtein, proteinFormat } from '../src/protein/formats.ts'
import { pdbDetails, pdbInfo } from '../src/protein/info.ts'

interface Atom { x: number; chain: string; atom: string; resi: number }
const scope: Record<string, unknown> = { console, TextEncoder, TextDecoder, navigator: { userAgent: 'format-test' }, document: {} }
scope.window = scope
runInNewContext(library, scope)
const engine = scope['3Dmol'] as { Parsers: { cif(text: string, options: object): Atom[][] } }

const fields = ['group_PDB', 'auth_atom_id', 'auth_comp_id', 'auth_asym_id', 'auth_seq_id', 'label_asym_id', 'label_seq_id', 'Cartn_x', 'Cartn_y', 'Cartn_z', 'type_symbol', 'label_alt_id', 'pdbx_PDB_model_num', 'pdbx_PDB_ins_code']
const cif = (rows: string[], title = "'A quoted title # with a comment character'"): string => `data_test\n_struct.title ${title}\n# comment\nloop_\n${fields.map(field => `_atom_site.${field}`).join('\n')}\n${rows.join('\n')}\n#\n`
const first = 'ATOM CA ALA LONG 12 LABEL 1 1.25 2 3 C . 7 A'
const ligand = 'HETATM "O3\'" LIG LONG 20 LABEL 2 2 3 4 O . 7 B'

describe('protein format preparation', () => {
  it.each([['x.PDB', 'pdb'], ['x.ENT', 'pdb'], ['x.CIF', 'cif'], ['x.mmCIF', 'cif'], ['x.XML', 'xml'], ['x.pdb.gz', undefined], ['x.bcif', undefined], ['x.gz', undefined], ['x.xml.txt', undefined]])('resolves only the final supported extension of %s', (name, format) => {
    expect(proteinFormat(name)).toBe(format)
  })

  it('preserves PDB and ENT text and metadata, including existing invalid-file handling', () => {
    const text = readFileSync(new NodeURL('../examples/public/samples/formats/3VW9.pdb', import.meta.url), 'utf8')
    expect(prepareProtein(text, 'sample.ent')).toEqual({ format: 'pdb', text, info: pdbInfo(text), details: pdbDetails(text) })
    expect(prepareProtein('invalid', 'sample.pdb').info.atoms).toBe(0)
    expect(() => prepareProtein(text, 'sample.pdb.gz')).toThrow('Unsupported')
  })

  it('selects the first numbered model and blank/A conformers and retains long chains and insertion codes', () => {
    const prepared = prepareProtein(cif([first, ligand, 'ATOM CB ALA LONG 12 LABEL 1 2 3 4 C A 7 A', 'ATOM CB ALA LONG 12 LABEL 1 8 9 10 C B 7 A', 'ATOM CA ALA OTHER 1 OTHER 1 9 9 9 C . 8 ?']), 'test.mmcif')
    expect(prepared.info).toEqual({ atoms: 3, protein: true })
    expect(prepared.details).toEqual({ title: 'A quoted title # with a comment character', chains: ['LONG'], ligands: [{ chain: 'LONG', resi: 20, resn: 'LIG', icode: 'B', atoms: 1 }] })
    expect(prepared.insertionCodes).toEqual(['A', 'B', 'A'])
    const atoms = engine.Parsers.cif(prepared.text, {})[0]!
    expect(atoms.map(atom => [atom.atom, atom.chain, atom.resi, atom.x])).toEqual([['CA', 'LONG', 12, 1.25], ["O3'", 'LONG', 20, 2], ['CB', 'LONG', 12, 2]])
  })

  it('reads semicolon titles and falls back from unavailable author identifiers to label identifiers', () => {
    const prepared = prepareProtein(cif(['HETATM O LIG ? ? LABEL 6 1e1 -2.5 .3 O ? 1 .'], '\n;A multiline\ntitle with "quotes" and #\n;'), 'test.cif')
    expect(prepared.details.title).toBe('A multiline\ntitle with "quotes" and #')
    expect(prepared.details.chains).toEqual(['LABEL'])
    expect(prepared.details.ligands[0]).toEqual({ chain: 'LABEL', resi: 6, resn: 'LIG', icode: '', atoms: 1 })
    expect(engine.Parsers.cif(prepared.text, {})[0]![0]!.x).toBe(10)
  })

  it('reads a scalar atom category with label-only identifiers and a blank chain', () => {
    const prepared = prepareProtein('data_labels\n_atom_site.label_atom_id CA\n_atom_site.label_comp_id ALA\n_atom_site.label_seq_id 4\n_atom_site.type_symbol C\n_atom_site.group_PDB ATOM\n_atom_site.Cartn_x 1\n_atom_site.Cartn_y 2\n_atom_site.Cartn_z 3\n', 'labels.cif')
    expect(prepared.info).toEqual({ atoms: 1, protein: true })
    expect(prepared.details.chains).toEqual([''])
    expect(prepared.insertionCodes).toEqual([''])
    expect(engine.Parsers.cif(prepared.text, {})[0]![0]!.atom).toBe('CA')
  })

  it('keeps ligands with distinct insertion codes separate and excludes waters', () => {
    const prepared = prepareProtein(cif([ligand, ligand.replace('7 B', '7 C'), ligand.replace("\"O3'\" LIG", 'O HOH')]), 'ligands.cif')
    expect(prepared.details.ligands.map(value => [value.resn, value.icode, value.atoms])).toEqual([['LIG', 'B', 1], ['LIG', 'C', 1]])
    expect(prepared.info.protein).toBe(false)
  })

  it.each(['data_sf\nloop_\n_refln.index_h\n_refln.index_k\n1 2\n', '', 'not a CIF', cif([first.replace('1.25', 'NaN')]), cif([first.replace('1.25', '?')]), cif([first.replace('1.25', '0x10')]), cif([first + ' extra']), cif([first], "'unterminated"), cif([first], '\n;unterminated')])('rejects missing, malformed or non-coordinate CIF data', text => {
    expect(() => prepareProtein(text, 'test.cif')).toThrow()
  })

  it('preserves the 3VW9 coordinate sample across CIF and PDBML, including real ligand choices', () => {
    const files = ['3VW9.cif', '3VW9.xml']
    const prepared = files.map(file => prepareProtein(readFileSync(new NodeURL(`../examples/public/samples/formats/${file}`, import.meta.url), 'utf8'), file))
    for (const value of prepared) {
      expect(value.info).toEqual({ atoms: 3390, protein: true })
      expect(value.details.chains).toEqual(['A', 'B'])
      expect(value.details.title).toBe('Human Glyoxalase I with an N-hydroxypyridone inhibitor')
      expect(value.details.ligands).toEqual([
        { chain: 'A', resi: 203, resn: 'HPJ', icode: '', atoms: 28 },
        { chain: 'B', resi: 202, resn: 'HPJ', icode: '', atoms: 28 },
        { chain: 'A', resi: 202, resn: 'EPE', icode: '', atoms: 15 },
        { chain: 'A', resi: 201, resn: 'ZN', icode: '', atoms: 1 },
        { chain: 'B', resi: 201, resn: 'ZN', icode: '', atoms: 1 },
      ])
      const atoms = engine.Parsers.cif(value.text, {})[0]!
      expect(atoms.length).toBe(3390)
      expect(atoms.every(atom => Number.isFinite(atom.x))).toBe(true)
      expect(value.insertionCodes?.length).toBe(atoms.length)
    }
    expect(prepared[0]!.details).toEqual(prepared[1]!.details)
  })

  it('reads namespace-prefixed PDBML and keeps author residue identifiers', () => {
    const xml = '<p:datablock xmlns:p="urn:pdbml"><p:struct><p:title>Title &amp; subtitle</p:title></p:struct><p:atom_siteCategory><p:atom_site><p:group_PDB>ATOM</p:group_PDB><p:auth_atom_id>CA</p:auth_atom_id><p:auth_comp_id>ALA</p:auth_comp_id><p:auth_asym_id>AA</p:auth_asym_id><p:auth_seq_id>42</p:auth_seq_id><p:Cartn_x>1</p:Cartn_x><p:Cartn_y>2</p:Cartn_y><p:Cartn_z>3</p:Cartn_z><p:type_symbol>C</p:type_symbol><p:pdbx_PDB_ins_code>D</p:pdbx_PDB_ins_code></p:atom_site></p:atom_siteCategory></p:datablock>'
    const prepared = prepareProtein(xml, 'sample.xml')
    expect(prepared.info.atoms).toBe(1)
    expect(prepared.details).toEqual({ title: 'Title & subtitle', chains: ['AA'], ligands: [] })
    expect(prepared.insertionCodes).toEqual(['D'])
    expect(engine.Parsers.cif(prepared.text, {})[0]![0]!.resi).toBe(42)
  })

  it.each(['<unrelated><atom_site /></unrelated>', '<datablock />', '<datablock><atom_site></datablock>', '<!DOCTYPE datablock [<!ENTITY title "external">]><datablock />', '<datablock><atom_site><Cartn_x>NaN</Cartn_x></atom_site></datablock>'])('rejects unrelated, malformed and coordinate-free XML', text => {
    expect(() => prepareProtein(text, 'sample.xml')).toThrow()
  })

  it('matches PDBML namespaces and coordinate categories while leaving other XML alone', () => {
    expect(isPdbml('<p:datablock xmlns:p="http://pdbml.pdb.org/schema/pdbx-v50.xsd" />')).toBe(true)
    expect(isPdbml('<datablock><atom_siteCategory /></datablock>')).toBe(true)
    expect(isPdbml('<datablock />')).toBe(false)
    expect(isPdbml('<unrelated />')).toBe(false)
    expect(isPdbml('<datablock><atom_siteCategory /></wrong>')).toBe(false)
    expect(isPdbml('<!DOCTYPE datablock><datablock><atom_siteCategory /></datablock>')).toBe(false)
  })
})

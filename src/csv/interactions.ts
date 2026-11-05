import type { CsvResult } from './parse.ts'
import type { PocketResidue } from '../protein/info.ts'

const REQUIRED = ['structure', 'chain', 'residue', 'interaction', 'atom_pair', 'distance_a']

/** Original interaction records grouped by an explicitly recognized public PDB accession. */
export interface InteractionStructure {
  accession: string
  name: string
  rows: string[][]
  residues: PocketResidue[]
}

/**
 * Recognize the interaction schema without inferring coordinates or interaction classes.
 * @param parsed - Validated CSV cells; headers and original cell values remain untouched.
 * @returns Groups in CSV order, or no groups when the schema or all accession prefixes are unrecognized.
 */
export function interactionStructures(parsed: CsvResult): InteractionStructure[] {
  if (parsed.kind !== 'ok') return []
  const headers = parsed.headers.map(header => header.trim().toLowerCase())
  if (!REQUIRED.every(header => headers.filter(value => value === header).length === 1)) return []
  const structureColumn = headers.indexOf('structure')
  const chainColumn = headers.indexOf('chain')
  const residueColumn = headers.indexOf('residue')
  const groups = new Map<string, InteractionStructure>()
  for (const row of parsed.rows) {
    const name = row[structureColumn] ?? ''
    const match = /^([1-9][a-z0-9]{3})(?:$|[_\s-])/iu.exec(name.trim())
    if (match?.[1] === undefined) continue
    const accession = match[1].toUpperCase()
    let group = groups.get(name)
    if (group === undefined) {
      group = { accession, name, rows: [], residues: [] }
      groups.set(name, group)
    }
    group.rows.push(row)
    const residue = /^([a-z]{3})(-?\d+)([a-z]?)$/iu.exec(row[residueColumn]?.trim() ?? '')
    if (residue === null) continue
    const selection = { chain: row[chainColumn]?.trim() ?? '', resi: Number(residue[2]), resn: residue[1]?.toUpperCase() ?? '', icode: residue[3]?.toUpperCase() ?? '' }
    if (!group.residues.some(value => value.chain === selection.chain && value.resi === selection.resi && value.icode === selection.icode && value.resn === selection.resn)) group.residues.push(selection)
  }
  return [...groups.values()]
}

/** Injectable coordinate loader; reject on failure and honor the owning preview's cancellation signal. */
export type StructureLoader = (accession: string, signal: AbortSignal) => Promise<string>

/**
 * Download only a validated accession from the fixed public RCSB PDB endpoint.
 * @param accession - Four-character PDB accession; no URLs or paths are accepted.
 * @param signal - Preview-owned cancellation signal, aborted on switching or disposal.
 * @returns Complete coordinate text; rejects invalid accessions, HTTP errors and cancellation.
 */
export const loadPublicStructure: StructureLoader = async (accession, signal) => {
  if (!/^[1-9][a-z0-9]{3}$/iu.test(accession)) throw new Error('Invalid public PDB accession')
  const response = await fetch(`https://files.rcsb.org/download/${accession.toUpperCase()}.pdb`, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
  if (!response.ok) throw new Error(`Public PDB download failed: ${response.status}`)
  return response.text()
}

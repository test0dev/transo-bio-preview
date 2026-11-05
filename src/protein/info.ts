/**
 * Count coordinate records and identify whether a structure has protein atoms.
 * @param text - Complete PDB file contents.
 * @returns Number of coordinate records with finite coordinates and whether any use ATOM.
 */
export function pdbInfo(text: string): { atoms: number; protein: boolean } {
  let atoms = 0
  let protein = false
  for (const line of text.split(/\r?\n/u)) {
    const kind = line.slice(0, 6).trim()
    if (kind !== 'ATOM' && kind !== 'HETATM') continue
    const coordinates = [line.slice(30, 38), line.slice(38, 46), line.slice(46, 54)]
    if (coordinates.some(value => value.trim() === '' || !Number.isFinite(Number(value)))) continue
    atoms++
    if (kind === 'ATOM') protein = true
  }
  return { atoms, protein }
}

/** Exact PDB residue selection; insertion code and chain distinguish otherwise equal residue numbers. */
export interface PocketResidue { chain: string; resi: number; resn: string; icode: string }
/** A non-water HETATM residue available for explicit ligand selection. */
export interface PdbLigand extends PocketResidue { atoms: number }

/**
 * Read PDB titles, chains and actual non-water HETATM residues from the first coordinate model.
 * @param text - Complete PDB file contents.
 * @returns Display metadata and ligand choices in descending atom-count order, without assigning chemical interactions.
 */
export function pdbDetails(text: string): { title: string; chains: string[]; ligands: PdbLigand[] } {
  const titles: string[] = []
  const chains = new Set<string>()
  const ligands = new Map<string, PdbLigand>()
  for (const line of text.split(/\r?\n/u)) {
    const kind = line.slice(0, 6).trim()
    if (kind === 'ENDMDL') break
    if (kind === 'TITLE') titles.push(line.slice(10).trim())
    if (kind !== 'ATOM' && kind !== 'HETATM') continue
    if ([line.slice(30, 38), line.slice(38, 46), line.slice(46, 54)].some(value => value.trim() === '' || !Number.isFinite(Number(value)))) continue
    const chain = line.slice(21, 22).trim()
    chains.add(chain)
    const resn = line.slice(17, 20).trim()
    if (kind !== 'HETATM' || ['HOH', 'WAT', 'DOD'].includes(resn)) continue
    const resi = Number(line.slice(22, 26))
    if (!Number.isInteger(resi)) continue
    const icode = line.slice(26, 27).trim()
    const key = JSON.stringify([chain, resi, icode, resn])
    const ligand = ligands.get(key)
    if (ligand === undefined) ligands.set(key, { chain, resi, icode, resn, atoms: 1 })
    else ligand.atoms++
  }
  return { title: titles.join(' '), chains: [...chains], ligands: [...ligands.values()].sort((a, b) => b.atoms - a.atoms) }
}

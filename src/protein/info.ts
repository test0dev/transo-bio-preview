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

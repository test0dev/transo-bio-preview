/** Surface color modes passed as data to the isolated 3Dmol renderer. */
export type SurfaceColor = 'blue' | 'secondary' | 'white' | 'hydrophobicity'

/** PyMOL secondary-structure colors and a diverging hydropathy palette. */
export const surfacePalette = {
  blue: '#729db5',
  white: '#ffffff',
  helix: '#ff0000',
  sheet: '#ffff00',
  coil: '#00ff00',
  hydrophilic: '#3b82f6',
  neutral: '#ffffff',
  hydrophobic: '#f59e0b',
  unknown: '#9ca3af',
} as const

// Kyte & Doolittle, J. Mol. Biol. 157 (1982), 105–132.
// Negative values are hydrophilic; positive values are hydrophobic.
const hydropathy: Readonly<Record<string, number>> = {
  ALA: 1.8, ARG: -4.5, ASN: -3.5, ASP: -3.5, CYS: 2.5,
  GLN: -3.5, GLU: -3.5, GLY: -0.4, HIS: -3.2, ILE: 4.5,
  LEU: 3.8, LYS: -3.9, MET: 1.9, PHE: 2.8, PRO: -1.6,
  SER: -0.8, THR: -0.7, TRP: -0.9, TYR: -1.3, VAL: 4.2,
}

function mixColor(from: string, to: string, amount: number): string {
  const start = Number.parseInt(from.slice(1), 16)
  const end = Number.parseInt(to.slice(1), 16)
  const channels = [16, 8, 0].map(shift => {
    const a = (start >> shift) & 255
    const b = (end >> shift) & 255
    return Math.round(a + (b - a) * amount).toString(16).padStart(2, '0')
  })
  return `#${channels.join('')}`
}

/** Fixed −4.5…+4.5 scale shared by all structures; unknown residues stay gray. */
export const hydrophobicityColors: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(hydropathy).map(([residue, value]) => [residue,
    mixColor(surfacePalette.neutral, value < 0 ? surfacePalette.hydrophilic : surfacePalette.hydrophobic, Math.abs(value) / 4.5),
  ]),
)

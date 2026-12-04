import type { PocketResidue } from './info.ts'

/** User-selected display settings for one ligand in the structure viewer. */
export interface LigandAppearance {
  visible: boolean
  representation: 'stick' | 'ballstick' | 'sphere'
  colorMode: 'element' | 'carbon' | 'single'
  color: string
  stickRadius: number
  sphereScale: number
}

/** Display settings paired with the residue they identify. */
export interface LigandStyle { residue: PocketResidue; appearance: LigandAppearance }

/** Initial display settings for a newly discovered ligand. */
export const ligandDefaults: LigandAppearance = {
  visible: true, representation: 'ballstick', colorMode: 'carbon',
  color: '#4daf85', stickRadius: 0.22, sphereScale: 0.3,
}

/** Keep different chains and insertion codes independently editable.
 * @param residue - residue identity from the loaded structure.
 * @returns the compound key used by the viewer.
 */
export const ligandKey = (residue: PocketResidue): string => JSON.stringify([residue.chain, residue.resi, residue.icode, residue.resn])

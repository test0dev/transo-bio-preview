import type { PocketResidue } from './info.ts'

export interface LigandAppearance {
  visible: boolean
  representation: 'stick' | 'ballstick' | 'sphere'
  colorMode: 'element' | 'carbon' | 'single'
  color: string
  stickRadius: number
  sphereScale: number
}

export interface LigandStyle { residue: PocketResidue; appearance: LigandAppearance }

export const ligandDefaults: LigandAppearance = {
  visible: true, representation: 'ballstick', colorMode: 'carbon',
  color: '#4daf85', stickRadius: 0.22, sphereScale: 0.3,
}

/** Keep different chains and insertion codes independently editable. */
export const ligandKey = ({ chain, resi, icode, resn }: PocketResidue): string => JSON.stringify([chain, resi, icode, resn])

import type { PocketResidue } from './info.ts';
export interface LigandAppearance {
    visible: boolean;
    representation: 'stick' | 'ballstick' | 'sphere';
    colorMode: 'element' | 'carbon' | 'single';
    color: string;
    stickRadius: number;
    sphereScale: number;
}
export interface LigandStyle {
    residue: PocketResidue;
    appearance: LigandAppearance;
}
export declare const ligandDefaults: LigandAppearance;
/** Keep different chains and insertion codes independently editable. */
export declare const ligandKey: ({ chain, resi, icode, resn }: PocketResidue) => string;
//# sourceMappingURL=ligand.d.ts.map
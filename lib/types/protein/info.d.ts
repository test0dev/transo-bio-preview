/**
 * Count coordinate records and identify whether a structure has protein atoms.
 * @param text - Complete PDB file contents.
 * @returns Number of coordinate records with finite coordinates and whether any use ATOM.
 */
export declare function pdbInfo(text: string): {
    atoms: number;
    protein: boolean;
};
/** Exact PDB residue selection; insertion code and chain distinguish otherwise equal residue numbers. */
export interface PocketResidue {
    chain: string;
    resi: number;
    resn: string;
    icode: string;
}
/** A non-water HETATM residue available for explicit ligand selection. */
export interface PdbLigand extends PocketResidue {
    atoms: number;
}
/**
 * Read PDB titles, chains and actual non-water HETATM residues from the first coordinate model.
 * @param text - Complete PDB file contents.
 * @returns Display metadata and ligand choices in descending atom-count order, without assigning chemical interactions.
 */
export declare function pdbDetails(text: string): {
    title: string;
    chains: string[];
    ligands: PdbLigand[];
};
//# sourceMappingURL=info.d.ts.map
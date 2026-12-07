import { type PdbLigand } from './info.ts';
/** Coordinate formats accepted by the protein preview; compressed files remain separate resources. */
export type ProteinFormat = 'pdb' | 'cif' | 'xml';
export interface PreparedProtein {
    format: 'pdb' | 'cif';
    text: string;
    info: {
        atoms: number;
        protein: boolean;
    };
    details: {
        title: string;
        chains: string[];
        ligands: PdbLigand[];
    };
    insertionCodes?: string[];
}
/** Resolve the final filename extension without treating a gzip wrapper as coordinate data. */
export declare function proteinFormat(fileName: string): ProteinFormat | undefined;
/** Match protein XML without claiming unrelated XML files in the document registry. */
export declare function isPdbml(text: string): boolean;
/** Prepare first-model coordinate previews while preserving PDB's existing editor and parser contract. */
export declare function prepareProtein(text: string, fileName: string): PreparedProtein;
//# sourceMappingURL=formats.d.ts.map
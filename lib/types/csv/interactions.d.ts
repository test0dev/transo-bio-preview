import type { CsvResult } from './parse.ts';
import type { PocketResidue } from '../protein/info.ts';
/** Original interaction records grouped by an explicitly recognized public PDB accession. */
export interface InteractionStructure {
    accession: string;
    name: string;
    rows: string[][];
    residues: PocketResidue[];
}
/**
 * Recognize the interaction schema without inferring coordinates or interaction classes.
 * @param parsed - Validated CSV cells; headers and original cell values remain untouched.
 * @returns Groups in CSV order, or no groups when the schema or all accession prefixes are unrecognized.
 */
export declare function interactionStructures(parsed: CsvResult): InteractionStructure[];
/** Injectable coordinate loader; reject on failure and honor the owning preview's cancellation signal. */
export type StructureLoader = (accession: string, signal: AbortSignal) => Promise<string>;
/**
 * Download only a validated accession from the fixed public RCSB PDB endpoint.
 * @param accession - Four-character PDB accession; no URLs or paths are accepted.
 * @param signal - Preview-owned cancellation signal, aborted on switching or disposal.
 * @returns Complete coordinate text; rejects invalid accessions, HTTP errors and cancellation.
 */
export declare const loadPublicStructure: StructureLoader;
//# sourceMappingURL=interactions.d.ts.map
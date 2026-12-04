/** Fixed-column ATOM/HETATM fields that can be replaced without shifting neighboring records. */
declare const fields: {
    readonly x: readonly [30, 38, 3];
    readonly y: readonly [38, 46, 3];
    readonly z: readonly [46, 54, 3];
    readonly occupancy: readonly [54, 60, 2];
    readonly temperature: readonly [60, 66, 2];
};
/** Numeric fields editable without altering atom or residue identity. */
export type AtomField = keyof typeof fields;
/** A coordinate record and its exact source position. */
export interface PdbAtomRow {
    readonly start: number;
    readonly end: number;
    readonly line: number;
    readonly kind: 'ATOM' | 'HETATM';
    readonly serial: string;
    readonly name: string;
    readonly residue: string;
    readonly chain: string;
    readonly coordinates: Readonly<Record<AtomField, string>>;
}
/**
 * Read fixed columns in file order, including every MODEL block.
 * @param text - complete PDB text, preserving its byte layout and line endings.
 * @returns rows if all coordinate records can be read and at least one is present.
 */
export declare function parsePdbAtoms(text: string): readonly PdbAtomRow[] | undefined;
/**
 * Replace exactly one numeric field using its PDB width and precision.
 * @param text - source the row was parsed from.
 * @param row - record to edit.
 * @param field - fixed-width numeric field.
 * @param value - the input's proposed decimal, or blank for an optional field.
 * @returns updated source, or undefined if the value cannot be represented in its column.
 */
export declare function replaceAtomField(text: string, row: PdbAtomRow, field: AtomField, value: string): string | undefined;
/**
 * Restore CRLF for a source loaded with CRLF, which a textarea exposes as LF.
 * @param previous - full file text before the textarea edit.
 * @param input - updated textarea value.
 * @returns replacement text using the file's existing newline style for unchanged lines.
 */
export declare function restoreSourceNewlines(previous: string, input: string): string;
export {};
//# sourceMappingURL=edit.d.ts.map
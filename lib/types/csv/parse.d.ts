/** Parsed original cells and recognized structure columns, or a bounded parsing failure. */
export type CsvResult = {
    kind: 'ok';
    headers: string[];
    rows: string[][];
    smilesColumns: number[];
} | {
    kind: 'empty' | 'invalid' | 'too-large';
};
/**
 * Parse a CSV without truncating its values.
 * @param text - Complete CSV file contents.
 * @returns Original headers and cells with all trimmed, case-insensitive SMILES suffix headers, or a parsing failure.
 */
export declare function parseCsv(text: string): CsvResult;
/**
 * Recognize a structure column from the CSV header without parsing every row.
 * @param text - Complete CSV file contents.
 * @returns Whether the first record contains a recognized SMILES header; row validation belongs to parseCsv.
 */
export declare function hasSmilesColumn(text: string): boolean;
//# sourceMappingURL=parse.d.ts.map
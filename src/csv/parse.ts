import Papa from 'papaparse'

const MAX_BYTES = 25 * 1024 * 1024
const MAX_ROWS = 100_000
const MAX_COLUMNS = 256
const STRUCTURE_HEADER = /(^|[_\s-])smiles$/u

/** Parsed original cells and recognized structure columns, or a bounded parsing failure. */
export type CsvResult =
  | { kind: 'ok'; headers: string[]; rows: string[][]; smilesColumns: number[] }
  | { kind: 'empty' | 'invalid' | 'too-large' }

/**
 * Parse a CSV without truncating its values.
 * @param text - Complete CSV file contents.
 * @returns Original headers and cells with all trimmed, case-insensitive SMILES suffix headers, or a parsing failure.
 */
export function parseCsv(text: string): CsvResult {
  if (text.length === 0) return { kind: 'empty' }
  if (new TextEncoder().encode(text).length > MAX_BYTES) return { kind: 'too-large' }
  const result = Papa.parse<string[]>(text, { delimiter: ',' })
  if (/\r?\n$/u.test(text) && result.data.at(-1)?.length === 1 && result.data.at(-1)?.[0] === '') result.data.pop()
  if (result.errors.length > 0) return { kind: 'invalid' }
  const [headers, ...rows] = result.data
  if (headers === undefined) return { kind: 'empty' }
  if (headers.length > MAX_COLUMNS || rows.length > MAX_ROWS) return { kind: 'too-large' }
  if (rows.some(row => row.length !== headers.length)) return { kind: 'invalid' }
  const smilesColumns = headers.flatMap((header, index) =>
    STRUCTURE_HEADER.test(header.trim().toLowerCase()) ? [index] : [])
  return { kind: 'ok', headers, rows, smilesColumns }
}

/**
 * Recognize a structure column from the CSV header without parsing every row.
 * @param text - Complete CSV file contents.
 * @returns Whether the first record contains a recognized SMILES header; row validation belongs to parseCsv.
 */
export function hasSmilesColumn(text: string): boolean {
  const result = Papa.parse<string[]>(text, { delimiter: ',', preview: 1 })
  return (result.data[0] ?? []).some(header => STRUCTURE_HEADER.test(header.trim().toLowerCase()))
}

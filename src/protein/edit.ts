/** Fixed-column ATOM/HETATM fields that can be replaced without shifting neighboring records. */
const fields = {
  x: [30, 38, 3], y: [38, 46, 3], z: [46, 54, 3],
  occupancy: [54, 60, 2], temperature: [60, 66, 2],
} as const

/** Numeric fields editable without altering atom or residue identity. */
export type AtomField = keyof typeof fields

/** A coordinate record and its exact source position. */
export interface PdbAtomRow {
  readonly start: number
  readonly end: number
  readonly line: number
  readonly kind: 'ATOM' | 'HETATM'
  readonly serial: string
  readonly name: string
  readonly residue: string
  readonly chain: string
  readonly coordinates: Readonly<Record<AtomField, string>>
}

const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/u

/**
 * Read fixed columns in file order, including every MODEL block.
 * @param text - complete PDB text, preserving its byte layout and line endings.
 * @returns rows if all coordinate records can be read and at least one is present.
 */
export function parsePdbAtoms(text: string): readonly PdbAtomRow[] | undefined {
  if (text.includes('\0')) return undefined
  const rows: PdbAtomRow[] = []
  let offset = text.startsWith('\uFEFF') ? 1 : 0
  let lineNumber = 0
  while (offset < text.length) {
    lineNumber++
    const newline = text.indexOf('\n', offset)
    const limit = newline === -1 ? text.length : newline
    const end = text[limit - 1] === '\r' ? limit - 1 : limit
    const start = offset
    offset = limit + 1
    const kind = text.slice(start, Math.min(start + 6, end)).trim()
    if (kind !== 'ATOM' && kind !== 'HETATM') continue
    const line = text.slice(start, end)
    const read = (field: AtomField): string => {
      const [from, to] = fields[field]
      return line.slice(from, to).trim()
    }
    const x = read('x'), y = read('y'), z = read('z'), occupancy = read('occupancy'), temperature = read('temperature')
    if (![x, y, z].every(value => decimal.test(value) && Number.isFinite(Number(value)))
      || ![occupancy, temperature].every(value => value === '' || (decimal.test(value) && Number.isFinite(Number(value))))) return undefined
    rows.push({ start, end, line: lineNumber, kind, serial: line.slice(6, 11).trim(), name: line.slice(12, 16).trim(),
      residue: `${line.slice(17, 20).trim()} ${line.slice(22, 27).trim()}`.trim(), chain: line.slice(21, 22).trim(),
      coordinates: { x, y, z, occupancy, temperature } })
  }
  return rows.length > 0 ? rows : undefined
}

/**
 * Replace exactly one numeric field using its PDB width and precision.
 * @param text - source the row was parsed from.
 * @param row - record to edit.
 * @param field - fixed-width numeric field.
 * @param value - the input's proposed decimal, or blank for an optional field.
 * @returns updated source, or undefined if the value cannot be represented in its column.
 */
export function replaceAtomField(text: string, row: PdbAtomRow, field: AtomField, value: string): string | undefined {
  const [from, to, decimals] = fields[field]
  const trimmed = value.trim()
  const optional = field === 'occupancy' || field === 'temperature'
  if (trimmed === row.coordinates[field]) return text
  if (trimmed === '' && !optional) return undefined
  if (trimmed !== '' && (!decimal.test(trimmed) || !Number.isFinite(Number(trimmed))
    || (trimmed.split('.')[1]?.length ?? 0) > decimals)) return undefined
  const formatted = trimmed === '' ? '' : Number(trimmed).toFixed(decimals)
  if (formatted.length > to - from || (formatted !== '' && !decimal.test(formatted))) return undefined
  const before = text.slice(row.start, Math.min(row.start + from, row.end)).padEnd(from)
  return text.slice(0, row.start) + before + formatted.padStart(to - from) + text.slice(Math.min(row.start + to, row.end))
}

/**
 * Restore CRLF for a source loaded with CRLF, which a textarea exposes as LF.
 * @param previous - full file text before the textarea edit.
 * @param input - updated textarea value.
 * @returns replacement text using the file's existing newline style for unchanged lines.
 */
export function restoreSourceNewlines(previous: string, input: string): string {
  if (!previous.includes('\r\n')) return input
  const endings = Array.from(previous.matchAll(/\r?\n/gu), match => match[0])
  if (endings.every(ending => ending === '\r\n')) return input.replace(/\n/gu, '\r\n')
  const originalLines = previous.split(/\r?\n/u)
  const nextLines = input.split('\n')
  let prefix = 0, suffix = 0
  while (prefix < nextLines.length && nextLines[prefix] === originalLines[prefix]) prefix++
  while (suffix < nextLines.length - prefix && suffix < originalLines.length - prefix
    && nextLines[nextLines.length - suffix - 1] === originalLines[originalLines.length - suffix - 1]) suffix++
  const shift = originalLines.length - nextLines.length
  return nextLines.map((line, index) => {
    if (index === nextLines.length - 1) return line
    const original = index >= nextLines.length - suffix ? index + shift : index
    return line + (endings[original] ?? '\n')
  }).join('')
}

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { en } from '../src/locale.ts'
import { ProteinViewer } from '../src/protein/ProteinViewer.tsx'

vi.mock('../src/protein/frame.ts', () => ({ proteinFrameDocument: () => '<html></html>' }))
afterEach(cleanup)

const structure = [
  'ATOM      1  CA  MET A   1      11.104  13.207   9.012  1.00 10.00           C',
  'HETATM    2  C1  LIG A 601      12.000  14.000  10.000  1.00 10.00           C',
].join('\n')

it.each([
  { mode: 'standalone', pocketLabel: en.nearbyResidues, residues: undefined, defaultLabels: false },
  { mode: 'CSV', pocketLabel: en.pocketResidues, residues: [{ chain: 'A', resi: 1, resn: 'MET', icode: '' }], defaultLabels: true },
])('preserves the residue label preference when the $mode pocket is hidden', async ({ pocketLabel, residues, defaultLabels }) => {
  const { container } = render(<ProteinViewer text={structure} fileName="ligand.pdb" labels={en} pocketResidues={residues} />)
  await waitFor(() => expect(container.querySelector('iframe')?.srcdoc).toBe('<html></html>'))
  const frame = container.querySelector('iframe')
  const pocket = screen.getByRole('checkbox', { name: pocketLabel })
  const residueLabels = screen.getByRole('checkbox', { name: en.residueLabels })

  expect(pocket).toHaveProperty('checked', true)
  expect(residueLabels).toHaveProperty('checked', defaultLabels)
  expect(residueLabels).toHaveProperty('disabled', false)

  fireEvent.click(residueLabels)
  expect(residueLabels).toHaveProperty('checked', !defaultLabels)
  fireEvent.click(pocket)
  expect(pocket).toHaveProperty('checked', false)
  expect(residueLabels).toHaveProperty('disabled', true)
  fireEvent.click(pocket)
  expect(pocket).toHaveProperty('checked', true)
  expect(residueLabels).toHaveProperty('disabled', false)
  expect(residueLabels).toHaveProperty('checked', !defaultLabels)
  expect(container.querySelector('iframe')).toBe(frame)
})

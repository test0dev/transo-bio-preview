// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ProteinViewer } from '../src/protein/ProteinViewer.tsx'
import { en, zh } from '../src/locale.ts'

afterEach(cleanup)
describe('protein viewer', () => {
  it.each([{ locale: 'en', labels: en }, { locale: 'zh', labels: zh }])('shows controls and rejects invalid PDB in $locale', async ({ locale, labels }) => {
    const atom = 'ATOM      1  CA  MET A   1      11.104  13.207   9.012  1.00 10.00           C\n'
    const view = render(<ProteinViewer text={atom} fileName="one.pdb" labels={labels} />)
    expect(screen.getByText(`one.pdb · ${labels.atoms}: 1`)).toBeDefined()
    expect(screen.getByRole('button', { name: labels.reset })).toBeDefined()
    await expect(`${view.container.textContent}\n`).toMatchFileSnapshot(`./expected/protein-controls-${locale}.txt`)
    fireEvent.click(screen.getByRole('button', { name: labels.stick }))
    expect(screen.getByRole('button', { name: labels.stick }).getAttribute('aria-pressed')).toBe('true')
    view.rerender(<ProteinViewer text="invalid" fileName="two.pdb" labels={labels} />)
    expect(screen.getByText(labels.invalidProtein)).toBeDefined()
    expect(view.container.querySelector('iframe')).toBeNull()
    await expect(`${view.container.textContent}\n`).toMatchFileSnapshot(`./expected/protein-invalid-${locale}.txt`)
  })
})

import { describe, expect, it, vi } from 'vitest'
const { getMol, release } = vi.hoisted(() => ({ getMol: vi.fn(), release: vi.fn() }))
vi.mock('@rdkit/rdkit', () => ({ default: async () => ({ get_mol: getMol }) }))
import { MoleculeRenderer } from '../src/molecule/draw.ts'

describe('drawing molecules', () => {
  it('releases molecules, caches successes, and keeps invalid structures separate', async () => {
    const renderer = new MoleculeRenderer()
    getMol.mockImplementation((value: string) => value === 'bad' ? null : { get_svg: () => `<svg>${value}</svg>`, delete: release })
    expect(await renderer.draw('C')).toContain('C')
    expect(await renderer.draw('bad')).toBeNull()
    expect(await renderer.draw('C')).toContain('C')
    expect(getMol).toHaveBeenCalledTimes(2)
    expect(release).toHaveBeenCalledTimes(1)
  })
})

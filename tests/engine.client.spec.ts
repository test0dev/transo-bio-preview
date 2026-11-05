import { afterEach, describe, expect, it, vi } from 'vitest'
import { MoleculeRenderer } from '../src/molecule/draw.ts'

afterEach(() => { vi.restoreAllMocks() })

describe('bundled molecule engine', () => {
  it('renders the supplied atorvastatin structure from the packaged WASM without fetching resources', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network is unavailable'))
    const svg = await new MoleculeRenderer().draw('CC(C)c1c(C(=O)Nc2ccccc2)c(-c2ccccc2)c(-c2ccc(F)cc2)n1CC[C@@H](O)C[C@@H](O)CC(=O)O')
    expect(svg).toContain('<svg')
    expect(svg).toContain('<path')
    expect(fetch).not.toHaveBeenCalled()
  })
})

// @vitest-environment jsdom
/** Source-plane Loader composition over production preview, locale and rendering registries. */
import type { Context } from '@deepseek-ai/cordis'
import { FiberState } from '@deepseek-ai/cordis'
import Loader from '@deepseek-ai/cordis-plugin-loader'
import Include from '@deepseek-ai/cordis-plugin-include'
import { LocaleRuntime } from '@deepseek-ai/dsh-client-locale/client'
import { SlotTestRuntime } from '@deepseek-ai/dsh-client-test-runtime'
import { tearDownEntryFiber } from '@deepseek-ai/dsh-client-modules/client'
import { SessionId } from '@deepseek-ai/dsh-session/types'
import { act, fireEvent } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Config } from '../../../../client/ui-sidebar-documentpreview/src/config.ts'
import { documentTabInfoFactory } from '../../../../client/ui-sidebar-documentpreview/src/client/document/contract.ts'
import { DocumentPreviewRegistry } from '../../../../client/ui-sidebar-documentpreview/src/client/document/registry.ts'
import { apply as applyExcel } from '../../../../client/ui-sidebar-documentpreview/src/client/excel/index.ts'
import * as bioExplorer from '../../src/client/index.ts'

const SLOT = 'sidebar.right.tab.document'
const MOLECULE = '@transo/transo-bio-preview/molecule'
const PROTEIN = '@transo/transo-bio-preview/protein'
const MARKDOWN = '@transo/transo-bio-preview/markdown'
const EXCEL = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/excel'
const NS = 'transoBioExplorer'
let runtime: SlotTestRuntime | undefined
let scratch: string | undefined

afterEach(async () => {
  vi.unstubAllGlobals()
  await runtime?.dispose()
  runtime = undefined
  if (scratch !== undefined) await rm(scratch, { recursive: true, force: true })
  scratch = undefined
})

async function boot() {
  const rt = await SlotTestRuntime.create()
  runtime = rt
  scratch = await mkdtemp(join(tmpdir(), 'transo-bio-loader-'))
  const configPath = join(scratch, 'cordis.yml')
  await writeFile(configPath, await readFile(join(import.meta.dirname, 'cordis.yml'), 'utf8'))
  await rt.ctx.plugin(Loader)
  // Builtins supply the actual source modules without importing built lib artifacts.
  rt.ctx.loader.builtins.include = Include
  rt.ctx.loader.builtins['bio-explorer'] = bioExplorer
  rt.ctx.loader.builtins.excel = {
    inject: ['slots', 'locale', 'documentPreviews'],
    apply: (ctx: Context) => { applyExcel(ctx, Config({}).excel) },
  }
  rt.ctx.loader.builtins['preview-services'] = {
    inject: ['slots'],
    apply(ctx: Context) {
      const locale = new LocaleRuntime(ctx)
      ctx.provide('locale', locale)
      ctx.slots.installLocale(locale)
      ctx.provide('documentPreviews', new DocumentPreviewRegistry())
    },
  }
  await act(async () => {
    await rt.ctx.loader.create({ name: 'cordis:include', config: { path: pathToFileURL(configPath).href } })
    await rt.ctx.loader.await()
  })
  for (const entry of rt.ctx.loader.entries()) {
    await entry.fiber?.await()
    expect(entry.fiber?.state, entry.options.name).toBe(FiberState.ACTIVE)
  }
  await act(async () => { rt.ctx.locale.setLocale('en') })
  const declare = () => rt.declare({
    [SLOT]: { kind: 'keyed', scope: 'session', inject: { hooks: { tabInfo: documentTabInfoFactory } } },
  })
  await declare()
  await rt.sessions.add({ id: 'bio-explorer-composition' })
  const session = rt.sessions.retainFor(rt.ctx, SessionId('bio-explorer-composition'))
  const owner = (text: string, fileName = 'compounds.csv') => ({
    resourceAddress: `file:///workspace/${fileName}`,
    content: { kind: 'bytes' as const, data: new TextEncoder().encode(text) },
    wrap: false, addResource: () => {}, setResources: () => {}, scrollportRef: () => {},
  })
  const feature = [...rt.ctx.loader.entries()].find(entry => entry.options.id === 'bio-explorer')
  if (feature?.fiber === undefined) throw new Error('Bio Explorer failed to activate through cordis.yml')
  return { rt, session, owner, declare, feature, previews: rt.ctx.documentPreviews, locale: rt.ctx.locale }
}

describe('Bio Explorer Loader composition', () => {
  it('selects recognized CSV ahead of the original Excel renderer and displays the registered molecule body', async () => {
    const h = await boot()
    const text = 'ID,SMILES,weight\nATV-01,,12.00'
    const hookContext = () => { throw new Error('The Bio Explorer bodies do not read sidebar tab information') }
    expect(h.previews.candidates('compounds.csv', new TextEncoder().encode(text)).map(item => item.id)).toEqual([MOLECULE, EXCEL])
    expect(h.previews.candidates('ordinary.csv', new TextEncoder().encode('name,value\na,CCO')).map(item => item.id)).toEqual([EXCEL])
    expect(h.previews.candidates('suffix.csv', new TextEncoder().encode('ID,product-SMILES\na,CCO')).map(item => item.id)).toEqual([MOLECULE, EXCEL])
    expect(h.previews.candidates('structure.pdb').map(item => item.id)).toEqual([PROTEIN])
    expect(h.previews.candidates('structure.pdb')[0]?.editText).toBe(true)
    expect(h.previews.candidates('structure.ent')[0]?.editText).toBe(true)
    for (const extension of ['cif', 'mmcif']) {
      expect(h.previews.candidates(`structure.${extension}`)[0]).toMatchObject({ id: `${PROTEIN}/coordinates`, loading: 'bytes-complete' })
      expect(h.previews.candidates(`structure.${extension}`)[0]?.editText).not.toBe(true)
    }
    const xml = new TextEncoder().encode('<PDBx:datablock xmlns:PDBx="http://pdbml.pdb.org/schema/pdbx-v50.xsd"/>')
    expect(h.previews.candidates('structure.xml', xml).map(item => item.id)).toContain(`${PROTEIN}/xml`)
    expect(h.previews.candidates('other.xml', new TextEncoder().encode('<settings/>')).map(item => item.id)).not.toContain(`${PROTEIN}/xml`)
    expect(h.previews.candidates('structure.pdb.gz')).toEqual([])
    expect(h.previews.candidates('structure.bcif')).toEqual([])
    expect(h.previews.candidates('notes.md').map(item => item.id)).toEqual([MARKDOWN])
    expect(h.previews.candidates('notes.markdown')[0]).toMatchObject({ loading: 'bytes-complete', editText: true, priority: 'extension' })
    const body = h.rt.renderSlot(SLOT, h.owner(text), { entryKey: MOLECULE, session: h.session, hookContext })
    expect(await body.view.findByText('12.00')).toBeDefined()
    expect(body.view.getByText('Empty structure')).toBeDefined()
    fireEvent.click(body.view.getByRole('button', { name: 'Grid' }))
    expect(body.view.getByRole('heading', { name: 'ATV-01' })).toBeDefined()
    body.update(h.owner('invalid PDB', 'invalid.pdb'), { entryKey: PROTEIN, session: h.session, hookContext })
    expect(await body.view.findByRole('status')).toHaveProperty('textContent', 'No valid atoms found.')
    expect(body.view.queryByRole('textbox', { name: 'PDB source' })).toBeNull()
  })

  it('routes recognized interaction CSV through Loader, fetches only public coordinates, and retains original records', async () => {
    const h = await boot()
    const text = await readFile(join(import.meta.dirname, '../../examples/public/samples/urat1_ligand_interactions.csv'), 'utf8')
    const pdb = await readFile(join(import.meta.dirname, '../../examples/public/samples/9IRX.pdb'), 'utf8')
    const fetcher = vi.fn().mockResolvedValue({ ok: true, text: async () => pdb })
    vi.stubGlobal('fetch', fetcher)
    expect(h.previews.candidates('urat1_ligand_interactions.csv', new TextEncoder().encode(text)).map(item => item.id)).toEqual([MOLECULE, EXCEL])
    expect(h.previews.candidates('unrelated.csv', new TextEncoder().encode('structure,name\n9IRX,unrelated')).map(item => item.id)).toEqual([EXCEL])
    const hookContext = () => { throw new Error('Interaction preview does not read tab info') }
    const body = h.rt.renderSlot(SLOT, h.owner(text, 'urat1_ligand_interactions.csv'), { entryKey: MOLECULE, session: h.session, hookContext })
    expect(await body.view.findByText('CAT...CA')).toBeDefined()
    expect(await body.view.findByRole('button', { name: 'Focus ligand' })).toBeDefined()
    expect(body.view.getByRole('combobox', { name: 'Ligand' }).textContent).toContain('R75')
    expect(body.view.getByRole('button', { name: 'Save PNG' })).toBeDefined()
    expect(fetcher).toHaveBeenCalledWith('https://files.rcsb.org/download/9IRX.pdb', expect.objectContaining({ credentials: 'omit' }))
  })

  it('removes preview candidates, keyed bodies and dictionaries on fiber unload and reloads once', async () => {
    const h = await boot()
    const previewKeys = [MOLECULE, PROTEIN, `${PROTEIN}/coordinates`, `${PROTEIN}/xml`, MARKDOWN, EXCEL]
    const xml = new TextEncoder().encode('<PDBx:datablock xmlns:PDBx="http://pdbml.pdb.org/schema/pdbx-v50.xsd"/>')
    const definition = h.previews.getSnapshot().find(item => item.id === MOLECULE)
    expect(definition?.title()).toBe('Molecules')
    await act(async () => { h.locale.setLocale('zh') })
    expect(definition?.title()).toBe('分子')
    expect(h.rt.slots.entries(SLOT).map(entry => entry.options.key)).toEqual(previewKeys)
    const builtin = h.previews.register({ id: 'builtin-markdown', extensions: ['md', 'markdown'], priority: 'builtin', title: () => 'Markdown', loading: 'text-pages' })
    expect(h.previews.candidates('notes.md').map(item => item.id)).toEqual([MARKDOWN, 'builtin-markdown'])
    await act(async () => { await tearDownEntryFiber(h.feature) })
    expect(h.previews.candidates('compounds.csv', new TextEncoder().encode('SMILES\nCC')).map(item => item.id)).toEqual([EXCEL])
    expect(h.previews.candidates('structure.pdb')).toEqual([])
    for (const extension of ['ent', 'cif', 'mmcif']) expect(h.previews.candidates(`structure.${extension}`)).toEqual([])
    expect(h.previews.candidates('structure.xml', xml)).toEqual([])
    expect(h.previews.candidates('notes.md').map(item => item.id)).toEqual(['builtin-markdown'])
    builtin()
    expect(h.rt.slots.entries(SLOT).map(entry => entry.options.key)).toEqual([EXCEL])
    expect(h.locale.bind(NS)('moleculeTitle')).toBe('moleculeTitle')
    expect(h.locale.bind(NS)('proteinTitle')).toBe('proteinTitle')
    expect(h.locale.bind(NS)('markdownTitle')).toBe('markdownTitle')
    await act(async () => { await h.feature.refresh(); await h.rt.ctx.loader.await() })
    expect(h.feature.fiber?.state).toBe(FiberState.ACTIVE)
    expect(h.previews.getSnapshot().map(item => item.id).sort()).toEqual([...previewKeys].sort())
    expect(h.rt.slots.entries(SLOT).map(entry => entry.options.key).sort()).toEqual([...previewKeys].sort())
    expect(h.previews.candidates('structure.ent').map(item => item.id)).toEqual([PROTEIN])
    for (const extension of ['cif', 'mmcif']) expect(h.previews.candidates(`structure.${extension}`).map(item => item.id)).toEqual([`${PROTEIN}/coordinates`])
    expect(h.previews.candidates('structure.xml', xml).map(item => item.id)).toEqual([`${PROTEIN}/xml`])
    expect(h.locale.bind(NS)('moleculeTitle')).toBe('分子')
    await act(async () => { h.rt.root.release() })
    expect(h.rt.slots.entries(SLOT)).toEqual([])
    await h.declare()
    expect(h.rt.slots.entries(SLOT).map(entry => entry.options.key).sort()).toEqual([...previewKeys].sort())
  })
})

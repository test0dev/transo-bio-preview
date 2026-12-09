import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/client'
import type { DocumentPreviewProps } from '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/client'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots'
import { lazy, Suspense, useCallback } from 'react'
import { hasSmilesColumn, parseCsv } from '../csv/parse.ts'
import { interactionStructures } from '../csv/interactions.ts'
import { proteinFormat, isPdbml } from '../protein/formats.ts'
import { en, zh, type BioExplorerLabels } from '../locale.ts'
import { markdownImageSource } from './markdown-images.ts'

const molecule = '@transo/transo-bio-preview/molecule'
const protein = '@transo/transo-bio-preview/protein'
const markdown = '@transo/transo-bio-preview/markdown'
const coordinates = `${protein}/coordinates`
const pdbml = `${protein}/xml`
const namespace = 'transoBioExplorer'
const dictionaries = { en, zh }
type Key = keyof typeof dictionaries.en

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap { transoBioExplorer: Key }
}

const MoleculeTable = lazy(async () => ({ default: (await import('../molecule/MoleculeTable.tsx')).MoleculeTable }))
const ProteinViewer = lazy(async () => ({ default: (await import('../protein/ProteinViewer.tsx')).ProteinViewer }))
const ProteinEditor = lazy(async () => ({ default: (await import('../protein/ProteinViewer.tsx')).ProteinEditor }))
const MarkdownEditor = lazy(async () => ({ default: (await import('../markdown/MarkdownEditor.tsx')).MarkdownEditor }))

type Props = DocumentPreviewProps & PropsLocale<'transoBioExplorer'>
function Body({ content, resourceAddress, t, kind, resolveImage }: Props & {
  kind: 'csv' | 'pdb' | 'markdown'
  resolveImage?: ((source: string) => string | undefined) | undefined
}) {
  if (content.kind !== 'bytes') return null
  const labels = Object.fromEntries((Object.keys(en) as Array<keyof BioExplorerLabels>).map(key => [key, t(key)])) as BioExplorerLabels
  const text = new TextDecoder('utf-8', { ignoreBOM: kind === 'markdown' || (kind === 'pdb' && content.editor !== undefined) }).decode(content.data)
  const fileName = decodeURIComponent(resourceAddress.split('/').at(-1) ?? resourceAddress)
  return <Suspense fallback={<p>{labels.loading}</p>}>
    {kind === 'csv' ? <MoleculeTable text={text} fileName={fileName} labels={labels} /> : kind === 'markdown'
      ? <MarkdownEditor key={resourceAddress} text={text} fileName={fileName} labels={labels} resolveImage={resolveImage} {...content.editor} />
      : content.editor === undefined || proteinFormat(fileName) !== 'pdb'
      ? <ProteinViewer text={text} fileName={fileName} labels={labels} />
      : <ProteinEditor key={resourceAddress} text={text} fileName={fileName} labels={labels} {...content.editor} />}
  </Suspense>
}
function MoleculeBody(props: Props) { return <Body {...props} kind="csv" /> }
function ProteinBody(props: Props) { return <Body {...props} kind="pdb" /> }
function MarkdownBody(props: Props) {
  const absolutePath = props.useResource<'file'>(props.resourceAddress).value?.absolutePath
  const resolveImage = useCallback((source: string) => markdownImageSource(document.baseURI, absolutePath, source), [absolutePath])
  return <Body {...props} kind="markdown" resolveImage={resolveImage} />
}

/** Required client registries. */
export const inject = ['slots', 'locale', 'documentPreviews']
/** Register viewers for authorized complete-byte document previews. */
export function apply(ctx: Context): void {
  ctx.effect(() => ctx.locale.register(namespace, { ...dictionaries, ja: dictionaries.en, es: dictionaries.en, fr: dictionaries.en, de: dictionaries.en, ru: dictionaries.en, pt: dictionaries.en }))
  const t = ctx.locale.bind(namespace)
  ctx.effect(() => ctx.documentPreviews.register({ id: molecule, extensions: ['csv'], title: () => t('moleculeTitle'), loading: 'bytes-complete', matchesContent: data => {
    const text = new TextDecoder().decode(data)
    return hasSmilesColumn(text) || interactionStructures(parseCsv(text)).length > 0
  } }))
  ctx.effect(() => ctx.documentPreviews.register({ id: protein, extensions: ['pdb', 'ent'], title: () => t('proteinTitle'), loading: 'bytes-complete', editText: true }))
  ctx.effect(() => ctx.documentPreviews.register({ id: coordinates, extensions: ['cif', 'mmcif'], title: () => t('proteinTitle'), loading: 'bytes-complete' }))
  ctx.effect(() => ctx.documentPreviews.register({ id: pdbml, extensions: ['xml'], title: () => t('proteinTitle'), loading: 'bytes-complete', matchesContent: data => isPdbml(new TextDecoder().decode(data)) }))
  ctx.effect(() => ctx.documentPreviews.register({ id: markdown, extensions: ['md', 'markdown'], priority: 'extension', title: () => t('markdownTitle'), loading: 'bytes-complete', editText: true }))
  ctx.effect(() => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({ name: 'sidebar.right.tab.document', key: molecule, locale: namespace }, MoleculeBody)))
  for (const key of [protein, coordinates, pdbml]) {
    ctx.effect(() => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({ name: 'sidebar.right.tab.document', key, locale: namespace }, ProteinBody)))
  }
  ctx.effect(() => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({ name: 'sidebar.right.tab.document', key: markdown, locale: namespace }, MarkdownBody)))
}

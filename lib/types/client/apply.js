import { jsx as _jsx } from "react/jsx-runtime";
import { lazy, Suspense } from 'react';
import { hasSmilesColumn, parseCsv } from "../csv/parse.js";
import { interactionStructures } from "../csv/interactions.js";
import { proteinFormat, isPdbml } from "../protein/formats.js";
import { en, zh } from "../locale.js";
const molecule = '@transo/transo-bio-preview/molecule';
const protein = '@transo/transo-bio-preview/protein';
const markdown = '@transo/transo-bio-preview/markdown';
const coordinates = `${protein}/coordinates`;
const pdbml = `${protein}/xml`;
const namespace = 'transoBioExplorer';
const dictionaries = { en, zh };
const MoleculeTable = lazy(async () => ({ default: (await import("../molecule/MoleculeTable.js")).MoleculeTable }));
const ProteinViewer = lazy(async () => ({ default: (await import("../protein/ProteinViewer.js")).ProteinViewer }));
const ProteinEditor = lazy(async () => ({ default: (await import("../protein/ProteinViewer.js")).ProteinEditor }));
const MarkdownEditor = lazy(async () => ({ default: (await import("../markdown/MarkdownEditor.js")).MarkdownEditor }));
function Body({ content, resourceAddress, t, kind }) {
    if (content.kind !== 'bytes')
        return null;
    const labels = Object.fromEntries(Object.keys(en).map(key => [key, t(key)]));
    const text = new TextDecoder('utf-8', { ignoreBOM: kind === 'markdown' || (kind === 'pdb' && content.editor !== undefined) }).decode(content.data);
    const fileName = decodeURIComponent(resourceAddress.split('/').at(-1) ?? resourceAddress);
    return _jsx(Suspense, { fallback: _jsx("p", { children: labels.loading }), children: kind === 'csv' ? _jsx(MoleculeTable, { text: text, fileName: fileName, labels: labels }) : kind === 'markdown'
            ? _jsx(MarkdownEditor, { text: text, fileName: fileName, labels: labels, ...content.editor }, resourceAddress)
            : content.editor === undefined || proteinFormat(fileName) !== 'pdb'
                ? _jsx(ProteinViewer, { text: text, fileName: fileName, labels: labels })
                : _jsx(ProteinEditor, { text: text, fileName: fileName, labels: labels, ...content.editor }, resourceAddress) });
}
function MoleculeBody(props) { return _jsx(Body, { ...props, kind: "csv" }); }
function ProteinBody(props) { return _jsx(Body, { ...props, kind: "pdb" }); }
function MarkdownBody(props) { return _jsx(Body, { ...props, kind: "markdown" }); }
/** Required client registries. */
export const inject = ['slots', 'locale', 'documentPreviews'];
/** Register viewers for authorized complete-byte document previews. */
export function apply(ctx) {
    ctx.effect(() => ctx.locale.register(namespace, { ...dictionaries, ja: dictionaries.en, es: dictionaries.en, fr: dictionaries.en, de: dictionaries.en, ru: dictionaries.en, pt: dictionaries.en }));
    const t = ctx.locale.bind(namespace);
    ctx.effect(() => ctx.documentPreviews.register({ id: molecule, extensions: ['csv'], title: () => t('moleculeTitle'), loading: 'bytes-complete', matchesContent: data => {
            const text = new TextDecoder().decode(data);
            return hasSmilesColumn(text) || interactionStructures(parseCsv(text)).length > 0;
        } }));
    ctx.effect(() => ctx.documentPreviews.register({ id: protein, extensions: ['pdb', 'ent'], title: () => t('proteinTitle'), loading: 'bytes-complete', editText: true }));
    ctx.effect(() => ctx.documentPreviews.register({ id: coordinates, extensions: ['cif', 'mmcif'], title: () => t('proteinTitle'), loading: 'bytes-complete' }));
    ctx.effect(() => ctx.documentPreviews.register({ id: pdbml, extensions: ['xml'], title: () => t('proteinTitle'), loading: 'bytes-complete', matchesContent: data => isPdbml(new TextDecoder().decode(data)) }));
    ctx.effect(() => ctx.documentPreviews.register({ id: markdown, extensions: ['md', 'markdown'], priority: 'extension', title: () => t('markdownTitle'), loading: 'bytes-complete', editText: true }));
    ctx.effect(() => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({ name: 'sidebar.right.tab.document', key: molecule, locale: namespace }, MoleculeBody)));
    for (const key of [protein, coordinates, pdbml]) {
        ctx.effect(() => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({ name: 'sidebar.right.tab.document', key, locale: namespace }, ProteinBody)));
    }
    ctx.effect(() => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({ name: 'sidebar.right.tab.document', key: markdown, locale: namespace }, MarkdownBody)));
}
//# sourceMappingURL=apply.js.map
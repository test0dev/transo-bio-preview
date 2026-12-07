import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from 'react';
import { parseCsv } from "../csv/parse.js";
import { interactionStructures } from "../csv/interactions.js";
import { InteractionViewer } from "../csv/InteractionViewer.js";
import { MoleculeRenderer } from "./draw.js";
import styles from '../Viewer.module.css';
const PAGE_SIZE = 50;
function Molecule({ smiles, labels, renderer }) {
    const [svg, setSvg] = useState();
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        let active = true;
        setSvg(undefined);
        setFailed(false);
        if (smiles.trim() === '')
            return () => { active = false; };
        void renderer.draw(smiles).then(value => { if (active)
            setSvg(value); }, () => { if (active)
            setFailed(true); });
        return () => { active = false; };
    }, [smiles, renderer]);
    if (smiles.trim() === '')
        return _jsx("span", { children: labels.emptySmiles });
    if (failed)
        return _jsx("span", { children: labels.runtimeError });
    if (svg === undefined)
        return _jsx("span", { children: labels.loading });
    if (svg === null)
        return _jsx("span", { children: labels.invalidSmiles });
    return _jsx("img", { className: styles.molecule, alt: smiles, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` });
}
/**
 * Display CSV molecules and their original fields.
 * @param props - Complete CSV contents, original filename and labels; optional loadStructure replaces public RCSB downloads for interaction CSVs.
 * @returns An interaction model and original records, a 50-row molecule table/grid, or a parsing notice.
 */
export function MoleculeTable({ text, fileName, labels, loadStructure }) {
    const parsed = useMemo(() => parseCsv(text), [text]);
    const interactions = useMemo(() => interactionStructures(parsed), [parsed]);
    const renderer = useMemo(() => new MoleculeRenderer(), []);
    const [grid, setGrid] = useState(false);
    const [header, setHeader] = useState(true);
    const [columns, setColumns] = useState();
    const [column, setColumn] = useState();
    const [page, setPage] = useState(0);
    const [attributes, setAttributes] = useState([]);
    const structurePicker = useRef(null);
    useEffect(() => {
        const closeOutside = (event) => {
            const picker = structurePicker.current;
            if (picker !== null && event.target instanceof Node && !picker.contains(event.target))
                picker.open = false;
        };
        const closeEscape = (event) => {
            if (event.key === 'Escape' && structurePicker.current?.open) {
                structurePicker.current.open = false;
                structurePicker.current.querySelector('summary')?.focus();
            }
        };
        document.addEventListener('pointerdown', closeOutside);
        document.addEventListener('keydown', closeEscape);
        return () => {
            document.removeEventListener('pointerdown', closeOutside);
            document.removeEventListener('keydown', closeEscape);
        };
    }, []);
    useEffect(() => { setColumns(undefined); setColumn(undefined); setGrid(false); setPage(0); setAttributes([]); setHeader(true); }, [text, fileName]);
    if (parsed.kind !== 'ok')
        return _jsx("p", { role: "status", children: labels[parsed.kind === 'too-large' ? 'tooLarge' : parsed.kind] });
    if (interactions.length > 0)
        return _jsx(InteractionViewer, { headers: parsed.headers, rows: parsed.rows, groups: interactions, fileName: fileName, labels: labels, loadStructure: loadStructure }, fileName + text);
    const selectedColumns = columns ?? parsed.smilesColumns;
    const selected = column ?? selectedColumns[0] ?? 0;
    const showGrid = grid && selectedColumns.length > 0;
    const names = header ? parsed.headers : parsed.headers.map((_, index) => String(index + 1));
    const rows = header ? parsed.rows : [parsed.headers, ...parsed.rows];
    const displayed = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    const identityColumn = parsed.headers.findIndex(name => /^(?:id|name|compound[ _-]?id|molecule[ _-]?id)$/iu.test(name.trim()));
    return _jsxs("section", { className: styles.viewer, children: [_jsxs("p", { children: [fileName, " \u00B7 ", rows.length] }), _jsxs("div", { className: styles.controls, children: [selectedColumns.length > 0 && _jsxs(_Fragment, { children: [_jsx("button", { type: "button", "aria-pressed": !grid, onClick: () => setGrid(false), children: labels.table }), _jsx("button", { type: "button", "aria-pressed": grid, onClick: () => setGrid(true), children: labels.grid })] }), showGrid && _jsxs("label", { children: [labels.structureColumn, _jsx("select", { value: selected, onChange: event => setColumn(Number(event.target.value)), children: names.map((name, i) => _jsx("option", { value: i, children: name }, i)) })] }), _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: header, onChange: event => { setHeader(event.target.checked); setPage(0); } }), labels.header] })] }), !showGrid && _jsxs("details", { ref: structurePicker, className: styles.structurePicker, children: [_jsxs("summary", { children: [labels.structures, ": ", selectedColumns.length === 0 ? labels.none : selectedColumns.length === 1 ? names[selectedColumns[0] ?? 0] : `${selectedColumns.length} ${labels.columns}`] }), _jsxs("fieldset", { children: [_jsx("legend", { children: labels.structures }), names.map((name, i) => _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: selectedColumns.includes(i), onChange: event => {
                                            setColumns(names.flatMap((_, j) => (j === i ? event.target.checked : selectedColumns.includes(j)) ? [j] : []));
                                            setColumn(undefined);
                                            setGrid(false);
                                        } }), name] }, i))] })] }), showGrid && _jsxs("fieldset", { children: [_jsx("legend", { children: labels.attributes }), names.map((name, i) => _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: attributes.includes(i), onChange: event => setAttributes(event.target.checked ? [...attributes, i] : attributes.filter(value => value !== i)) }), name] }, i))] }), showGrid ? _jsx("div", { className: styles.grid, children: displayed.map((row, i) => _jsxs("article", { className: styles.card, children: [_jsx("h3", { children: identityColumn >= 0 && row[identityColumn]?.trim() ? row[identityColumn] : `${labels.molecule} ${page * PAGE_SIZE + i + 1}` }), _jsx("div", { title: row[selected], "aria-label": row[selected], children: _jsx(Molecule, { smiles: row[selected] ?? '', labels: labels, renderer: renderer }, row[selected]) }), attributes.map(j => _jsxs("p", { children: [names[j], ": ", row[j]] }, j))] }, page * PAGE_SIZE + i)) })
                : _jsx("div", { className: styles.tableScroll, children: _jsxs("table", { children: [_jsx("thead", { children: _jsx("tr", { children: names.map((name, i) => _jsx("th", { children: name }, i)) }) }), _jsx("tbody", { children: displayed.map((row, i) => _jsx("tr", { children: row.map((value, j) => {
                                        const structure = selectedColumns.includes(j);
                                        const long = structure || value.length > 80 || /^(?:rationale|description|notes?|comments?)$/iu.test(parsed.headers[j]?.trim() ?? '');
                                        return _jsx("td", { title: structure ? value : undefined, "aria-label": structure ? value : undefined, className: long ? styles.longCell : undefined, children: structure ? _jsx(Molecule, { smiles: value, labels: labels, renderer: renderer }, value) : value }, j);
                                    }) }, page * PAGE_SIZE + i)) })] }) }), _jsxs("div", { className: styles.controls, children: [_jsx("button", { type: "button", disabled: page === 0, onClick: () => setPage(page - 1), children: labels.previous }), _jsxs("span", { children: [labels.page, " ", page + 1] }), _jsx("button", { type: "button", disabled: (page + 1) * PAGE_SIZE >= rows.length, onClick: () => setPage(page + 1), children: labels.next })] })] });
}
//# sourceMappingURL=MoleculeTable.js.map
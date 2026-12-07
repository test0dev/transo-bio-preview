import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { lazy, Suspense, useEffect, useState } from 'react';
import { pdbInfo } from "../protein/info.js";
import { loadPublicStructure } from "./interactions.js";
import styles from '../Viewer.module.css';
const ProteinViewer = lazy(async () => ({ default: (await import("../protein/ProteinViewer.js")).ProteinViewer }));
function Structure({ group, labels, loadStructure }) {
    const [state, setState] = useState({ kind: 'loading' });
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        setState({ kind: 'loading' });
        void Promise.resolve().then(() => loadStructure(group.accession, controller.signal)).then(text => {
            if (controller.signal.aborted)
                return;
            setState(pdbInfo(text).atoms > 0 ? { kind: 'ready', text } : { kind: 'error' });
        }, () => { if (!controller.signal.aborted)
            setState({ kind: 'error' }); });
        return () => controller.abort();
    }, [group.accession, loadStructure, attempt]);
    switch (state.kind) {
        case 'loading': return _jsx("div", { className: styles.structureStatus, role: "status", children: labels.loading });
        case 'error': return _jsxs("div", { className: styles.structureStatus, children: [_jsx("p", { role: "alert", children: labels.structureError }), _jsx("button", { type: "button", onClick: () => setAttempt(value => value + 1), children: labels.retry })] });
        case 'ready': return _jsx(Suspense, { fallback: _jsx("div", { className: styles.structureStatus, role: "status", children: labels.loading }), children: _jsx(ProteinViewer, { text: state.text, fileName: `${group.accession}.pdb`, labels: labels, pocketResidues: group.residues }) });
        default: return assertNever(state);
    }
}
function assertNever(value) { throw new Error(`Unexpected structure loading state: ${String(value)}`); }
/**
 * Display explicit interaction CSV groups with public structures and unchanged original records.
 * @param props - Validated original cells, recognized groups and labels; an optional loader replaces RCSB downloads for offline consumers.
 * @returns Structure switching, an independently cancellable viewer and a 50-row original-data table that survives loading failures.
 */
export function InteractionViewer({ headers, rows, groups, fileName, labels, loadStructure = loadPublicStructure }) {
    const [selected, setSelected] = useState(0);
    const [all, setAll] = useState(false);
    const [page, setPage] = useState(0);
    const group = groups[selected] ?? groups[0];
    if (group === undefined)
        return null;
    const displayed = all ? rows : group.rows;
    return _jsxs("section", { className: styles.viewer, children: [_jsxs("p", { children: [fileName, " \u00B7 ", rows.length] }), _jsx("div", { className: styles.controls, role: "group", "aria-label": labels.structureChoice, children: groups.map((value, index) => _jsx("button", { type: "button", "aria-pressed": group === value, onClick: () => { setSelected(index); setPage(0); }, children: value.name }, value.name)) }), _jsxs("div", { className: styles.interactionLayout, children: [_jsx("div", { className: styles.structurePane, children: _jsx(Structure, { group: group, labels: labels, loadStructure: loadStructure }, group.name) }), _jsxs("section", { className: styles.interactionPane, "aria-label": labels.interactions, children: [_jsx("h3", { children: labels.interactions }), _jsx("p", { children: labels.originalRecords }), _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: all, onChange: event => { setAll(event.target.checked); setPage(0); } }), labels.allRecords] }), _jsx("div", { className: styles.tableScroll, children: _jsxs("table", { children: [_jsx("thead", { children: _jsx("tr", { children: headers.map((header, index) => _jsx("th", { children: header }, index)) }) }), _jsx("tbody", { children: displayed.slice(page * 50, (page + 1) * 50).map((row, index) => _jsx("tr", { children: headers.map((_, column) => _jsx("td", { className: styles.recordCell, children: row[column] }, column)) }, page * 50 + index)) })] }) }), _jsxs("div", { className: styles.controls, children: [_jsx("button", { type: "button", disabled: page === 0, onClick: () => setPage(value => value - 1), children: labels.previous }), _jsxs("span", { children: [labels.page, " ", page + 1, " \u00B7 ", displayed.length] }), _jsx("button", { type: "button", disabled: (page + 1) * 50 >= displayed.length, onClick: () => setPage(value => value + 1), children: labels.next })] })] })] })] });
}
//# sourceMappingURL=InteractionViewer.js.map
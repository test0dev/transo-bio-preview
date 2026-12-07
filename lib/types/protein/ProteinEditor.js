import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId, useMemo, useState } from 'react';
import styles from '../Viewer.module.css';
import { PreviewTabs } from "./PreviewTabs.js";
import { parsePdbAtoms, replaceAtomField, restoreSourceNewlines } from "./edit.js";
const pageSize = 50;
const numericFields = ['x', 'y', 'z', 'occupancy', 'temperature'];
const fieldName = { x: 'X', y: 'Y', z: 'Z' };
const editViews = ['atomTable', 'pdbSource'];
function AtomInput({ label, value, draft, change, commit, error }) {
    const invalid = draft?.invalid === true;
    return _jsxs(_Fragment, { children: [_jsx("input", { "aria-label": label, title: invalid ? error : undefined, "aria-invalid": invalid || undefined, inputMode: "decimal", value: draft?.value ?? value, onChange: event => { change({ value: event.target.value, invalid: false }); }, onBlur: () => {
                    if (draft === undefined)
                        return;
                    change(commit(draft.value) ? undefined : { ...draft, invalid: true });
                }, onKeyDown: event => {
                    if (event.key === 'Enter')
                        event.currentTarget.blur();
                    if (event.key === 'Escape')
                        change(undefined);
                } }), invalid && _jsx("span", { className: styles.pdbCellError, role: "alert", children: error })] });
}
/**
 * Switch between synchronized atom and source editors while retaining the current draft.
 * @param props - original PDB, current draft, and its owner callbacks.
 * @returns synchronized editors with the draft's persistence status.
 */
export function ProteinEditPanel({ text, labels, draft, edit, hold, retry, discard }) {
    const tabsId = useId();
    const [view, setView] = useState({ value: 'atomTable', loading: false });
    const [page, setPage] = useState(0);
    const [cells, setCells] = useState(() => new Map());
    useEffect(() => () => { hold?.(false); }, [hold]);
    useEffect(() => {
        if (!view.loading)
            return;
        // Let the loading indicator paint before mounting the selected editor.
        let frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => {
                setView(current => current === view ? { ...view, loading: false } : current);
            });
        });
        return () => cancelAnimationFrame(frame);
    }, [view]);
    const source = draft?.text ?? text;
    const validText = draft?.validText ?? text;
    const atoms = useMemo(() => parsePdbAtoms(validText) ?? [], [validText]);
    const pages = Math.max(1, Math.ceil(atoms.length / pageSize));
    const current = Math.min(page, pages - 1);
    const invalid = draft?.status === 'invalid';
    const message = draft?.status === undefined ? undefined : labels[draft.status === 'local' ? 'editLocal'
        : draft.status === 'invalid' ? 'editInvalid' : draft.status === 'saving' ? 'editSaving'
            : draft.status === 'saved' ? 'editSaved' : draft.status === 'conflict' ? 'editConflict' : 'editFailed'];
    const save = (next) => {
        edit(next, parsePdbAtoms(next) !== undefined);
        if (cells.size > 0) {
            setCells(new Map());
            hold?.(false);
        }
    };
    const changeCell = (key, cell) => {
        const next = new Map(cells);
        if (cell === undefined)
            next.delete(key);
        else
            next.set(key, cell);
        setCells(next);
        if ((cells.size > 0) !== (next.size > 0))
            hold?.(next.size > 0);
    };
    const fieldLabel = (field) => field === 'occupancy' || field === 'temperature' ? labels[field] : fieldName[field];
    return (_jsxs("section", { className: `${styles.viewer} ${styles.pdbEditor}`, "aria-label": labels.editPdb, children: [_jsx(PreviewTabs, { id: tabsId, label: labels.editPdb, items: editViews.map(value => ({ value, label: labels[value] })), value: view.value, onChange: value => setView(current => current.value === value ? current : { value, loading: true }) }), _jsx("div", { className: styles.pdbEditView, role: "tabpanel", id: `${tabsId}-panel`, "aria-labelledby": `${tabsId}-${view.value}`, children: view.loading ? _jsx("div", { className: styles.pdbEditLoading, role: "status", "aria-label": labels.loading }) : view.value === 'atomTable' ? _jsxs(_Fragment, { children: [_jsx("p", { children: labels.editCoordinates }), atoms.length > 0 && _jsxs(_Fragment, { children: [_jsx("div", { className: styles.pdbAtomScroll, tabIndex: 0, role: "region", "aria-label": labels.atomTable, children: _jsxs("table", { className: styles.pdbAtomTable, "aria-label": labels.atomTable, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { scope: "col", children: labels.atomSerial }), _jsx("th", { scope: "col", children: labels.atomName }), numericFields.map(field => _jsx("th", { scope: "col", children: fieldLabel(field) }, field)), _jsx("th", { scope: "col", children: labels.residue }), _jsx("th", { scope: "col", children: labels.chain }), _jsx("th", { scope: "col", children: labels.atomRecord })] }) }), _jsx("tbody", { children: atoms.slice(current * pageSize, (current + 1) * pageSize).map(row => _jsxs("tr", { children: [_jsx("th", { scope: "row", children: row.serial }), _jsx("td", { children: row.name }), numericFields.map(field => _jsx("td", { children: invalid ? row.coordinates[field] : _jsx(AtomInput, { label: `${fieldLabel(field)} · ${labels.sourceLine} ${row.line}`, value: row.coordinates[field], error: labels.editCellInvalid, draft: cells.get(`${row.line}:${field}`), change: cell => { changeCell(`${row.line}:${field}`, cell); }, commit: value => {
                                                                    const next = replaceAtomField(validText, row, field, value);
                                                                    if (next === undefined)
                                                                        return false;
                                                                    if (next !== validText)
                                                                        edit(next, true);
                                                                    return true;
                                                                } }) }, field)), _jsx("td", { children: row.residue }), _jsx("td", { children: row.chain }), _jsx("td", { children: row.kind })] }, row.line)) })] }) }), _jsxs("div", { className: `${styles.controls} ${styles.pdbEditPager}`, children: [_jsx("button", { type: "button", disabled: current === 0, onClick: () => setPage(current - 1), children: labels.previous }), _jsxs("span", { children: [labels.page, " ", current + 1, " / ", pages] }), _jsx("button", { type: "button", disabled: current + 1 >= pages, onClick: () => setPage(current + 1), children: labels.next })] })] })] }) : _jsx("textarea", { className: styles.pdbSource, "aria-label": labels.pdbSource, spellCheck: false, wrap: "off", "aria-invalid": invalid || undefined, value: source, onChange: event => save(restoreSourceNewlines(source, event.target.value)) }) }), message !== undefined && _jsx("p", { role: invalid || draft?.status === 'conflict' || draft?.status === 'failed' ? 'alert' : 'status', "data-pdb-edit-status": draft?.status, children: message }), draft?.status === 'failed' && retry !== undefined && _jsx("button", { type: "button", onClick: retry, children: labels.retry }), draft !== undefined && draft.status !== 'saved' && draft.status !== 'local' && draft.status !== 'saving' && discard !== undefined
                && _jsx("button", { type: "button", disabled: draft.writing, onClick: discard, children: labels.editDiscard })] }));
}
//# sourceMappingURL=ProteinEditor.js.map
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { prepareProtein, proteinFormat } from "./formats.js";
import { ProteinEditPanel } from "./ProteinEditor.js";
import { PreviewTabs } from "./PreviewTabs.js";
import { surfacePalette } from "./surfaceColors.js";
import { ribbonDefaults, ribbonPalette } from "./ribbon.js";
import { ligandDefaults, ligandKey } from "./ligand.js";
import styles from '../Viewer.module.css';
const representations = ['cartoon', 'stick', 'sphere'];
const noLigandStyles = [];
const icons = {
    model: 'm12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5m-9 5L3 7m9 5v10',
    download: 'M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
    spin: 'M3 12a9 5 0 1 0 3-3.7M2 5l1 5 5-1M12 3v18',
    focus: 'M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m13-5v4a1 1 0 0 1-1 1h-4M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
    reset: 'M3 4v6h6M3.5 10a8.5 8.5 0 1 1 .8 6',
    settings: 'M3 6h9m4 0h5M3 12h4m4 0h10M3 18h9m4 0h5M12 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M12 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    ligand: 'm12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 4 4.5 2.5M7.5 10v5m9-.5L12 17',
    layers: 'm2 7 10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
    panel: 'M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5Zm11-1v16',
    expand: 'm6 9 6 6 6-6',
};
function Icon({ name }) {
    return _jsx("svg", { "aria-hidden": "true", width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("path", { d: icons[name] }) });
}
function RangeField({ label, value, min, max, step, unit, disabled, onChange }) {
    const id = useId();
    const display = unit === '%' ? `${value}%` : `${value.toFixed(2)} Å`;
    return _jsxs("label", { className: styles.rangeControl, htmlFor: id, children: [label, _jsx("input", { id: id, "aria-label": label, type: "range", min: min, max: max, step: step, value: value, disabled: disabled, style: { backgroundSize: `${(value - min) * 100 / (max - min)}% 4px, 100% 4px` }, "aria-valuetext": display, onChange: event => onChange(Number(event.target.value)) }), _jsx("output", { htmlFor: id, children: display })] });
}
function ProteinFrame({ text, format, insertionCodes, options, labels, reset, focus, capture, fileName, onSelectLigand }) {
    const frame = useRef(null);
    const token = useMemo(() => crypto.randomUUID(), []);
    const [document, setDocument] = useState();
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [exportFailed, setExportFailed] = useState(false);
    const currentOptions = useRef(options);
    currentOptions.current = options;
    const currentSelectLigand = useRef(onSelectLigand);
    currentSelectLigand.current = onSelectLigand;
    const currentText = useRef(text);
    const sentText = useRef(undefined);
    currentText.current = text;
    const currentFormat = useRef({ format, insertionCodes });
    currentFormat.current = { format, insertionCodes };
    useEffect(() => {
        let active = true;
        void import("./frame.js").then(({ proteinFrameDocument }) => { if (active)
            setDocument(proteinFrameDocument(token)); }, error => {
            if (active) {
                console.error('Protein viewer resource failed:', error);
                setFailed(true);
            }
        });
        const listener = (event) => {
            if (event.source !== frame.current?.contentWindow || typeof event.data !== 'object' || event.data === null || event.data.token !== token)
                return;
            if (event.data.type === 'ready') {
                sentText.current = currentText.current;
                frame.current?.contentWindow?.postMessage({ token, type: 'load', text: sentText.current, ...currentFormat.current, options: currentOptions.current }, '*');
            }
            else if (event.data.type === 'loaded') {
                setReady(true);
            }
            else if (event.data.type === 'ligand-pick') {
                const value = event.data.residue;
                if (value && typeof value.chain === 'string' && Number.isInteger(value.resi) && typeof value.resn === 'string' && typeof value.icode === 'string')
                    currentSelectLigand.current(value);
            }
            else if (event.data.type === 'error') {
                console.error('Protein viewer failed:', event.data.message);
                setFailed(true);
            }
            else if (event.data.type === 'png' && typeof event.data.uri === 'string' && /^data:image\/png;base64,/u.test(event.data.uri)) {
                const link = window.document.createElement('a');
                link.href = event.data.uri;
                link.download = `${fileName.replace(/\.(?:pdb|ent|cif|mmcif|xml)$/iu, '')}.png`;
                window.document.body.append(link);
                try {
                    link.click();
                    setExportFailed(false);
                }
                catch (error) {
                    console.error('Protein image download failed:', error);
                    setExportFailed(true);
                }
                finally {
                    link.remove();
                }
            }
            else if (event.data.type === 'capture-error')
                setExportFailed(true);
        };
        window.addEventListener('message', listener);
        return () => { active = false; window.removeEventListener('message', listener); };
    }, [token, fileName]);
    useEffect(() => {
        if (!ready || sentText.current === text)
            return;
        sentText.current = text;
        frame.current?.contentWindow?.postMessage({ token, type: 'load', text, ...currentFormat.current, options: currentOptions.current }, '*');
    }, [ready, text, token]);
    useEffect(() => {
        if (ready)
            frame.current?.contentWindow?.postMessage({ token, type: 'options', options }, '*');
    }, [options, ready, token]);
    useEffect(() => {
        if (ready && reset > 0)
            frame.current?.contentWindow?.postMessage({ token, type: 'reset' }, '*');
    }, [ready, reset, token]);
    useEffect(() => {
        if (ready && focus > 0)
            frame.current?.contentWindow?.postMessage({ token, type: 'focus' }, '*');
    }, [ready, focus, token]);
    useEffect(() => {
        if (ready && capture.sequence > 0)
            frame.current?.contentWindow?.postMessage({ token, type: 'png', transparent: capture.transparent }, '*');
    }, [ready, capture, token]);
    useEffect(() => {
        const node = frame.current;
        if (node === null || !ready)
            return;
        const observer = new ResizeObserver(() => { node.contentWindow?.postMessage({ token, type: 'resize' }, '*'); });
        observer.observe(node);
        return () => { observer.disconnect(); };
    }, [ready, token]);
    if (failed)
        return _jsx("p", { role: "alert", children: labels.graphicsError });
    return _jsxs(_Fragment, { children: [_jsx("iframe", { ref: frame, title: labels.protein, sandbox: "allow-scripts", srcDoc: document, className: styles.proteinFrame }), exportFailed && _jsx("p", { role: "alert", children: labels.exportError })] });
}
/**
 * Display PDB/ENT, coordinate CIF/mmCIF or PDBML XML using an isolated local graphics runtime.
 * @param props - Complete structure text, filename and labels. CIF/PDBML use the first model and blank/A alternative locations. `pocketResidues` selects exact CSV residues when supplied. Otherwise the pocket highlights neighbors within 5 Å. Residue labels start visible for CSV selections only. `bgColor` accepts a 3Dmol color string and defaults to `#f8f8f8`. The background selector overrides it until Default is selected; canvas and PNG updates preserve the view. `live` updates the structure inside the current frame while editing one file.
 * @returns Structure metadata, ligand choices and representation tabs sharing one canvas, or a localized invalid-file notice. The largest non-water HETATM residue is initially selected. The ligand choice remains editable.
 */
export function ProteinViewer(props) {
    return _jsx(ProteinModel, { ...props }, props.live ? props.fileName : props.fileName + props.text);
}
/**
 * Display the last valid structure above tabs for its atom table and PDB source.
 * @param props - original PDB, current draft and the owner's edit callbacks.
 * @returns one model and the editors that update it.
 */
export function ProteinEditor(props) {
    if (proteinFormat(props.fileName) !== 'pdb')
        return _jsx(ProteinViewer, { text: props.text, fileName: props.fileName, labels: props.labels });
    const text = (props.draft?.validText ?? props.text).replace(/^\uFEFF/u, '');
    return _jsxs(_Fragment, { children: [_jsx(ProteinViewer, { text: text, fileName: props.fileName, labels: props.labels, live: true }), _jsx(ProteinEditPanel, { ...props })] });
}
function ProteinModel({ text, fileName, labels, pocketResidues, bgColor }) {
    const tabsId = useId();
    const source = useMemo(() => {
        try {
            return prepareProtein(text, fileName);
        }
        catch {
            return undefined;
        }
    }, [text, fileName]);
    const info = source?.info ?? { atoms: 0, protein: false };
    const details = source?.details ?? { title: '', chains: [], ligands: [] };
    const [selected, setSelected] = useState();
    const [showCartoon, setShowCartoon] = useState(true);
    const [cartoonThickness, setCartoonThickness] = useState(ribbonDefaults.thickness);
    const [cartoonWidth, setCartoonWidth] = useState(ribbonDefaults.widthScale * 100);
    const [cartoonShape, setCartoonShape] = useState(ribbonDefaults.shape);
    const [cartoonColor, setCartoonColor] = useState(ribbonDefaults.color);
    const [cartoonCustomColor, setCartoonCustomColor] = useState(ribbonPalette.single);
    const [selectedLigand, setSelectedLigand] = useState();
    const [ligandAppearances, setLigandAppearances] = useState({});
    const [settingsOpen, setSettingsOpen] = useState(true);
    const [pocket, setPocket] = useState(true);
    const [residueLabels, setResidueLabels] = useState(pocketResidues !== undefined);
    const [surface, setSurface] = useState(false);
    const [surfaceTransparency, setSurfaceTransparency] = useState(30);
    const [surfaceColor, setSurfaceColor] = useState('white');
    const [backgroundColor, setBackgroundColor] = useState('default');
    const [customBackgroundColor, setCustomBackgroundColor] = useState('#d9dde3');
    const [spin, setSpin] = useState(false);
    const [reset, setReset] = useState(0);
    const [focus, setFocus] = useState(0);
    const [transparentPng, setTransparentPng] = useState(false);
    const [capture, setCapture] = useState({ sequence: 0, transparent: false });
    const style = selected ?? (info.protein ? 'cartoon' : 'stick');
    const ligand = details.ligands.find(value => ligandKey(value) === selectedLigand) ?? details.ligands[0];
    const selectedLigandKey = ligand === undefined ? undefined : ligandKey(ligand);
    const ligandAppearance = selectedLigandKey === undefined ? ligandDefaults : ligandAppearances[selectedLigandKey] ?? ligandDefaults;
    const ligandStyles = useMemo(() => details.ligands.length === 0 ? noLigandStyles : details.ligands.flatMap(value => {
        const key = ligandKey(value);
        const appearance = ligandAppearances[key] ?? (key === selectedLigandKey ? ligandDefaults : undefined);
        return appearance === undefined ? [] : [{ residue: value, appearance }];
    }), [details, ligandAppearances, selectedLigandKey]);
    const updateLigand = (patch) => {
        if (selectedLigandKey !== undefined)
            setLigandAppearances(previous => ({ ...previous, [selectedLigandKey]: { ...ligandDefaults, ...previous[selectedLigandKey], ...patch } }));
    };
    const selectLigand = (residue) => {
        const key = ligandKey(residue);
        if (details.ligands.some(value => ligandKey(value) === key))
            setSelectedLigand(key);
    };
    const canvasBackground = backgroundColor === 'default' ? bgColor : backgroundColor === 'custom' ? customBackgroundColor : backgroundColor;
    const options = useMemo(() => ({ style, showCartoon, cartoonThickness, cartoonWidthScale: cartoonWidth / 100, cartoonShape, cartoonColor, cartoonCustomColor, ligand, ligandStyles, pocket, residueLabels, surface, surfaceOpacity: (100 - surfaceTransparency) / 100, surfaceColor, spin, residues: pocketResidues, bgColor: canvasBackground }), [style, showCartoon, cartoonThickness, cartoonWidth, cartoonShape, cartoonColor, cartoonCustomColor, ligand, ligandStyles, pocket, residueLabels, surface, surfaceTransparency, surfaceColor, spin, pocketResidues, canvasBackground]);
    if (proteinFormat(fileName) === undefined)
        return _jsx("p", { role: "status", children: labels.unsupportedProtein });
    if (info.atoms === 0 || source === undefined)
        return _jsx("p", { role: "status", children: labels.invalidProtein });
    const hasPocket = pocketResidues !== undefined || ligand !== undefined;
    const showRibbonLegend = style === 'cartoon' && showCartoon && cartoonColor === 'secondary';
    const showSurfaceLegend = surface && (surfaceColor === 'secondary' || surfaceColor === 'hydrophobicity');
    return _jsx("section", { className: `${styles.viewer} ${styles.proteinViewer}`, children: _jsxs("div", { className: styles.workbench, children: [_jsxs("div", { className: styles.structureHeader, children: [_jsxs("div", { className: styles.identity, children: [_jsx("span", { className: styles.modelIcon, children: _jsx(Icon, { name: "model" }) }), _jsxs("div", { children: [_jsx("h3", { className: styles.proteinTitle, children: details.title || labels.proteinTitle }), _jsxs("div", { className: styles.proteinMetadata, children: [_jsxs("p", { children: [fileName, " \u00B7 ", labels.atoms, ": ", info.atoms] }), _jsxs("span", { children: [labels.chains, ": ", details.chains.map(chain => chain || labels.blankChain).join(', ')] })] })] })] }), _jsxs("div", { className: styles.exportControls, children: [_jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: transparentPng, onChange: event => setTransparentPng(event.target.checked) }), labels.transparentPng] }), _jsxs("button", { type: "button", onClick: () => setCapture(value => ({ sequence: value.sequence + 1, transparent: transparentPng })), children: [_jsx(Icon, { name: "download" }), labels.savePng] })] })] }), _jsxs("div", { className: styles.workspace, children: [_jsxs("div", { className: styles.stage, children: [_jsxs("div", { className: styles.viewTools, children: [_jsxs("div", { children: [_jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: spin, onChange: event => setSpin(event.target.checked) }), _jsx(Icon, { name: "spin" }), labels.spin] }), ligand !== undefined && _jsxs("button", { type: "button", onClick: () => setFocus(value => value + 1), children: [_jsx(Icon, { name: "focus" }), labels.focusLigand] }), _jsxs("button", { type: "button", onClick: () => { setSpin(false); setReset(value => value + 1); }, children: [_jsx(Icon, { name: "reset" }), labels.reset] })] }), _jsxs("button", { type: "button", "aria-label": labels.displaySettings, "aria-expanded": settingsOpen, "aria-controls": `${tabsId}-settings`, onClick: () => setSettingsOpen(open => !open), children: [_jsx(Icon, { name: "panel" }), _jsx("span", { children: labels.displaySettings })] })] }), _jsx("div", { className: styles.viewport, role: "tabpanel", id: `${tabsId}-panel`, "aria-labelledby": `${tabsId}-${style}`, children: _jsx(ProteinFrame, { text: source.text, format: source.format, insertionCodes: source.format === 'cif' ? source.insertionCodes : undefined, options: options, labels: labels, reset: reset, focus: focus, capture: capture, fileName: fileName, onSelectLigand: selectLigand }) }), _jsxs("div", { className: styles.canvasFooter, children: [showRibbonLegend && _jsxs("div", { className: styles.surfaceLegend, role: "group", "aria-label": labels.cartoonLegend, children: [showSurfaceLegend && _jsx("span", { children: labels.cartoon }), _jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: ribbonPalette.helix } }), labels.surfaceHelix] }), _jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: ribbonPalette.sheet } }), labels.surfaceSheet] }), _jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: ribbonPalette.coil } }), labels.cartoonCoil] })] }), showSurfaceLegend && _jsxs("div", { className: styles.surfaceLegend, role: "group", "aria-label": labels.surfaceLegend, children: [showRibbonLegend && _jsx("span", { children: labels.surface }), surfaceColor === 'secondary' ? _jsxs(_Fragment, { children: [_jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: surfacePalette.helix } }), labels.surfaceHelix] }), _jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: surfacePalette.sheet } }), labels.surfaceSheet] }), _jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: surfacePalette.coil } }), labels.surfaceCoil] })] }) : _jsxs(_Fragment, { children: [_jsxs("span", { children: [labels.surfaceHydrophilic, " (\u22124.5)"] }), _jsx("span", { className: styles.surfaceGradient, "aria-hidden": "true", style: { background: `linear-gradient(to right, ${surfacePalette.hydrophilic}, ${surfacePalette.neutral}, ${surfacePalette.hydrophobic})` } }), _jsxs("span", { children: [labels.surfaceHydrophobic, " (+4.5)"] }), _jsx("span", { children: "Kyte\u2013Doolittle" })] }), _jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: surfacePalette.unknown } }), labels.surfaceUnknown] })] }), _jsx("p", { className: styles.gestures, children: labels.gestures })] })] }), _jsxs("div", { className: styles.inspector, hidden: !settingsOpen, id: `${tabsId}-settings`, role: "group", "aria-label": labels.displaySettings, children: [_jsxs("div", { className: styles.controlGroup, children: [_jsxs("div", { className: styles.groupHeading, children: [_jsxs("h4", { children: [_jsx(Icon, { name: "settings" }), labels.structureStyle] }), style === 'cartoon' && _jsxs("label", { children: [labels.showCartoon, _jsx("input", { type: "checkbox", checked: showCartoon, onChange: event => setShowCartoon(event.target.checked) })] })] }), _jsx(PreviewTabs, { id: tabsId, label: labels.proteinTitle, items: representations.map(value => ({ value, label: labels[value] })), value: style, onChange: setSelected }), style === 'cartoon' && _jsxs(_Fragment, { children: [_jsxs("label", { children: [labels.cartoonColor, _jsxs("select", { value: cartoonColor, disabled: !showCartoon, onChange: event => setCartoonColor(event.target.value), children: [_jsx("option", { value: "secondary", children: labels.cartoonSecondary }), _jsx("option", { value: "chain", children: labels.cartoonChain }), _jsx("option", { value: "single", children: labels.cartoonSingle }), _jsx("option", { value: "spectrum", children: labels.cartoonSpectrum })] })] }), cartoonColor === 'single' && _jsxs("label", { children: [labels.cartoonCustomColor, _jsx("input", { className: styles.colorPicker, type: "color", value: cartoonCustomColor, disabled: !showCartoon, onChange: event => setCartoonCustomColor(event.target.value) })] }), _jsxs("label", { children: [labels.cartoonShape, _jsxs("select", { value: cartoonShape, disabled: !showCartoon, onChange: event => setCartoonShape(event.target.value), children: [_jsx("option", { value: "oval", children: labels.cartoonOval }), _jsx("option", { value: "rectangle", children: labels.cartoonRectangle }), _jsx("option", { value: "edged", children: labels.cartoonEdged })] })] }), _jsx(RangeField, { label: labels.cartoonWidth, value: cartoonWidth, min: 50, max: 200, step: 5, unit: "%", disabled: !showCartoon, onChange: setCartoonWidth }), _jsx(RangeField, { label: labels.cartoonThickness, value: cartoonThickness, min: 0.1, max: 1, step: 0.05, unit: "\u00C5", disabled: !showCartoon, onChange: setCartoonThickness })] })] }), _jsxs("div", { className: styles.controlGroup, children: [_jsxs("div", { className: styles.groupHeading, children: [_jsxs("h4", { children: [_jsx(Icon, { name: "ligand" }), labels.bindingSite] }), ligand !== undefined && _jsxs("label", { children: [labels.showLigand, _jsx("input", { type: "checkbox", checked: ligandAppearance.visible, onChange: event => updateLigand({ visible: event.target.checked }) })] })] }), ligand !== undefined && _jsxs("label", { className: styles.ligandPicker, children: [labels.ligand, _jsx("select", { value: selectedLigandKey, onChange: event => setSelectedLigand(event.target.value), children: details.ligands.map(value => _jsxs("option", { value: ligandKey(value), children: [value.resn, " \u00B7 ", value.chain || labels.blankChain, ":", value.resi, value.icode, " \u00B7 ", labels.atoms, ": ", value.atoms] }, ligandKey(value))) })] }), !hasPocket && _jsx("p", { children: labels.noLigand }), hasPocket && _jsxs(_Fragment, { children: [_jsxs("label", { children: [pocketResidues === undefined ? labels.nearbyResidues : labels.pocketResidues, _jsx("input", { type: "checkbox", checked: pocket, onChange: event => setPocket(event.target.checked) })] }), _jsxs("label", { children: [labels.residueLabels, _jsx("input", { type: "checkbox", disabled: !pocket, checked: residueLabels, onChange: event => setResidueLabels(event.target.checked) })] })] }), ligand !== undefined && _jsxs("details", { className: styles.ligandControls, onToggle: event => {
                                                if (event.currentTarget.open)
                                                    event.currentTarget.scrollIntoView({ block: 'nearest' });
                                            }, children: [_jsxs("summary", { children: [labels.ligandAppearance, _jsxs("span", { children: [ligandAppearance.colorMode !== 'element' && _jsx("i", { style: { backgroundColor: ligandAppearance.color } }), labels[ligandAppearance.representation], _jsx(Icon, { name: "expand" })] })] }), _jsxs("div", { className: styles.appearanceFields, children: [_jsxs("label", { children: [labels.ligandRepresentation, _jsxs("select", { value: ligandAppearance.representation, onChange: event => updateLigand({ representation: event.target.value }), children: [_jsx("option", { value: "stick", children: labels.stick }), _jsx("option", { value: "ballstick", children: labels.ballstick }), _jsx("option", { value: "sphere", children: labels.sphere })] })] }), _jsxs("label", { children: [labels.ligandColorMode, _jsxs("select", { value: ligandAppearance.colorMode, onChange: event => updateLigand({ colorMode: event.target.value }), children: [_jsx("option", { value: "element", children: labels.ligandElement }), _jsx("option", { value: "carbon", children: labels.ligandCarbon }), _jsx("option", { value: "single", children: labels.cartoonSingle })] })] }), ligandAppearance.colorMode !== 'element' && _jsxs("label", { children: [labels.ligandCustomColor, _jsx("input", { type: "color", className: styles.colorPicker, value: ligandAppearance.color, onChange: event => updateLigand({ color: event.target.value }) })] }), ligandAppearance.representation !== 'sphere' && _jsx(RangeField, { label: labels.ligandStickRadius, value: ligandAppearance.stickRadius, min: 0.08, max: 0.5, step: 0.01, unit: "\u00C5", onChange: stickRadius => updateLigand({ stickRadius }) }), ligandAppearance.representation !== 'stick' && _jsx(RangeField, { label: labels.ligandSphereScale, value: Math.round(ligandAppearance.sphereScale * 100), min: 10, max: 150, step: 5, unit: "%", onChange: value => updateLigand({ sphereScale: value / 100 }) }), _jsx("button", { type: "button", onClick: () => updateLigand(ligandDefaults), children: labels.resetLigandAppearance }), _jsx("p", { children: labels.ligandPickHint })] })] })] }), _jsxs("div", { className: styles.controlGroup, children: [_jsx("div", { className: styles.groupHeading, children: _jsxs("h4", { children: [_jsx(Icon, { name: "layers" }), labels.scene] }) }), _jsxs("label", { children: [labels.surface, _jsx("input", { type: "checkbox", checked: surface, onChange: event => setSurface(event.target.checked) })] }), surface && _jsxs("label", { children: [labels.surfaceColor, _jsxs("select", { value: surfaceColor, onChange: event => setSurfaceColor(event.target.value), children: [_jsx("option", { value: "blue", children: labels.surfaceBlue }), _jsx("option", { value: "secondary", children: labels.surfaceSecondary }), _jsx("option", { value: "white", children: labels.surfaceWhite }), _jsx("option", { value: "hydrophobicity", children: labels.surfaceHydrophobicity })] })] }), surface && _jsx(RangeField, { label: labels.surfaceTransparency, value: surfaceTransparency, min: 0, max: 100, step: 1, unit: "%", onChange: setSurfaceTransparency }), _jsxs("label", { children: [labels.backgroundColor, _jsxs("select", { value: backgroundColor, onChange: event => setBackgroundColor(event.target.value), children: [_jsx("option", { value: "default", children: labels.backgroundDefault }), _jsx("option", { value: "#ffffff", children: labels.backgroundWhite }), _jsx("option", { value: "#d9dde3", children: labels.backgroundGray }), _jsx("option", { value: "#000000", children: labels.backgroundBlack }), _jsx("option", { value: "custom", children: labels.backgroundCustom })] })] }), backgroundColor === 'custom' && _jsxs("label", { children: [labels.customBackgroundColor, _jsx("input", { className: styles.colorPicker, type: "color", value: customBackgroundColor, onChange: event => setCustomBackgroundColor(event.target.value) })] })] })] })] })] }) });
}
//# sourceMappingURL=ProteinViewer.js.map
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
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
 * @param props - Complete structure text, filename and labels. CIF/PDBML use the first model and blank/A alternative locations. `pocketResidues` selects exact CSV residues when supplied. Otherwise pocket displays geometric neighbors within 5 Å. `bgColor` accepts a 3Dmol color string and defaults to `#f8f8f8`. The background selector overrides it until Default is selected; canvas and PNG updates preserve the view. `live` updates the structure inside the current frame while editing one file.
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
    const [pocket, setPocket] = useState(true);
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
    const options = useMemo(() => ({ style, showCartoon, cartoonThickness, cartoonWidthScale: cartoonWidth / 100, cartoonShape, cartoonColor, cartoonCustomColor, ligand, ligandStyles, pocket, surface, surfaceOpacity: (100 - surfaceTransparency) / 100, surfaceColor, spin, residues: pocketResidues, bgColor: canvasBackground }), [style, showCartoon, cartoonThickness, cartoonWidth, cartoonShape, cartoonColor, cartoonCustomColor, ligand, ligandStyles, pocket, surface, surfaceTransparency, surfaceColor, spin, pocketResidues, canvasBackground]);
    if (proteinFormat(fileName) === undefined)
        return _jsx("p", { role: "status", children: labels.unsupportedProtein });
    if (info.atoms === 0 || source === undefined)
        return _jsx("p", { role: "status", children: labels.invalidProtein });
    return _jsxs("section", { className: `${styles.viewer} ${styles.proteinViewer}`, children: [_jsxs("div", { className: styles.proteinMetadata, children: [_jsxs("p", { children: [fileName, " \u00B7 ", labels.atoms, ": ", info.atoms] }), _jsxs("span", { children: [labels.chains, ": ", details.chains.map(chain => chain || labels.blankChain).join(', ')] })] }), details.title !== '' && _jsx("h3", { className: styles.proteinTitle, children: details.title }), _jsxs("div", { className: `${styles.controls} ${styles.proteinControls}`, children: [_jsx(PreviewTabs, { id: tabsId, label: labels.proteinTitle, items: representations.map(value => ({ value, label: labels[value] })), value: style, onChange: setSelected }), style === 'cartoon' && _jsxs(_Fragment, { children: [_jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: showCartoon, onChange: event => setShowCartoon(event.target.checked) }), labels.showCartoon] }), _jsxs("label", { children: [labels.cartoonColor, _jsxs("select", { value: cartoonColor, disabled: !showCartoon, onChange: event => setCartoonColor(event.target.value), children: [_jsx("option", { value: "secondary", children: labels.cartoonSecondary }), _jsx("option", { value: "chain", children: labels.cartoonChain }), _jsx("option", { value: "single", children: labels.cartoonSingle }), _jsx("option", { value: "spectrum", children: labels.cartoonSpectrum })] })] }), cartoonColor === 'single' && _jsxs("label", { children: [labels.cartoonCustomColor, _jsx("input", { className: styles.colorPicker, type: "color", value: cartoonCustomColor, disabled: !showCartoon, onChange: event => setCartoonCustomColor(event.target.value) })] }), _jsxs("label", { children: [labels.cartoonShape, _jsxs("select", { value: cartoonShape, disabled: !showCartoon, onChange: event => setCartoonShape(event.target.value), children: [_jsx("option", { value: "oval", children: labels.cartoonOval }), _jsx("option", { value: "rectangle", children: labels.cartoonRectangle }), _jsx("option", { value: "edged", children: labels.cartoonEdged })] })] }), _jsxs("label", { className: styles.rangeControl, htmlFor: `${tabsId}-cartoon-width`, children: [labels.cartoonWidth, _jsx("input", { id: `${tabsId}-cartoon-width`, "aria-label": labels.cartoonWidth, type: "range", min: "50", max: "200", step: "5", value: cartoonWidth, disabled: !showCartoon, "aria-valuetext": `${cartoonWidth}%`, onChange: event => setCartoonWidth(Number(event.target.value)) }), _jsxs("output", { htmlFor: `${tabsId}-cartoon-width`, children: [cartoonWidth, "%"] })] }), _jsxs("label", { className: styles.rangeControl, htmlFor: `${tabsId}-cartoon-thickness`, children: [labels.cartoonThickness, _jsx("input", { id: `${tabsId}-cartoon-thickness`, "aria-label": labels.cartoonThickness, type: "range", min: "0.1", max: "1", step: "0.05", value: cartoonThickness, disabled: !showCartoon, "aria-valuetext": `${cartoonThickness.toFixed(2)} Å`, onChange: event => setCartoonThickness(Number(event.target.value)) }), _jsxs("output", { htmlFor: `${tabsId}-cartoon-thickness`, children: [cartoonThickness.toFixed(2), " \u00C5"] })] })] }), ligand !== undefined ? _jsxs("label", { children: [labels.ligand, _jsx("select", { value: selectedLigandKey, onChange: event => setSelectedLigand(event.target.value), children: details.ligands.map(value => _jsxs("option", { value: ligandKey(value), children: [value.resn, " \u00B7 ", value.chain || labels.blankChain, ":", value.resi, value.icode, " \u00B7 ", value.atoms] }, ligandKey(value))) })] }) : _jsx("span", { children: labels.noLigand }), _jsxs("label", { children: [_jsx("input", { type: "checkbox", disabled: pocketResidues === undefined && ligand === undefined, checked: pocket, onChange: event => setPocket(event.target.checked) }), pocketResidues === undefined ? labels.nearbyResidues : labels.pocketResidues] }), _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: surface, onChange: event => setSurface(event.target.checked) }), labels.surface] }), surface && _jsxs("label", { children: [labels.surfaceColor, _jsxs("select", { value: surfaceColor, onChange: event => setSurfaceColor(event.target.value), children: [_jsx("option", { value: "blue", children: labels.surfaceBlue }), _jsx("option", { value: "secondary", children: labels.surfaceSecondary }), _jsx("option", { value: "white", children: labels.surfaceWhite }), _jsx("option", { value: "hydrophobicity", children: labels.surfaceHydrophobicity })] })] }), surface && _jsxs("label", { className: styles.rangeControl, htmlFor: `${tabsId}-surface-transparency`, children: [labels.surfaceTransparency, _jsx("input", { id: `${tabsId}-surface-transparency`, "aria-label": labels.surfaceTransparency, type: "range", min: "0", max: "100", step: "1", value: surfaceTransparency, "aria-valuetext": `${surfaceTransparency}%`, onChange: event => setSurfaceTransparency(Number(event.target.value)) }), _jsxs("output", { htmlFor: `${tabsId}-surface-transparency`, children: [surfaceTransparency, "%"] })] }), _jsxs("label", { children: [labels.backgroundColor, _jsxs("select", { value: backgroundColor, onChange: event => setBackgroundColor(event.target.value), children: [_jsx("option", { value: "default", children: labels.backgroundDefault }), _jsx("option", { value: "#ffffff", children: labels.backgroundWhite }), _jsx("option", { value: "#d9dde3", children: labels.backgroundGray }), _jsx("option", { value: "#000000", children: labels.backgroundBlack }), _jsx("option", { value: "custom", children: labels.backgroundCustom })] })] }), backgroundColor === 'custom' && _jsxs("label", { children: [labels.customBackgroundColor, _jsx("input", { className: styles.colorPicker, type: "color", value: customBackgroundColor, onChange: event => setCustomBackgroundColor(event.target.value) })] }), _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: spin, onChange: event => setSpin(event.target.checked) }), labels.spin] }), _jsx("button", { type: "button", disabled: ligand === undefined, onClick: () => setFocus(value => value + 1), children: labels.focusLigand }), _jsx("button", { type: "button", onClick: () => { setSpin(false); setReset(value => value + 1); }, children: labels.reset }), _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: transparentPng, onChange: event => setTransparentPng(event.target.checked) }), labels.transparentPng] }), _jsx("button", { type: "button", onClick: () => setCapture(value => ({ sequence: value.sequence + 1, transparent: transparentPng })), children: labels.savePng })] }), ligand !== undefined && _jsxs("fieldset", { className: styles.ligandControls, children: [_jsxs("legend", { children: [labels.ligandAppearance, " \u00B7 ", ligand.resn, " \u00B7 ", ligand.chain || labels.blankChain, ":", ligand.resi, ligand.icode] }), _jsx("p", { children: labels.ligandPickHint }), _jsxs("div", { className: styles.controls, children: [_jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: ligandAppearance.visible, onChange: event => updateLigand({ visible: event.target.checked }) }), labels.showLigand] }), _jsxs("label", { children: [labels.ligandRepresentation, _jsxs("select", { value: ligandAppearance.representation, onChange: event => updateLigand({ representation: event.target.value }), children: [_jsx("option", { value: "stick", children: labels.stick }), _jsx("option", { value: "ballstick", children: labels.ballstick }), _jsx("option", { value: "sphere", children: labels.sphere })] })] }), _jsxs("label", { children: [labels.ligandColorMode, _jsxs("select", { value: ligandAppearance.colorMode, onChange: event => updateLigand({ colorMode: event.target.value }), children: [_jsx("option", { value: "element", children: labels.ligandElement }), _jsx("option", { value: "carbon", children: labels.ligandCarbon }), _jsx("option", { value: "single", children: labels.cartoonSingle })] })] }), ligandAppearance.colorMode !== 'element' && _jsxs("label", { children: [labels.ligandCustomColor, _jsx("input", { type: "color", className: styles.colorPicker, value: ligandAppearance.color, onChange: event => updateLigand({ color: event.target.value }) })] }), ligandAppearance.representation !== 'sphere' && _jsxs("label", { className: styles.rangeControl, htmlFor: `${tabsId}-ligand-radius`, children: [labels.ligandStickRadius, _jsx("input", { id: `${tabsId}-ligand-radius`, "aria-label": labels.ligandStickRadius, type: "range", min: "0.08", max: "0.5", step: "0.01", value: ligandAppearance.stickRadius, onChange: event => updateLigand({ stickRadius: Number(event.target.value) }) }), _jsxs("output", { htmlFor: `${tabsId}-ligand-radius`, children: [ligandAppearance.stickRadius.toFixed(2), " \u00C5"] })] }), ligandAppearance.representation !== 'stick' && _jsxs("label", { className: styles.rangeControl, htmlFor: `${tabsId}-ligand-spheres`, children: [labels.ligandSphereScale, _jsx("input", { id: `${tabsId}-ligand-spheres`, "aria-label": labels.ligandSphereScale, type: "range", min: "10", max: "150", step: "5", value: Math.round(ligandAppearance.sphereScale * 100), onChange: event => updateLigand({ sphereScale: Number(event.target.value) / 100 }) }), _jsxs("output", { htmlFor: `${tabsId}-ligand-spheres`, children: [Math.round(ligandAppearance.sphereScale * 100), "%"] })] }), _jsx("button", { type: "button", onClick: () => updateLigand(ligandDefaults), children: labels.resetLigandAppearance })] })] }), style === 'cartoon' && showCartoon && cartoonColor === 'secondary' && _jsxs("div", { className: styles.surfaceLegend, role: "group", "aria-label": labels.cartoonLegend, children: [_jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: ribbonPalette.helix } }), labels.surfaceHelix] }), _jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: ribbonPalette.sheet } }), labels.surfaceSheet] }), _jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: ribbonPalette.coil } }), labels.cartoonCoil] })] }), surface && (surfaceColor === 'secondary' || surfaceColor === 'hydrophobicity') && _jsxs("div", { className: styles.surfaceLegend, role: "group", "aria-label": labels.surfaceLegend, children: [surfaceColor === 'secondary' ? _jsxs(_Fragment, { children: [_jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: surfacePalette.helix } }), labels.surfaceHelix] }), _jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: surfacePalette.sheet } }), labels.surfaceSheet] }), _jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: surfacePalette.coil } }), labels.surfaceCoil] })] }) : _jsxs(_Fragment, { children: [_jsxs("span", { children: [labels.surfaceHydrophilic, " (\u22124.5)"] }), _jsx("span", { className: styles.surfaceGradient, "aria-hidden": "true", style: { background: `linear-gradient(to right, ${surfacePalette.hydrophilic}, ${surfacePalette.neutral}, ${surfacePalette.hydrophobic})` } }), _jsxs("span", { children: [labels.surfaceHydrophobic, " (+4.5)"] }), _jsx("span", { children: "Kyte\u2013Doolittle" })] }), _jsxs("span", { children: [_jsx("i", { "aria-hidden": "true", style: { backgroundColor: surfacePalette.unknown } }), labels.surfaceUnknown] })] }), _jsx("p", { className: styles.gestures, children: labels.gestures }), _jsx("div", { role: "tabpanel", id: `${tabsId}-panel`, "aria-labelledby": `${tabsId}-${style}`, children: _jsx(ProteinFrame, { text: source.text, format: source.format, insertionCodes: source.format === 'cif' ? source.insertionCodes : undefined, options: options, labels: labels, reset: reset, focus: focus, capture: capture, fileName: fileName, onSelectLigand: selectLigand }) })] });
}
//# sourceMappingURL=ProteinViewer.js.map
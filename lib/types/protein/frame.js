import library from '3dmol/build/3Dmol-min.js?raw';
import { hydrophobicityColors, surfacePalette } from "./surfaceColors.js";
import { ribbonDefaults, ribbonPalette, scaleRibbonRuntime } from "./ribbon.js";
import { ligandDefaults } from "./ligand.js";
/**
 * Build an isolated document whose realm owns the viewer's global listeners and animation.
 * @param token - Per-frame token checked on messages from the parent window.
 * @returns Self-contained iframe document with a configurable canvas background, exact residue selectors and no external requests. PNG data can retain the canvas background or use transparency and is returned to the parent for download.
 */
export function proteinFrameDocument(token) {
    const script = scaleRibbonRuntime(library).replace(/<\/script/giu, '<\\/script');
    const key = JSON.stringify(token).replace(/</gu, '\\u003c');
    return `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; worker-src blob:"><style>html,body,#view{width:100%;height:100%;margin:0;overflow:hidden}</style></head><body><div id="view"></div><script>${script}</script><script>
    (() => {
      const token = ${key}; let viewer; let initialView; let options; let surface;
      const palette = ${JSON.stringify(surfacePalette)};
      const hydrophobicity = ${JSON.stringify(hydrophobicityColors)};
      const ribbonDefaults = ${JSON.stringify(ribbonDefaults)};
      const ribbonPalette = ${JSON.stringify(ribbonPalette)};
      const ligandDefaults = ${JSON.stringify(ligandDefaults)};
      const defaultBgColor = '#f8f8f8';
      let bgColor = defaultBgColor;
      const report = (type, error) => parent.postMessage({token, type, message: error === undefined ? undefined : String(error)}, '*');
      const residue = value => ({chain: value.chain || ' ', resi: value.resi, resn: value.resn, icode: value.icode || ' '});
      const validOptions = value => value && ['cartoon','stick','sphere'].includes(value.style);
      const ligandSelection = {hetflag:true, not:{resn:['HOH','WAT','DOD']}};
      const ligandStyle = appearance => {
        if (appearance.visible === false) return {};
        const color = /^#[0-9a-f]{6}$/iu.test(appearance.color) ? appearance.color : ligandDefaults.color;
        const coloring = appearance.colorMode === 'single' ? {color}
          : appearance.colorMode === 'carbon' ? {colorscheme:{prop:'elem', map:{...window['3Dmol'].elementColors.Jmol, C:color}}}
          : {colorscheme:'Jmol'};
        const radius = Number.isFinite(appearance.stickRadius) ? Math.max(0.08, Math.min(0.5, appearance.stickRadius)) : ligandDefaults.stickRadius;
        const scale = Number.isFinite(appearance.sphereScale) ? Math.max(0.1, Math.min(1.5, appearance.sphereScale)) : ligandDefaults.sphereScale;
        if (appearance.representation === 'sphere') return {sphere:{...coloring, scale}};
        if (appearance.representation === 'stick') return {stick:{...coloring, radius}};
        return {stick:{...coloring, radius}, sphere:{...coloring, scale}};
      };
      const surfaceColor = () => ['secondary', 'white', 'hydrophobicity'].includes(options.surfaceColor) ? options.surfaceColor : 'blue';
      const secondaryColor = atom => ({ h: palette.helix, s: palette.sheet, c: palette.coil })[atom.ss] || palette.unknown;
      const hydrophobicityColor = atom => hydrophobicity[String(atom.resn || '').trim().toUpperCase()] || palette.unknown;
      const ribbonSecondaryColor = atom => ({h:ribbonPalette.helix, s:ribbonPalette.sheet,
        'arrow start':ribbonPalette.sheet, 'arrow end':ribbonPalette.sheet,
        'tube start':ribbonPalette.helix, 'tube end':ribbonPalette.helix})[atom.ss] || ribbonPalette.coil;
      const ribbonChainColor = atom => {
        let hash = 0;
        for (const character of String(atom.chain || '')) hash = (Math.imul(hash, 31) + character.codePointAt(0)) | 0;
        return ribbonPalette.chains[(hash >>> 0) % ribbonPalette.chains.length];
      };
      const ribbonColorStyle = () => {
        switch (options.cartoonColor) {
          case 'spectrum': return {color:'spectrum'};
          case 'chain': return {colorfunc:ribbonChainColor};
          case 'single': return {color:/^#[0-9a-f]{6}$/iu.test(options.cartoonCustomColor) ? options.cartoonCustomColor : ribbonPalette.single};
          default: return {colorfunc:ribbonSecondaryColor};
        }
      };
      const surfaceStyle = () => {
        const material = { opacity: Number.isFinite(options.surfaceOpacity) ? Math.max(0, Math.min(1, options.surfaceOpacity)) : 0.2 };
        switch (surfaceColor()) {
          case 'secondary': return {...material, colorfunc: secondaryColor};
          case 'white': return {...material, color: palette.white};
          case 'hydrophobicity': return {...material, colorfunc: hydrophobicityColor};
          default: return {...material, color: palette.blue};
        }
      };
      const draw = () => {
        const nextBgColor = typeof options.bgColor === 'string' ? options.bgColor : defaultBgColor;
        if (nextBgColor !== bgColor) {
          viewer.setBackgroundColor(nextBgColor);
          bgColor = nextBgColor;
        }
        const cartoonThickness = Number.isFinite(options.cartoonThickness) ? Math.max(0.1, Math.min(1, options.cartoonThickness)) : ribbonDefaults.thickness;
        const cartoonWidthScale = Number.isFinite(options.cartoonWidthScale) ? Math.max(0.5, Math.min(2, options.cartoonWidthScale)) : ribbonDefaults.widthScale;
        const cartoonShape = ['oval', 'rectangle', 'edged'].includes(options.cartoonShape) ? options.cartoonShape : ribbonDefaults.shape;
        viewer.setStyle({}, {[options.style]: options.style === 'cartoon'
          ? {...ribbonColorStyle(), hidden:options.showCartoon === false, ribbon:false, arrows:true, style:cartoonShape, thickness:cartoonThickness, widthScale:cartoonWidthScale}
          : {colorscheme:'Jmol'}});
        viewer.setStyle(ligandSelection, {stick:{colorscheme:'Jmol', radius:0.15}});
        viewer.setStyle({resn:['HOH','WAT','DOD']}, {});
        viewer.removeAllLabels();
        if (options.pocket) {
          const pocket = options.residues !== undefined ? {or: options.residues.map(residue), hetflag:false}
            : options.ligand ? {hetflag:false, within:{distance:5, sel:residue(options.ligand)}, byres:true} : undefined;
          if (pocket && (options.residues === undefined || options.residues.length > 0)) {
            viewer.addStyle(pocket, {stick:{color:'#df8a34', radius:0.17}});
            if (options.residueLabels !== false) viewer.addResLabels(pocket, {fontSize:12, fontColor:'#4b2a0e', backgroundColor:'#ffffff', backgroundOpacity:0.8});
          }
        }
        for (const entry of options.ligandStyles || []) {
          viewer.setStyle({...residue(entry.residue), ...ligandSelection}, ligandStyle(entry.appearance));
        }
        if (options.surface) {
          const style = surfaceStyle();
          const color = surfaceColor();
          if (surface === undefined) {
            const pending = viewer.addSurface(window['3Dmol'].SurfaceType.VDW, style, {hetflag:false});
            // 3Dmol exposes the ID before its asynchronous geometry finishes.
            const current = surface = { id: pending.surfid, opacity: style.opacity, color };
            Promise.resolve(pending).then(() => {
              if (surface !== current) return;
              // Geometry chunks retain their initial colors; apply the latest mode when all chunks finish.
              viewer.setSurfaceMaterialStyle(current.id, surfaceStyle());
              viewer.render();
            }).catch(error => { if (surface === current) report('error', error); });
          } else if (surface.opacity !== style.opacity || surface.color !== color) {
            viewer.setSurfaceMaterialStyle(surface.id, style);
            surface.opacity = style.opacity;
            surface.color = color;
          }
        } else if (surface !== undefined) {
          surface = undefined;
          viewer.removeAllSurfaces();
        }
        viewer.spin(options.spin ? 'y' : false);
        viewer.render();
      };
      const capturePng = transparent => {
        let uri;
        try {
          if (transparent) viewer.setBackgroundColor(bgColor, 0);
          viewer.render();
          uri = viewer.pngURI();
        } finally {
          // Restore the display background even if image capture fails.
          if (transparent) { viewer.setBackgroundColor(bgColor, 1); viewer.render(); }
        }
        parent.postMessage({token, type:'png', uri}, '*');
      };
      try {
        viewer = window['3Dmol'].createViewer(document.getElementById('view'), {backgroundColor:defaultBgColor});
        if (!viewer) throw new Error('viewer unavailable');
        addEventListener('message', event => {
          const message = event.data;
          if (event.source !== parent || !message || message.token !== token) return;
          try {
            if (message.type === 'load' && typeof message.text === 'string' && validOptions(message.options)) {
              const format = message.format === undefined ? 'pdb' : message.format;
              if (format !== 'pdb' && format !== 'cif') return;
              surface = undefined; viewer.clear();
              if (format === 'cif') {
                const model = viewer.addModel(message.text, 'cif', {doAssembly:false});
                const atoms = model.selectedAtoms({});
                if (!Array.isArray(message.insertionCodes) || atoms.length !== message.insertionCodes.length) throw new Error('Coordinate count mismatch');
                const identifier = value => typeof value === 'string' && value.startsWith('"') && value.endsWith('"') ? value.slice(1, -1) : value;
                atoms.forEach((atom, index) => {
                  atom.icode = message.insertionCodes[index] || ' ';
                  atom.chain = identifier(atom.chain); atom.resn = identifier(atom.resn);
                  atom.chain = !atom.chain || atom.chain === '.' || atom.chain === '?' ? ' ' : atom.chain;
                });
              } else viewer.addModel(message.text, 'pdb');
              options = message.options;
              viewer.setClickable(ligandSelection, true, atom => {
                const picked = {chain:String(atom.chain || '').trim(), resi:atom.resi, resn:String(atom.resn || '').trim(), icode:String(atom.icode || '').trim()};
                parent.postMessage({token, type:'ligand-pick', residue:picked}, '*');
              });
              draw(); viewer.zoomTo(); initialView = viewer.getView(); viewer.render(); report('loaded');
            } else if (message.type === 'options' && validOptions(message.options)) {
              options = message.options; draw();
            } else if (message.type === 'reset' && initialView) { viewer.spin(false); viewer.setView(initialView); viewer.render(); }
            else if (message.type === 'focus' && options && options.ligand) { viewer.zoomTo(residue(options.ligand)); viewer.zoom(0.75); viewer.render(); }
            else if (message.type === 'png') { capturePng(message.transparent === true); }
            else if (message.type === 'resize') { viewer.resize(); viewer.render(); }
          } catch (error) { report(message.type === 'png' ? 'capture-error' : 'error', error); }
        });
        report('ready');
      } catch (error) { report('error', error); }
    })();
  </script></body></html>`;
}
//# sourceMappingURL=frame.js.map
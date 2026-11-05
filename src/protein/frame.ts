import library from '3dmol/build/3Dmol-min.js?raw'

/**
 * Build an isolated document whose realm owns the viewer's global listeners and animation.
 * @param token - Per-frame token checked on messages from the parent window.
 * @returns Self-contained iframe document with a configurable canvas background, exact residue selectors and no external requests. PNG data is returned to the parent for download.
 */
export function proteinFrameDocument(token: string): string {
  const script = library.replace(/<\/script/giu, '<\\/script')
  const key = JSON.stringify(token).replace(/</gu, '\\u003c')
  return `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; worker-src blob:"><style>html,body,#view{width:100%;height:100%;margin:0;overflow:hidden}</style></head><body><div id="view"></div><script>${script}</script><script>
    (() => {
      const token = ${key}; let viewer; let initialView; let options; let surface = false;
      const defaultBgColor = '#f8f8f8';
      let bgColor = defaultBgColor;
      const report = (type, error) => parent.postMessage({token, type, message: error === undefined ? undefined : String(error)}, '*');
      const residue = value => ({chain: value.chain || ' ', resi: value.resi, resn: value.resn, icode: value.icode || ' '});
      const validOptions = value => value && ['cartoon','stick','sphere'].includes(value.style);
      const draw = () => {
        const nextBgColor = typeof options.bgColor === 'string' ? options.bgColor : defaultBgColor;
        if (nextBgColor !== bgColor) {
          viewer.setBackgroundColor(nextBgColor);
          bgColor = nextBgColor;
        }
        viewer.setStyle({}, {[options.style]: options.style === 'cartoon' ? {color:'spectrum'} : {colorscheme:'Jmol'}});
        viewer.setStyle({hetflag:true, not:{resn:['HOH','WAT','DOD']}}, {stick:{colorscheme:'Jmol', radius:0.15}});
        viewer.setStyle({resn:['HOH','WAT','DOD']}, {});
        viewer.removeAllLabels();
        if (options.pocket) {
          const pocket = options.residues !== undefined ? {or: options.residues.map(residue), hetflag:false}
            : options.ligand ? {hetflag:false, within:{distance:5, sel:residue(options.ligand)}, byres:true} : undefined;
          if (pocket && (options.residues === undefined || options.residues.length > 0)) {
            viewer.addStyle(pocket, {stick:{color:'#df8a34', radius:0.17}});
            viewer.addResLabels(pocket, {fontSize:12, fontColor:'#4b2a0e', backgroundColor:'#ffffff', backgroundOpacity:0.8});
          }
        }
        if (options.highlight && options.ligand) viewer.setStyle(residue(options.ligand), {stick:{colorscheme:'greenCarbon', radius:0.28}, sphere:{colorscheme:'greenCarbon', scale:0.3}});
        if (surface !== options.surface) {
          viewer.removeAllSurfaces(); surface = options.surface;
          if (surface) Promise.resolve(viewer.addSurface(window['3Dmol'].SurfaceType.VDW, {opacity:0.2, color:'#729db5'}, {hetflag:false})).then(() => viewer.render(), error => report('error', error));
        }
        viewer.spin(options.spin ? 'y' : false);
        viewer.render();
      };
      try {
        viewer = window['3Dmol'].createViewer(document.getElementById('view'), {backgroundColor:defaultBgColor});
        if (!viewer) throw new Error('viewer unavailable');
        addEventListener('message', event => {
          const message = event.data;
          if (event.source !== parent || !message || message.token !== token) return;
          try {
            if (message.type === 'load' && typeof message.text === 'string' && validOptions(message.options)) {
              viewer.clear(); surface = false; viewer.addModel(message.text, 'pdb'); options = message.options;
              draw(); viewer.zoomTo(); initialView = viewer.getView(); viewer.render(); report('loaded');
            } else if (message.type === 'options' && validOptions(message.options)) {
              options = message.options; draw();
            } else if (message.type === 'reset' && initialView) { viewer.spin(false); viewer.setView(initialView); viewer.render(); }
            else if (message.type === 'focus' && options && options.ligand) { viewer.zoomTo(residue(options.ligand)); viewer.zoom(0.75); viewer.render(); }
            else if (message.type === 'png') { viewer.render(); parent.postMessage({token, type:'png', uri:viewer.pngURI()}, '*'); }
            else if (message.type === 'resize') { viewer.resize(); viewer.render(); }
          } catch (error) { report(message.type === 'png' ? 'capture-error' : 'error', error); }
        });
        report('ready');
      } catch (error) { report('error', error); }
    })();
  </script></body></html>`
}

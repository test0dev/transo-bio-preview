import library from '3dmol/build/3Dmol-min.js?raw'

/**
 * Build an isolated document whose realm owns the viewer's global listeners.
 * @param token - Per-frame token checked on messages from the parent window.
 * @returns Self-contained iframe document with the local graphics library and no external requests.
 */
export function proteinFrameDocument(token: string): string {
  const script = library.replace(/<\/script/giu, '<\\/script')
  const key = JSON.stringify(token)
  return `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; worker-src blob:"><style>html,body,#view{width:100%;height:100%;margin:0;overflow:hidden}</style></head><body><div id="view"></div><script>${script}</script><script>
    (() => {
      const token = ${key}; let viewer; let initialView;
      const report = (type, error) => parent.postMessage({token, type, message: error === undefined ? undefined : String(error)}, '*');
      try {
        viewer = window['3Dmol'].createViewer(document.getElementById('view'), {backgroundColor: 'white'});
        if (!viewer) throw new Error('viewer unavailable');
        addEventListener('message', event => {
          const message = event.data;
          if (event.source !== parent || !message || message.token !== token) return;
          try {
            if (message.type === 'load' && typeof message.text === 'string' && ['cartoon','stick','sphere'].includes(message.style)) {
              viewer.clear(); viewer.addModel(message.text, 'pdb'); viewer.setStyle({}, {[message.style]: {}}); viewer.zoomTo(); initialView = viewer.getView(); viewer.render();
            } else if (message.type === 'style' && ['cartoon','stick','sphere'].includes(message.style)) {
              viewer.setStyle({}, {[message.style]: {}}); viewer.render();
            } else if (message.type === 'reset' && initialView) { viewer.setView(initialView); viewer.render(); }
            else if (message.type === 'resize') { viewer.resize(); viewer.render(); }
          } catch (error) { report('error', error); }
        });
        report('ready');
      } catch (error) { report('error', error); }
    })();
  </script></body></html>`
}

import initialize from '@rdkit/rdkit';
import wasmData from '@rdkit/rdkit/RDKit_minimal.wasm?url&inline';
const CACHE_LIMIT = 128;
const MAX_SMILES_LENGTH = 4096;
/** A viewer-owned local RDKit runtime and bounded SVG cache. */
export class MoleculeRenderer {
    cache = new Map();
    loading;
    runtime() {
        if (this.loading === undefined) {
            const binary = Uint8Array.from(atob(wasmData.slice(wasmData.indexOf(',') + 1)), character => character.charCodeAt(0));
            this.loading = WebAssembly.compile(binary).then(module => initialize({
                instantiateWasm(imports, receive) {
                    const instance = new WebAssembly.Instance(module, imports);
                    receive(instance);
                    return instance.exports;
                },
            })).catch(error => { this.loading = undefined; throw error; });
        }
        return this.loading;
    }
    /**
     * Render SMILES locally; invalid structures return null and runtime failures reject.
     * @param smiles - Original structure string.
     * @returns SVG with an opaque background, or null for an empty, oversized or invalid structure.
     */
    async draw(smiles) {
        if (smiles.length > MAX_SMILES_LENGTH || smiles.trim() === '')
            return null;
        const saved = this.cache.get(smiles);
        if (saved !== undefined) {
            this.cache.delete(smiles);
            this.cache.set(smiles, saved);
            return saved;
        }
        const rdkit = await this.runtime();
        let mol = null;
        try {
            mol = rdkit.get_mol(smiles);
            if (mol === null)
                return null;
            const svg = mol.get_svg();
            this.cache.set(smiles, svg);
            if (this.cache.size > CACHE_LIMIT) {
                const oldest = this.cache.keys().next().value;
                if (oldest !== undefined)
                    this.cache.delete(oldest);
            }
            return svg;
        }
        catch (error) {
            // RDKit reports invalid structures by throwing; the cell retains the original value in its accessible label.
            return null;
        }
        finally {
            mol?.delete();
        }
    }
}
//# sourceMappingURL=draw.js.map
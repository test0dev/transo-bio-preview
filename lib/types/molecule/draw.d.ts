/** A viewer-owned local RDKit runtime and bounded SVG cache. */
export declare class MoleculeRenderer {
    private readonly cache;
    private loading;
    private runtime;
    /**
     * Render SMILES locally; invalid structures return null and runtime failures reject.
     * @param smiles - Original structure string.
     * @returns SVG with an opaque background, or null for an empty, oversized or invalid structure.
     */
    draw(smiles: string): Promise<string | null>;
}
//# sourceMappingURL=draw.d.ts.map
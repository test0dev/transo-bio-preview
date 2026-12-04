/** Surface color modes passed as data to the isolated 3Dmol renderer. */
export type SurfaceColor = 'blue' | 'secondary' | 'white' | 'hydrophobicity';
/** PyMOL secondary-structure colors and a diverging hydropathy palette. */
export declare const surfacePalette: {
    readonly blue: "#729db5";
    readonly white: "#ffffff";
    readonly helix: "#ff0000";
    readonly sheet: "#ffff00";
    readonly coil: "#00ff00";
    readonly hydrophilic: "#3b82f6";
    readonly neutral: "#ffffff";
    readonly hydrophobic: "#f59e0b";
    readonly unknown: "#9ca3af";
};
/** Fixed −4.5…+4.5 scale shared by all structures; unknown residues stay gray. */
export declare const hydrophobicityColors: Readonly<Record<string, string>>;
//# sourceMappingURL=surfaceColors.d.ts.map
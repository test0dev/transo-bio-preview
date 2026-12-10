/** Cross-sections supported by the local 3Dmol ribbon renderer. */
export type RibbonShape = 'oval' | 'rectangle' | 'edged';
/** Color assignment used when drawing a ribbon. */
export type RibbonColor = 'secondary' | 'chain' | 'single' | 'spectrum';
/** MOE-inspired red helices, yellow sheets and cool pale-blue coils. */
export declare const ribbonPalette: {
    readonly helix: "#ec3e4f";
    readonly sheet: "#e6d34a";
    readonly coil: "#a9c3dd";
    readonly single: "#7399bb";
    readonly chains: readonly ["#7399bb", "#cc8394", "#86ad99", "#b398c2", "#c9ab63", "#85b9b6", "#a3abd1", "#c6a387"];
};
/** Secondary-structure ribbons start wider than the stock 3Dmol cartoon. */
export declare const ribbonDefaults: {
    readonly widthScale: 1.25;
    readonly thickness: 0.4;
    readonly shape: "oval";
    readonly color: "secondary";
};
/**
 * Extend the pinned 3Dmol 2.5.5 runtime with secondary-structure width scaling.
 * Its public `width` option bypasses the native sheet arrowhead calculation.
 * Scaling the final side vector keeps helix/coil proportions and arrowheads.
 * The guard and real geometry tests make an incompatible runtime upgrade fail
 * explicitly instead of silently ignoring the width control.
 * @param source - bundled 3Dmol runtime text.
 * @returns runtime text with configurable ribbon width.
 */
export declare function scaleRibbonRuntime(source: string): string;
//# sourceMappingURL=ribbon.d.ts.map
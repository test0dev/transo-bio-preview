/**
 * Build an isolated document whose realm owns the viewer's global listeners and animation.
 * @param token - Per-frame token checked on messages from the parent window.
 * @returns Self-contained iframe document with a configurable canvas background, exact residue selectors and no external requests. PNG data can retain the canvas background or use transparency and is returned to the parent for download.
 */
export declare function proteinFrameDocument(token: string): string;
//# sourceMappingURL=frame.d.ts.map
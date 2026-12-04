/** Cross-sections supported by the local 3Dmol ribbon renderer. */
export type RibbonShape = 'oval' | 'rectangle' | 'edged'
/** Color assignment used when drawing a ribbon. */
export type RibbonColor = 'secondary' | 'chain' | 'single' | 'spectrum'

/** MOE-inspired red helices, yellow sheets and cool pale-blue coils. */
export const ribbonPalette = {
  helix: '#ec3e4f', sheet: '#e6d34a', coil: '#a9c3dd', single: '#7399bb',
  chains: ['#7399bb', '#cc8394', '#86ad99', '#b398c2', '#c9ab63', '#85b9b6', '#a3abd1', '#c6a387'],
} as const

/** Secondary-structure ribbons start wider than the stock 3Dmol cartoon. */
export const ribbonDefaults = { widthScale: 1.25, thickness: 0.4, shape: 'oval', color: 'secondary' } as const

/**
 * Extend the pinned 3Dmol 2.5.5 runtime with secondary-structure width scaling.
 * Its public `width` option bypasses the native sheet arrowhead calculation.
 * Scaling the final side vector keeps helix/coil proportions and arrowheads.
 * The guard and real geometry tests make an incompatible runtime upgrade fail
 * explicitly instead of silently ignoring the width control.
 * @param source - bundled 3Dmol runtime text.
 * @returns runtime text with configurable ribbon width.
 */
export function scaleRibbonRuntime(source: string): string {
  const sideVector = /(([$\w]+)\.style\.cartoon\.ribbon\?[\s\S]*?),([$\w]+)\.multiplyScalar\(([$\w]+)\),/gu
  let matches = 0
  const scaled = source.replace(sideVector, (_match, prefix: string, atom: string, vector: string, width: string) => {
    matches++
    return `${prefix},${vector}.multiplyScalar(${width}*(${atom}.style.cartoon.widthScale||1)),`
  })
  if (matches !== 1) throw new Error('Unsupported 3Dmol ribbon runtime: expected one side-vector calculation')
  return scaled
}

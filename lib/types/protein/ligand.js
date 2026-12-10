/** Initial display settings for a newly discovered ligand. */
export const ligandDefaults = {
    visible: true, representation: 'ballstick', colorMode: 'carbon',
    color: '#4daf85', stickRadius: 0.22, sphereScale: 0.3,
};
/** Keep different chains and insertion codes independently editable.
 * @param residue - residue identity from the loaded structure.
 * @returns the compound key used by the viewer.
 */
export const ligandKey = (residue) => JSON.stringify([residue.chain, residue.resi, residue.icode, residue.resn]);
//# sourceMappingURL=ligand.js.map
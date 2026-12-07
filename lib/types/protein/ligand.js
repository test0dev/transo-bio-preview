export const ligandDefaults = {
    visible: true, representation: 'ballstick', colorMode: 'carbon',
    color: '#4daf85', stickRadius: 0.22, sphereScale: 0.3,
};
/** Keep different chains and insertion codes independently editable. */
export const ligandKey = ({ chain, resi, icode, resn }) => JSON.stringify([chain, resi, icode, resn]);
//# sourceMappingURL=ligand.js.map
import { pdbDetails, pdbInfo } from "./info.js";
/** Resolve the final filename extension without treating a gzip wrapper as coordinate data. */
export function proteinFormat(fileName) {
    const extension = fileName.split('.').at(-1)?.toLowerCase();
    if (extension === 'pdb' || extension === 'ent')
        return 'pdb';
    if (extension === 'cif' || extension === 'mmcif')
        return 'cif';
    if (extension === 'xml')
        return 'xml';
    return undefined;
}
/** Match protein XML without claiming unrelated XML files in the document registry. */
export function isPdbml(text) {
    if (!/<(?:[\w.-]+:)?datablock(?:\s|>)/u.test(text) || /<!DOCTYPE/iu.test(text))
        return false;
    const document = new DOMParser().parseFromString(text, 'application/xml');
    const root = document.documentElement;
    if (document.getElementsByTagNameNS('*', 'parsererror').length > 0 || root.localName !== 'datablock')
        return false;
    return /^https?:\/\/pdbml\.pdb\.org\/schema\/pdbx-/u.test(root.namespaceURI ?? '') || document.getElementsByTagNameNS('*', 'atom_siteCategory').length > 0;
}
/** CIF quotes close at a token boundary; semicolon text fields start in column one. */
function tokenize(text) {
    const tokens = [];
    let index = text.charCodeAt(0) === 0xfeff ? 1 : 0;
    while (index < text.length) {
        const character = text[index];
        if (/\s/u.test(character)) {
            index++;
            continue;
        }
        if (character === '#') {
            while (index < text.length && !/[\r\n]/u.test(text[index]))
                index++;
            continue;
        }
        if (character === ';' && (index === 0 || /[\r\n]/u.test(text[index - 1]))) {
            const start = ++index;
            while (index < text.length && !(text[index] === ';' && /[\r\n]/u.test(text[index - 1])))
                index++;
            if (index === text.length)
                throw new Error('Unterminated CIF text field');
            const value = text.slice(start, index).replace(/\r?\n$/u, '');
            index++;
            if (index < text.length && !/\s|#/u.test(text[index]))
                throw new Error('Invalid CIF text field terminator');
            tokens.push({ value, quoted: true });
            continue;
        }
        if (character === "'" || character === '"') {
            const start = ++index;
            while (index < text.length && !(text[index] === character && (index + 1 === text.length || /\s|#/u.test(text[index + 1]))))
                index++;
            if (index === text.length)
                throw new Error('Unterminated CIF quoted value');
            tokens.push({ value: text.slice(start, index), quoted: true });
            index++;
            continue;
        }
        const start = index;
        while (index < text.length && !/\s/u.test(text[index]))
            index++;
        tokens.push({ value: text.slice(start, index), quoted: false });
    }
    return tokens;
}
const tag = (value) => value.toLowerCase().replace('.', '_');
const control = (token) => !token.quoted && (/^_/u.test(token.value) || /^(?:data_|save_|loop_$|stop_$|global_$)/iu.test(token.value));
function readCif(text) {
    const tokens = tokenize(text);
    if (tokens[0]?.quoted !== false || !/^data_.+/iu.test(tokens[0].value))
        throw new Error('Missing CIF data block');
    const rows = [];
    const scalars = {};
    let title = '';
    let index = 1;
    while (index < tokens.length) {
        const token = tokens[index++];
        if (!token.quoted && /^data_/iu.test(token.value))
            break;
        if (!token.quoted && token.value.toLowerCase() === 'loop_') {
            const columns = [];
            while (tokens[index] && !tokens[index].quoted && tokens[index].value.startsWith('_'))
                columns.push(tag(tokens[index++].value));
            if (columns.length === 0 || new Set(columns).size !== columns.length)
                throw new Error('Invalid CIF loop columns');
            const values = [];
            while (tokens[index] && !control(tokens[index]))
                values.push(tokens[index++].value);
            if (values.length % columns.length !== 0)
                throw new Error('Incomplete CIF loop row');
            if (columns.some(column => column.startsWith('_atom_site_'))) {
                if (!columns.every(column => column.startsWith('_atom_site_')))
                    throw new Error('Mixed CIF atom categories');
                for (let offset = 0; offset < values.length; offset += columns.length) {
                    rows.push(Object.fromEntries(columns.map((column, columnIndex) => [column.slice('_atom_site_'.length), values[offset + columnIndex]])));
                }
            }
            if (tokens[index]?.value.toLowerCase() === 'stop_' && !tokens[index].quoted)
                index++;
        }
        else if (!token.quoted && token.value.startsWith('_')) {
            const value = tokens[index++];
            if (!value || control(value))
                throw new Error('Missing CIF field value');
            const name = tag(token.value);
            if (name === '_struct_title')
                title = value.value.trim();
            if (name.startsWith('_atom_site_'))
                scalars[name.slice('_atom_site_'.length)] = value.value;
        }
        else {
            throw new Error('Unexpected CIF token');
        }
    }
    if (Object.keys(scalars).length > 0)
        rows.push(scalars);
    return { rows, title };
}
function readXml(text) {
    if (/<!DOCTYPE/iu.test(text))
        throw new Error('PDBML document types are unsupported');
    const document = new DOMParser().parseFromString(text, 'application/xml');
    if (document.getElementsByTagName('parsererror').length > 0 || document.getElementsByTagNameNS('*', 'parsererror').length > 0 || document.documentElement.localName !== 'datablock')
        throw new Error('Invalid PDBML document');
    const rows = Array.from(document.getElementsByTagNameNS('*', 'atom_site')).map(element => {
        const row = {};
        for (const child of Array.from(element.children))
            row[child.localName.toLowerCase()] = child.textContent?.trim() ?? '';
        return row;
    });
    const structure = document.getElementsByTagNameNS('*', 'struct')[0];
    const title = Array.from(structure?.children ?? []).find(element => element.localName === 'title')?.textContent?.trim() ?? '';
    return { rows, title };
}
function present(value) { return value !== undefined && value !== '' && value !== '.' && value !== '?'; }
const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/iu;
function coordinate(value) {
    if (value === undefined || !numeric.test(value) || !Number.isFinite(Number(value)))
        throw new Error('Invalid atomic coordinate');
    return Number(value);
}
/** Restrict generated values to identifiers the pinned renderer can read without changing their meaning. */
function cifIdentifier(value) {
    if (/[\s#"]/u.test(value))
        throw new Error('Unsupported coordinate identifier');
    return value.includes("'") || /^[;_$]/u.test(value) ? `"${value}"` : value;
}
function normalize({ rows, title }) {
    const firstModel = rows[0] && (present(rows[0].pdbx_pdb_model_num) ? rows[0].pdbx_pdb_model_num : '1');
    const chains = new Set();
    const ligands = new Map();
    const insertionCodes = [];
    const coordinates = [];
    let protein = false;
    for (const row of rows) {
        const model = present(row.pdbx_pdb_model_num) ? row.pdbx_pdb_model_num : '1';
        if (model !== firstModel || (present(row.label_alt_id) && row.label_alt_id !== 'A'))
            continue;
        const kind = row.group_pdb ?? 'HETATM';
        if (kind !== 'ATOM' && kind !== 'HETATM')
            continue;
        const atom = present(row.auth_atom_id) ? row.auth_atom_id : row.label_atom_id;
        const resn = present(row.auth_comp_id) ? row.auth_comp_id : row.label_comp_id;
        const chain = present(row.auth_asym_id) ? row.auth_asym_id : present(row.label_asym_id) ? row.label_asym_id : '';
        const sequence = present(row.auth_seq_id) ? row.auth_seq_id : row.label_seq_id;
        if (!present(atom) || !present(resn) || !present(row.type_symbol) || sequence === undefined || !/^[+-]?\d+$/u.test(sequence) || !Number.isSafeInteger(Number(sequence)))
            throw new Error('Invalid atom identity');
        const resi = Number(sequence);
        const icode = present(row.pdbx_pdb_ins_code) ? row.pdbx_pdb_ins_code : '';
        const xyz = [coordinate(row.cartn_x), coordinate(row.cartn_y), coordinate(row.cartn_z)];
        const b = present(row.b_iso_or_equiv) ? coordinate(row.b_iso_or_equiv) : 0;
        coordinates.push([coordinates.length + 1, kind, cifIdentifier(atom), cifIdentifier(resn), cifIdentifier(chain || '.'), resi, cifIdentifier(chain || '.'), ...xyz, cifIdentifier(row.type_symbol), b].join(' '));
        insertionCodes.push(icode);
        chains.add(chain);
        if (kind === 'ATOM')
            protein = true;
        if (kind === 'HETATM' && !['HOH', 'WAT', 'DOD'].includes(resn)) {
            const key = JSON.stringify([chain, resi, icode, resn]);
            const ligand = ligands.get(key);
            if (ligand)
                ligand.atoms++;
            else
                ligands.set(key, { chain, resi, resn, icode, atoms: 1 });
        }
    }
    if (coordinates.length === 0)
        throw new Error('No atomic coordinates found');
    const fields = ['id', 'group_PDB', 'auth_atom_id', 'auth_comp_id', 'auth_asym_id', 'auth_seq_id', 'label_asym_id', 'Cartn_x', 'Cartn_y', 'Cartn_z', 'type_symbol', 'B_iso_or_equiv'];
    return {
        format: 'cif',
        text: `data_preview\nloop_\n${fields.map(field => `_atom_site.${field}`).join('\n')}\n${coordinates.join('\n')}\n#\n`,
        info: { atoms: coordinates.length, protein },
        details: { title, chains: [...chains], ligands: [...ligands.values()].sort((left, right) => right.atoms - left.atoms) },
        insertionCodes,
    };
}
/** Prepare first-model coordinate previews while preserving PDB's existing editor and parser contract. */
export function prepareProtein(text, fileName) {
    const format = proteinFormat(fileName);
    if (format === 'pdb')
        return { format, text, info: pdbInfo(text), details: pdbDetails(text) };
    if (format === 'cif')
        return normalize(readCif(text));
    if (format === 'xml')
        return normalize(readXml(text));
    throw new Error('Unsupported protein file format');
}
//# sourceMappingURL=formats.js.map
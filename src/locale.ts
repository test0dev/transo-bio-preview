/** English labels shared by standalone examples and the DSH adapter. */
export const en = {
  moleculeTitle: 'Molecules', proteinTitle: 'Protein structure',
  molecule: 'Molecule', table: 'Table', grid: 'Grid', structureColumn: 'Structure column', structures: 'Structures', columns: 'columns', none: 'None', header: 'First row is header',
  attributes: 'Grid attributes', empty: 'The CSV file is empty.', invalid: 'The CSV file is malformed.',
  tooLarge: 'The CSV file exceeds the supported limit.', noStructure: 'No structure column found.',
  runtimeError: 'Unable to load the molecule renderer.', invalidSmiles: 'Invalid structure', emptySmiles: 'Empty structure', loading: 'Loading structure…',
  previous: 'Previous', next: 'Next', page: 'Page', file: 'File', protein: 'Protein',
  cartoon: 'Cartoon', stick: 'Stick', sphere: 'Sphere', reset: 'Reset view', atoms: 'Atoms',
  invalidProtein: 'No valid atoms found.', graphicsError: 'Unable to initialize the structure viewer.',
  structureChoice: 'Structure', interactions: 'Ligand interactions', originalRecords: 'Original CSV records; interaction labels are supplied by the file.', allRecords: 'Show all records',
  ligand: 'Ligand', highlightLigand: 'Highlight ligand', pocketResidues: 'CSV pocket residues', nearbyResidues: 'Nearby residues (5 Å)', surface: 'Surface', spin: 'Spin', focusLigand: 'Focus ligand', savePng: 'Save PNG',
  chains: 'Chains', blankChain: 'Unnamed chain', noLigand: 'No non-water ligand found.', gestures: 'Drag to rotate · Scroll to zoom · Right-drag to pan',
  structureError: 'Unable to load the public structure. Check your connection and retry.', retry: 'Retry', exportError: 'Unable to save the image. Try again.',
  chooseFile: 'Choose local file', download: 'Download original', examples: 'Examples', molecules: 'Molecules', fileError: 'Unable to open file.',
} as const
/** Complete viewer labels supplied by the owning locale service or example root. */
export type BioExplorerLabels = { readonly [K in keyof typeof en]: string }
/** Chinese viewer labels. */
export const zh: BioExplorerLabels = {
  moleculeTitle: '分子', proteinTitle: '蛋白质结构',
  molecule: '分子', table: '表格', grid: '网格', structureColumn: '结构列', structures: '结构', columns: '列', none: '无', header: '首行是表头',
  attributes: '网格属性', empty: 'CSV 文件为空。', invalid: 'CSV 文件格式错误。',
  tooLarge: 'CSV 文件超出支持的限制。', noStructure: '未找到结构列。',
  runtimeError: '无法加载分子绘图器。', invalidSmiles: '结构无效', emptySmiles: '结构为空', loading: '正在加载结构…',
  previous: '上一页', next: '下一页', page: '页', file: '文件', protein: '蛋白质',
  cartoon: '卡通', stick: '棒状', sphere: '球状', reset: '重置视角', atoms: '原子数',
  invalidProtein: '未找到有效原子。', graphicsError: '无法初始化结构查看器。',
  structureChoice: '结构', interactions: '配体相互作用', originalRecords: '原始 CSV 记录；相互作用分类来自文件', allRecords: '显示全部记录',
  ligand: '配体', highlightLigand: '高亮配体', pocketResidues: 'CSV 口袋残基', nearbyResidues: '邻近残基（5 Å）', surface: '表面', spin: '自旋', focusLigand: '聚焦配体', savePng: '保存 PNG',
  chains: '链', blankChain: '未命名链', noLigand: '未找到非水配体', gestures: '拖拽旋转 · 滚轮缩放 · 右键拖拽平移',
  structureError: '无法加载公共结构，请检查网络后重试', retry: '重试', exportError: '无法保存图片，请重试',
  chooseFile: '选择本地文件', download: '下载原文件', examples: '示例', molecules: '分子', fileError: '无法打开文件。',
}

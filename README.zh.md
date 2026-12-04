---
description: "为 dsh profile 提供本地 CSV 分子与蛋白结构预览。"
kind: "package-bundle"
---

# Transo Bio Preview

[English](README.md) | 中文

## 概述

为 Transo 提供本地 CSV 分子及蛋白结构预览。独立示例和 DSH 适配器共用 React 查看器；CSV 内容留在本地；识别到相互作用表时，仅向 RCSB 请求公开 PDB 编号对应的结构。DSH 适配器使用现有已授权文档预览提供的字节。

安装包附有 [Orca 和 3Dmol.js 的第三方许可声明](licenses/THIRD_PARTY_NOTICES.txt)。

## 目录

- [React 模块](#react-modules)
- [文件预览](#file-previews)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)
- [开发备注](#dev-note)

<a id="react-modules"></a>
## React 模块

从 `@transo/transo-bio-preview/csv` 导入 `MoleculeTable`、`parseCsv`、`hasSmilesColumn`、`CsvResult`、`interactionStructures`、`loadPublicStructure`、`StructureLoader`、`en`、`zh` 和 `BioPreviewLabels`。从 `@transo/transo-bio-preview/pdb` 导入 `ProteinViewer`、`ProteinEditor`、`ProteinDraft`、`pdbInfo`、`pdbDetails`、`PocketResidue`、`PdbLigand`、`en`、`zh` 和 `BioPreviewLabels`。两个查看器都接收完整 `text`、原始 `fileName` 和 `labels`；`MoleculeTable` 还可传入 `loadStructure(accession, signal)` 回调提供离线坐标，`ProteinViewer` 可传入相互作用 CSV 的精确 `pocketResidues`；可使用 `en`、`zh` 或完整的 `BioPreviewLabels`。两个模块均为普通 ESM；CSV 模块按需导入独立 PDB 模块展示相互作用结构，与消费应用共享 React 18 或 19，并携带各自的本地图形资源和样式。样式优先使用宿主 DSH token，缺少 token 时使用示例配色。模块无需 Cordis；可选的 Cordis peer 仅供 DSH 适配器使用。

```tsx
import { MoleculeTable, en } from '@transo/transo-bio-preview/csv'
import { ProteinViewer } from '@transo/transo-bio-preview/pdb'

function Previews({ csvText, pdbText }: { csvText: string; pdbText: string }) {
  // The canvas and PNG use #f8f8f8 when bgColor is omitted.
  return <>
    <MoleculeTable text={csvText} fileName="molecules.csv" labels={en} />
    <ProteinViewer text={pdbText} fileName="protein.pdb" labels={en} bgColor="#eef4ff" />
  </>
}
```

<a id="file-previews"></a>
## 文件预览

CSV 将表头去除首尾空白并转为小写，然后识别所有匹配 `/(^|[_\s-])smiles$/` 的列，例如 `SMILES`、`canonical_smiles`、`input smiles` 和 `product-SMILES`。默认选中全部匹配列。表格的结构菜单可逐项多选任意 CSV 列；选中单元格显示结构图或无效／空结构提示，并通过 title 和无障碍标签保留原文，取消选择后恢复原始数据。全部取消后显示纯数据表并隐藏模式控件。网格使用独立的全列单选；修改表格选择会清除网格覆盖值，并默认使用 CSV 顺序中的第一个已选列。网格标题优先使用 ID 或名称列，否则显示行号。字段和行顺序保持不变。表格和网格每页显示 50 行，网格可选择显示字段。CSV 限制为 25 MiB、100,000 数据行及 256 列；超限或格式错误会提示，不会截断。超过 4,096 字符的结构标为无效。普通 CSV 保留 DSH 的 Excel 预览。

相互作用 CSV 必须明确包含 `structure`、`chain`、`residue`、`interaction`、`atom_pair` 和 `distance_A` 表头（不区分大小写并去除首尾空白），且至少一个结构值以四字符公开 PDB 编号开头。默认从 `https://files.rcsb.org/download/{ID}.pdb` 自动加载第一个结构；切换结构会取消前次请求，并筛选原始记录，不改写字段。显示全部记录包含未识别结构的行。两种记录视图均每页显示 50 条。下载只传递编号，不携带凭据，不上传 CSV 单元格。下载失败或坐标无效时保留表格并提供重试。`loadStructure` 可替代下载，必须遵守传入的取消信号。

结构预览支持以下未压缩的坐标格式。

| 扩展名 | 内容 | 预览 | 编辑 |
| --- | --- | --- | --- |
| `.pdb`、`.ent` | PDB 坐标 | 三维结构及配体控件 | 现有 PDB 原子表与原文编辑器 |
| `.cif`、`.mmcif` | 含 `_atom_site` 记录的 PDBx/mmCIF 坐标 | 只读三维结构及配体控件 | 待实现 |
| `.xml` | 含 `atom_site` 记录的 PDBML 坐标 | 只读三维结构及配体控件 | 待实现 |

CIF/mmCIF 和 PDBML 预览使用第一个坐标模型，以及替代位置标记为空或 `A` 的原子，保留旋转、自旋及配体外观控件。这些格式不经过转换写回，原文件下载保留输入文件。通用 XML 和仅含结构因子的 CIF 不提供坐标预览。Gzip 文件需要先解压再打开；查看器不会自动解压 `.gz`。

PDB 查看器显示原子数、标题、链及非水 HETATM 配体选项。蛋白坐标默认按二级结构着色的 Ribbon，其他结构默认棒状。默认选择原子最多的非水 HETATM 残基，不推断其生物学作用。配体默认以绿色碳原子的球棍模型显示。可直接点击画布中的配体，或从下拉列表选择，然后在“配体外观”面板中切换棒状／球棍／球状、显示或隐藏、按元素／自定义碳原子／单色配色，并调整键棒半径和原子球大小。每个配体按链、残基编号、插入码及名称分别保存当前页面的外观设置；切换配体或编辑坐标时保留，打开新文件时重置。PNG 包含当前外观，外观设置不改写 PDB。口袋展示 CSV 中精确的链、残基名称、编号及插入码；独立 PDB 则将 5 Å 内的残基标为几何邻近，不计算相互作用分类。卡通、棒状、球状标签页共用一个画布并保留当前视角。其他控件包括口袋标签、透明蛋白表面、自旋、聚焦配体、重置视角及 PNG 下载。RDKit 与 3Dmol 在本地运行，图形画布位于沙箱 iframe。RDKit 通过 `instantiateWasm` 编译随包携带的 WASM，不请求远程资源。每个分子查看器拥有独立运行时和有界 SVG 缓存。重置恢复初始旋转、中心及缩放。

DSH 中可写的工作区 `.pdb` 和 `.ent` 在模型下方默认打开原子表标签页。切换到 PDB 原文可使用全宽滚动编辑区。每次切换会短暂显示加载指示，再打开所选视图并保留当前草稿和原子表页码。原子表每页显示 50 个原子。按 Enter 或离开单元格可修改 X/Y/Z、占有率或 B 因子，其余 PDB 列和记录保持不变。原文的全部原子坐标可解析且至少保留一个原子时，表格和模型随之更新。原文无效时仍显示最近一次有效模型。有效修改自动写回原文件；冲突或保存失败时保留草稿。工作区外文件或会话策略不允许写入时仍可预览。

`.md` 和 `.markdown` 用 Tiptap Markdown 编辑器打开，读取完整文件，可以编辑，并排在内置 Markdown 渲染器之前。查看器菜单仍可切回内置渲染器。卸载本插件后，内置渲染器恢复为该扩展名的打开方式。

点击编辑器的图片按钮可直接选择文件，将图片嵌入光标所在位置。

独立示例需要 Node.js，在仓库根目录运行以下命令。

```sh
pnpm --dir examples install
pnpm dev
```

访问 Vite 服务的 `/examples`、`/examples/molecules/atorvastatin`、`/examples/protein`、`/examples/protein/urat1` 或 `/examples/interactions/urat1`。格式示例 `/examples/protein/formats/pdb`、`/examples/protein/formats/ent`、`/examples/protein/formats/cif`、`/examples/protein/formats/mmcif` 和 `/examples/protein/formats/xml` 使用 3VW9 坐标。URAT1 相互作用路径通过 `loadStructure` 使用随包携带的 9IRX／9IRW 坐标，切换和图形展示无需访问 RCSB；其他相互作用文件使用公共解析器。文件选择器读取本地 CSV 及上表所列坐标格式，原文件下载仍可用。PDB 修改留在当前页面，**下载修改后的 PDB** 可导出最近一次有效草稿的副本。`pnpm test` 运行源码测试，`pnpm run build` 构建示例。这两个命令均无需 Harness 检出目录或已构建的 DSH 产物。示例通过本地 Vite alias 将公开模块名解析到源码文件。

在 `examples/` 运行 `pnpm test`，查看器源码测试会重放 `tests/expected/` 内的中英文可见文本 fixture，覆盖表格／网格输出、结构列选择、无效和空结构，以及 PDB 控件和无效文件提示；分子组件 fixture 使用测试替身。独立的真实 RDKit 测试使用随包 WASM 绘制给定的 atorvastatin SMILES，无需网络。分页测试覆盖表格和网格的 101 条记录。这些 fixture 不验证 WebGL 渲染。

在 `examples/` 下运行 `pnpm run typecheck`，可检查示例应用、它导入的查看器源码和独立测试，且不会生成文件。在 Harness 工作区中，从子模块根目录运行 `pnpm run typecheck`，可编译本包及其 TypeScript 项目引用。

DSH 集成测试在 Harness 仓库根目录运行 `pnpm exec vitest run packages/biotech/transo-bio-preview/tests/dsh/loader-composition.client.spec.tsx`。测试通过 Loader 加载专用 `cordis.yml`，覆盖预览选择、实际渲染和插件卸载；独立示例的 `pnpm test` 排除此 DSH 专用目录。

构建 DSH 客户端产物后，在 Harness 根目录运行 `node packages/biotech/transo-bio-preview/tests/artifacts/client-bundle.mjs`，检查入口和懒加载查看器工厂能否通过模块表 require API 加载。这项检查使用构建后的 `lib/` 文件，与源码测试分开。运行 `node packages/biotech/transo-bio-preview/tests/artifacts/public-exports.mjs`，可通过包导出表导入两个公开 ESM 模块，解析样例，并使用消费方 React 实例渲染。

URAT1 CSV 包含 [Biomni 任务](https://biomni.phylo.bio/projects/proj_0d385645ed/tasks/sess_00f8b7474e09)中的 38 条原始相互作用记录，独立 HTML 查看器提供布局参考。随包携带的 [9IRX](https://files.rcsb.org/download/9IRX.pdb) 和 [9IRW](https://files.rcsb.org/download/9IRW.pdb) 坐标分别包含 R75 A601（22 个原子）和 URC A701（12 个原子）。

分子 CSV 示例是从 [Biomni 任务](https://biomni.phylo.bio/projects/proj_0d385645ed/tasks/sess_ae65e6e8b7d2)下载的原始 `atorvastatin_analog_designs.csv`，包含 21 条记录和 17 列。PDB 示例为 [1UBQ](https://www.rcsb.org/structure/1UBQ)，下载自 [RCSB PDB](https://files.rcsb.org/download/1UBQ.pdb)。格式示例使用 [3VW9](https://www.rcsb.org/structure/3VW9)；XML 示例从提供的压缩包解压得到，并保留压缩原件。这一示例准备步骤不代表查看器支持自动解压。

## Model Experience

### 文件预览

#### 模型可见内容

`@transo/transo-bio-preview` 文档预览不增加工具、提示词或 Session 事件。文件内容仅向用户展示；既有附件与文件工具保持原有行为。

#### Token 影响

查看器不增加模型输入 token。

#### KV Cache 影响

切换展示模式或结构不改变模型提示词前缀。

## Known Limitations and Deferred Work

- DSH CSV 预览需要可识别的 SMILES 表头，或包含公开 PDB 编号的明确相互作用 schema，不从任意单元格推断化学结构。独立 CSV 查看器在无匹配表头时显示纯数据表，允许手动选择结构列。未提供本地坐标加载器时，公共结构需要网络访问。CSV 查看器只展示已有数据，不提供属性预测、编辑或科学验证。PDB 编辑检查坐标字段，不验证化学性质，也不改写原子引用。
- 蛋白结构图形需要浏览器 WebGL。初始化失败时丢弃失败画布并显示本地化提示；恢复图形支持后可重新打开文件。分子运行时失败时保留原始单元格并显示提示，可重新打开文件重试。
- TODO：BinaryCIF（`.bcif`）、结构因子展示、自动解压 gzip（`.gz`），以及 PDB（`.pdb`／`.ent`）以外格式的编辑或写回留待后续。`.cif` 扩展名本身不保证含原子坐标；结构因子 CIF 不提供坐标预览。
- TODO：PDF 预览、其他未支持的结构格式和后端处理仍留待后续。

<a id="dev-note"></a>
### 开发备注

无。

// @vitest-environment jsdom
/** The public Markdown editor loads a complete file and reports edits as Markdown. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import type { Editor } from '@tiptap/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { markdownImageSource } from '../src/client/markdown-images.ts'
import { en } from '../src/locale.ts'
import { MarkdownEditor, type MarkdownDraft } from '../src/markdown/MarkdownEditor.tsx'

const FULL_COVERAGE_MD = readFileSync(join(import.meta.dirname, '../examples/public/samples/full-markdown-coverage.md'), 'utf8')

const CRAMBIN_REPORT_MD = `# PDB 1CRN（Crambin）结构条目总结

**条目标题**：WATER STRUCTURE OF A HYDROPHOBIC PROTEIN AT ATOMIC RESOLUTION. PENTAGON RINGS OF WATER MOLECULES IN CRYSTALS OF CRAMBIN

## 一、条目事实

| 项目 | 内容 |
|---|---|
| PDB ID / 分类 | 1CRN；PLANT PROTEIN |
| 实验方法 | X 射线衍射（X-RAY DIFFRACTION） |
| 分辨率 | 1.50 Å |
| 分子名称 | Crambin（植物种子疏水蛋白） |
| 来源物种 | *Crambe hispanica* subsp. *abyssinica*（NCBI TaxID 3721）；菌株/亚种标注：subsp. abyssinica |
| 链 / 实体 | 1 条蛋白链（A）；1 个聚合物实体；生物学装配为单体 |
| 分子量 | 4.74 kDa（蛋白部分） |
| 空间群 | P 1 2₁ 1（No. 4），Z = 2 |
| 晶胞参数 | a = 40.96 Å，b = 18.65 Å，c = 22.52 Å；α = γ = 90.00°，β = 90.77° |
| 溶剂含量 / Matthews 系数 | 32.16 % / 1.81 Å³·Da⁻¹ |
| 沉积日期 | 1981-04-30 |
| 首次释放 | 1981-07-28（最新修订 2024-10-30，版本 1.5） |
| 条目作者 | W. A. Hendrickson，M. M. Teeter |
| 主要文献 | Teeter MM. *Water structure of a hydrophobic protein at atomic resolution: pentagon rings of water molecules in crystals of crambin.* **Proc Natl Acad Sci USA** 1984;81(19):6014–6018. DOI: 10.1073/pnas.81.19.6014；PMID: 16593516 |
| 相关文献 | Hendrickson WA & Teeter MM. *Structure of the hydrophobic protein crambin determined directly from the anomalous scattering of sulphur.* **Nature** 1981;290:107.；Teeter MM & Hendrickson WA. *Highly ordered crystals of the plant seed protein crambin.* **J Mol Biol** 1979;127:219. |
| R 因子 | 未知（坐标文件与 RCSB 记录中 work/free R 均为空，该早期条目不提供） |

## 二、坐标构成

| 项目 | 数值 |
|---|---|
| 氨基酸残基 | 46（Thr1–Asn46，全部建模，无缺失残基，含 C 端 OXT） |
| 链数 | 1（A） |
| 原子总数 | 327（全部为蛋白原子；无氢原子） |
| 水分子 / 溶剂原子 | 0 |
| 配体、离子等非聚合物实体 | 0（无 HETATM 记录） |
| 非标准残基 / 修饰 | 无（SEQRES 46 个残基均为标准氨基酸） |
| 二硫键 | 3 对：Cys3–Cys40、Cys4–Cys32、Cys16–Cys26 |
| 二级结构标注 | 2 段螺旋（Ile7–Pro19、Glu23–Thr30）与 1 个 β 折叠（Thr1–Cys4 对 Cys32–Ile35） |

## 三、简短解读

Crambin 是来自埃塞俄比亚芥（*Crambe hispanica* subsp. *abyssinica*）种子的 46 残基小型疏水蛋白，含 3 对二硫键。

## 四、数据来源与文件

- 结构数据：RCSB PDB 条目 **1CRN**（https://www.rcsb.org/structure/1CRN），坐标文件 https://files.rcsb.org/download/1CRN.pdb
- 本地文件：\`/Users/fv/transo_work/tmp/dd0/1CRN.pdb\`，49,491 字节
`

afterEach(() => { cleanup() })

describe('Markdown editor', () => {
  it('renders the complete Markdown file and the document toolbar', () => {
    const view = render(<MarkdownEditor text={'# Safety\n\nExperimental status'} fileName="notes.md" labels={en} edit={vi.fn()} />)
    expect(view.getByRole('heading', { name: 'Safety' })).toBeDefined()
    expect(view.getByRole('button', { name: 'Heading 1' })).toBeDefined()
    expect(view.getByRole('button', { name: 'Bold' })).toBeDefined()
    expect(view.getByRole('button', { name: 'Add image' })).toBeDefined()
    expect(view.getByRole('toolbar')).toBeDefined()
  })

  it('reports a blockquote change as Markdown', () => {
    const edit = vi.fn()
    const view = render(<MarkdownEditor text="Body" fileName="notes.md" labels={en} edit={edit} />)
    fireEvent.click(view.getByRole('button', { name: 'Blockquote' }))
    expect(edit).toHaveBeenCalled()
    expect(String(edit.mock.calls.at(-1)?.[0])).toContain('> ')
    expect(edit.mock.calls.at(-1)?.[1]).toBe(true)
  })

  it('resolves local images when file metadata arrives without replacing the editor or its edits', async () => {
    const text = '# Report\n\nA local image.\n\n![Local figure](figures/local%20image.png)'
    const edit = vi.fn()
    const view = render(<MarkdownEditor text={text} fileName="report.md" labels={en} edit={edit}
      resolveImage={source => markdownImageSource('transo-app://app/', undefined, source)} />)
    const editor = view.container.querySelector('.tiptap')
    const image = await view.findByRole('img', { name: 'Local figure' })
    expect(image.getAttribute('src')).toBeNull()

    const instance = (editor as HTMLElement & { editor: Editor }).editor
    act(() => { instance.commands.toggleBlockquote() })
    const edited = String(edit.mock.calls.at(-1)?.[0])
    expect(edited).toContain('> ')
    expect(edited).toContain('![Local figure](figures/local%20image.png)')
    expect(edited).not.toContain('api/file')
    const editedText = editor!.textContent
    edit.mockClear()

    view.rerender(<MarkdownEditor text={text} fileName="report.md" labels={en} edit={edit}
      resolveImage={source => markdownImageSource('transo-app://app/', '/workspace/docs/report.md', source)} />)
    await waitFor(() => expect(image.getAttribute('src')).toBe(
      'transo-app://app/api/file?path=%2Fworkspace%2Fdocs%2Ffigures%2Flocal%20image.png',
    ))
    expect(view.container.querySelector('.tiptap')).toBe(editor)
    expect(editor!.querySelector('blockquote')).not.toBeNull()
    expect(editor!.textContent).toBe(editedText)
    expect(edit).not.toHaveBeenCalled()
    act(() => { instance.commands.toggleBlockquote() })
    expect(String(edit.mock.calls.at(-1)?.[0])).toContain('![Local figure](figures/local%20image.png)')
    expect(String(edit.mock.calls.at(-1)?.[0])).not.toContain('api/file')
  })

  it('renders remote, embedded and standalone images with their authored URLs', async () => {
    const embedded = 'data:image/png;base64,iVBORw0KGgo='
    const text = `![Remote](https://example.com/figure.png)\n\n![Embedded](${embedded})\n\n![Standalone](./figure.png)`
    const view = render(<MarkdownEditor text={text} fileName="notes.md" labels={en} edit={vi.fn()} />)
    expect((await view.findByRole('img', { name: 'Remote' })).getAttribute('src')).toBe('https://example.com/figure.png')
    expect(view.getByRole('img', { name: 'Embedded' }).getAttribute('src')).toBe(embedded)
    expect(view.getByRole('img', { name: 'Standalone' }).getAttribute('src')).toBe('./figure.png')
  })

  it('resolves schema-rendered images when React node views detach and keeps the authored Markdown', async () => {
    const source = 'figures/local%20image.png'
    const text = `# Report\n\n![Local figure](${source})`
    const expected = 'dsh-app://app/api/file?path=%2Fworkspace%2Fdocs%2Ffigures%2Flocal%20image.png'
    const view = render(<MarkdownEditor text={text} fileName="report.md" labels={en} edit={vi.fn()}
      resolveImage={value => markdownImageSource('dsh-app://app/', '/workspace/docs/report.md', value)} />)
    await view.findByRole('img', { name: 'Local figure' })
    const element = view.container.querySelector('.tiptap') as HTMLElement & { editor: Editor }
    const editor = element.editor
    const html = document.createElement('div')
    html.innerHTML = editor.getHTML()
    expect(html.querySelector('img')?.getAttribute('src')).toBe(expected)

    // EditorContent clears React node views while detaching, so ProseMirror renders the schema directly.
    act(() => { editor.view.setProps({ nodeViews: {} }) })
    expect(element.querySelector('img')?.getAttribute('src')).toBe(expected)
    expect(editor.getJSON().content?.find(node => node.type === 'image')?.attrs?.src).toBe(source)
    expect(editor.getMarkdown()).toContain(`![Local figure](${source})`)
    expect(editor.getMarkdown()).not.toContain('api/file')
  })

  it('keeps the document read-only when the host provides no editing callback', async () => {
    const view = render(<MarkdownEditor text="# Read only" fileName="notes.md" labels={en} />)
    await view.findByRole('heading', { name: 'Read only' })
    expect(view.container.querySelector('.tiptap')?.getAttribute('contenteditable')).toBe('false')
    expect((view.getByRole('button', { name: 'Body text' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('renders both GFM tables and all sections of the 1CRN report without dropping content on edit', () => {
    const edit = vi.fn()
    const view = render(<MarkdownEditor text={CRAMBIN_REPORT_MD} fileName="1CRN_结构总结报告.md" labels={en} edit={edit} />)
    const root = view.container.querySelector('.tiptap') as HTMLElement & { editor: Editor }
    expect(root).not.toBeNull()

    const tables = root.querySelectorAll('table')
    expect(tables).toHaveLength(2)
    // Entry facts table: 1 header row + 16 data rows; coordinate summary table: 1 header row + 8 data rows.
    expect(tables[0]!.querySelectorAll('tr')).toHaveLength(17)
    expect(tables[1]!.querySelectorAll('tr')).toHaveLength(9)
    expect(root.textContent).toContain('1CRN；PLANT PROTEIN')
    expect(root.textContent).toContain('P 1 2₁ 1（No. 4），Z = 2')
    expect(root.textContent).toContain('32.16 % / 1.81 Å³·Da⁻¹')
    expect(root.textContent).toContain('327（全部为蛋白原子；无氢原子）')
    expect(root.textContent).toContain('Cys3–Cys40、Cys4–Cys32、Cys16–Cys26')
    expect(root.textContent).toContain('https://www.rcsb.org/structure/1CRN')
    expect(root.querySelector('a[href="https://files.rcsb.org/download/1CRN.pdb"]')).not.toBeNull()

    act(() => { root.editor.commands.insertContentAt(root.editor.state.doc.content.size, { type: 'paragraph', content: [{ type: 'text', text: '追加备注' }] }) })
    expect(edit).toHaveBeenCalled()
    const saved = String(edit.mock.calls.at(-1)?.[0])
    expect(saved).toContain('| 项目')
    expect(saved).toContain('1CRN；PLANT PROTEIN')
    expect(saved).toContain('327（全部为蛋白原子；无氢原子）')
    expect(saved).toContain('追加备注')
  })

  it('renders the full-coverage Markdown document (tables, KaTeX math, marks, lists, code, images) and round-trips cleanly', async () => {
    const edit = vi.fn()
    const view = render(<MarkdownEditor text={FULL_COVERAGE_MD} fileName="full-markdown-coverage.md" labels={en} edit={edit} />)
    const root = view.container.querySelector('.tiptap') as HTMLElement & { editor: Editor }
    expect(root).not.toBeNull()

    // Headings H1–H6
    for (let level = 1; level <= 6; level++) {
      expect(root.querySelector(`h${level}`), `h${level}`).not.toBeNull()
    }

    // Inline formatting marks & links
    expect(root.querySelector('strong')).not.toBeNull()
    expect(root.querySelector('em')).not.toBeNull()
    expect(root.querySelector('s')).not.toBeNull()
    expect(root.querySelector('mark')).not.toBeNull()
    expect(root.querySelector('sub')?.textContent).toBe('2')
    expect(root.querySelector('sup')?.textContent).toBe('2+')
    expect(root.querySelector('a[href="https://www.rcsb.org/structure/1CRN"]')).not.toBeNull()
    expect(root.querySelector('a[href="https://files.rcsb.org/download/1CRN.pdb"]')).not.toBeNull()

    // Currency literals must stay plain text, never parsed as LaTeX math
    expect(root.textContent).toContain('$100 至 $250')
    expect(root.textContent).toContain('$12.50')
    const inlineMathNodes = [...root.querySelectorAll('[data-type="inline-math"]')]
    expect(inlineMathNodes.some(node => node.getAttribute('data-latex')?.includes('100'))).toBe(false)

    // GFM tables (including column alignments, code with pipe, and inline math in cells)
    const tables = root.querySelectorAll('table')
    expect(tables).toHaveLength(2)
    expect(tables[0]!.textContent).toContain("chain == 'A' | bfactor < 20")
    const alignedHeaders = [...tables[1]!.querySelectorAll('th')]
    expect(alignedHeaders.map(cell => cell.style.textAlign)).toEqual(['left', 'center', 'right', 'right', 'center'])
    expect(tables[1]!.querySelectorAll('[data-type="inline-math"] .katex').length).toBeGreaterThanOrEqual(4)

    // KaTeX inline & block math (both $ / $$ and \( \) / \[ \])
    expect(inlineMathNodes.length).toBeGreaterThanOrEqual(8)
    for (const node of inlineMathNodes) {
      expect(node.querySelector('.katex')).not.toBeNull()
    }
    const blockMathNodes = [...root.querySelectorAll('[data-type="block-math"]')]
    expect(blockMathNodes).toHaveLength(4)
    for (const node of blockMathNodes) {
      expect(node.querySelector('.katex-display')).not.toBeNull()
    }

    // Lists, task lists, nested blockquotes, code blocks, horizontal rule, images
    expect(root.querySelectorAll('ul[data-type="taskList"] input[type="checkbox"]').length).toBeGreaterThanOrEqual(5)
    expect(root.querySelector('ol')).not.toBeNull()
    expect(root.querySelector('blockquote blockquote')).not.toBeNull()
    expect(root.querySelector('pre code.language-python')).not.toBeNull()
    expect(root.querySelector('pre code.language-json')).not.toBeNull()
    expect(root.querySelector('pre code.language-bash')).not.toBeNull()
    expect(root.querySelector('hr')).not.toBeNull()
    expect((await view.findByRole('img', { name: 'Embedded SVG badge' })).getAttribute('src')).toContain('data:image/svg+xml;base64,')
    expect(view.getByRole('img', { name: 'Local relative figure' }).getAttribute('src')).toBe('figures/crambin-water-pentagon.png')

    // Round-trip serialization preserves tables, alignments, LaTeX, and sub/sup tags
    const serialized = root.editor.getMarkdown()
    expect(serialized).toContain('1CRN；PLANT PROTEIN')
    expect(serialized).toMatch(/---+:/u)
    expect(serialized).toMatch(/:---+:/u)
    expect(serialized).toContain('$\\Delta G^\\circ = \\Delta H^\\circ - T\\Delta S^\\circ = -RT \\ln K_d$')
    expect(serialized).toContain('$$\nF(\\mathbf{h})')
    expect(serialized).toContain('$$\nV_M = \\frac{V_{\\text{cell}}}{Z \\cdot M_w}\n$$')
    expect(serialized).toContain('$$\nP(\\theta \\mid D) = \\frac{P(D \\mid \\theta) P(\\theta)}{P(D)}\n$$')
    expect(serialized).toContain('H<sub>2</sub>O')
    expect(serialized).toContain('Ca<sup>2+</sup>')
    expect(serialized).toContain('==Lead==')
    expect(serialized).toContain('```python')

    // Clicking an inline math node in editable mode opens the inline LaTeX editor and updates it
    const firstInlineMath = inlineMathNodes[0] as HTMLElement
    fireEvent.click(firstInlineMath)
    const mathInput = view.getByRole('textbox', { name: 'LaTeX' }) as HTMLInputElement
    fireEvent.change(mathInput, { target: { value: 'E = mc^2' } })
    fireEvent.submit(mathInput.closest('form')!)
    expect(edit).toHaveBeenCalled()
    expect(String(edit.mock.calls.at(-1)?.[0])).toContain('$E = mc^2$')
  })

  it('keeps the editor mounted without redundant setContent or hold resets across draft save transitions', () => {
    const initial = '# Report\n\n| A | B |\n|---|---|\n| 1 | 2 |\n'
    let draft: MarkdownDraft | undefined
    const hold = vi.fn()
    const edit = vi.fn((next: string) => {
      draft = { text: next, validText: next, status: 'saving', writing: true }
    })
    const view = render(<MarkdownEditor text={initial} fileName="report.md" labels={en} draft={draft} edit={edit} hold={hold} />)
    const domBefore = view.container.querySelector('.tiptap') as HTMLElement & { editor: Editor }
    const setContentSpy = vi.spyOn(domBefore.editor.commands, 'setContent')

    act(() => { domBefore.editor.commands.insertContentAt(domBefore.editor.state.doc.content.size, { type: 'paragraph', content: [{ type: 'text', text: '1' }] }) })
    expect(edit).toHaveBeenCalledTimes(1)
    expect(draft).toBeDefined()

    // Re-render with saving -> saved draft updates and fresh callback closures (matching TextPreview)
    view.rerender(<MarkdownEditor text={initial} fileName="report.md" labels={en} draft={draft} edit={next => edit(next)} hold={pending => hold(pending)} />)
    const savedDraft: MarkdownDraft = { ...draft!, status: 'saved', writing: false }
    view.rerender(<MarkdownEditor text={savedDraft.text} fileName="report.md" labels={en} draft={savedDraft} edit={next => edit(next)} hold={pending => hold(pending)} />)

    expect(view.container.querySelector('.tiptap')).toBe(domBefore)
    expect(setContentSpy).not.toHaveBeenCalled()
    expect(hold).not.toHaveBeenCalled()

    view.unmount()
    expect(hold).toHaveBeenCalledExactlyOnceWith(false)
  })
})

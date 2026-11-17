// @vitest-environment jsdom
/** The public Markdown editor loads a complete file and reports edits as Markdown. */
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { en } from '../src/locale.ts'
import { MarkdownEditor } from '../src/markdown/MarkdownEditor.tsx'

afterEach(() => { cleanup() })

describe('Markdown editor', () => {
  it('renders the complete Markdown file and the document toolbar', () => {
    const view = render(<MarkdownEditor text={'# Safety\n\nExperimental status'} fileName="notes.md" labels={en} edit={vi.fn()} />)
    expect(view.getByRole('heading', { name: 'Safety' })).toBeDefined()
    expect(view.getByRole('button', { name: 'Format text as heading' })).toBeDefined()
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
})

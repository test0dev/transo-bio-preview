// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { en } from '../src/locale.ts'
import { MarkdownEditor } from '../src/markdown/MarkdownEditor.tsx'

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('opens an explicit copy on a host without original-file editing and downloads the changed Markdown', async () => {
  let download: Blob | undefined
  const revoke = vi.fn()
  const NativeURL = URL
  vi.stubGlobal('URL', class extends NativeURL {
    static createObjectURL(blob: Blob) { download = blob; return 'blob:markdown-copy' }
    static revokeObjectURL = revoke
  })
  const requested: Array<{ name: string; url: string }> = []
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    requested.push({ name: this.download, url: this.href })
  })
  const view = render(<MarkdownEditor text="Body" fileName="notes.md" labels={en} />)
  expect(view.container.querySelector('[contenteditable]')?.getAttribute('contenteditable')).toBe('false')
  fireEvent.click(view.getByRole('button', { name: 'Edit a copy' }))
  expect(view.container.querySelector('[contenteditable]')?.getAttribute('contenteditable')).toBe('true')
  fireEvent.click(view.getByRole('button', { name: 'Blockquote' }))
  fireEvent.click(view.getByRole('button', { name: 'Download Markdown copy' }))
  expect(requested).toEqual([{ name: 'notes.md', url: 'blob:markdown-copy' }])
  expect(download).toBeDefined()
  const text = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(download!)
  })
  expect(text).toContain('> Body')
  view.unmount()
  expect(revoke).toHaveBeenCalledWith('blob:markdown-copy')
})

import { describe, expect, it } from 'vitest'
import { markdownImageSource } from '../src/client/markdown-images.ts'

describe('Markdown image destinations', () => {
  it.each([
    ['dsh-app://app/', '/workspace/docs/report.md', 'figures/中文%20图.png', '/workspace/docs/figures/中文 图.png'],
    ['transo-app://app/', '/workspace/docs/report.md', './figure.png?version=2#preview', '/workspace/docs/./figure.png'],
    ['https://example.com/harness/', undefined, '/workspace/figure.png', '/workspace/figure.png'],
    ['http://127.0.0.1:3000/', 'C:\\workspace\\docs\\report.md', 'figures/image.png', 'C:\\workspace\\docs\\figures/image.png'],
  ] as const)('uses the authenticated file route for %s', (base, documentPath, destination, expectedPath) => {
    const image = markdownImageSource(base, documentPath, destination)
    const url = new URL(image!)
    expect(url.href).toBe(new URL(`api/file?path=${encodeURIComponent(expectedPath)}`, base).href)
    expect(url.searchParams.get('path')).toBe(expectedPath)
  })

  it.each(['https://example.com/image.png?q=1#view', 'http://localhost/image.png', 'data:image/png;base64,AAAA', 'blob:https://example.com/image'])('preserves %s', source => {
    expect(markdownImageSource('transo-app://app/', '/workspace/report.md', source)).toBe(source)
  })

  it.each(['javascript:alert(1)', 'file:///workspace/image.png', '//example.com/image.png', '\\\\server\\image.png', 'figure%ZZ.png', 'figure%00.png', ''])('refuses malformed or unsupported destination %s', source => {
    expect(markdownImageSource('transo-app://app/', '/workspace/report.md', source)).toBeUndefined()
  })

  it('waits for the document path before resolving a relative image', () => {
    expect(markdownImageSource('dsh-app://app/', undefined, './figure.png')).toBeUndefined()
  })
})

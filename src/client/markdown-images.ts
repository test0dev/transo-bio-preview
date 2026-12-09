/**
 * Resolve local images beside the source document through the Host's authenticated file route.
 * @param base - Web deployment base or the DSH/Transo Desktop application origin.
 * @param documentPath - absolute source path reported by useResource, when available.
 * @param destination - authored Markdown image destination, retained in the saved document.
 * @returns a display URL, or undefined for an unavailable or unsupported destination.
 */
export function markdownImageSource(base: string, documentPath: string | undefined, destination: string): string | undefined {
  if (/^https?:\/\//iu.test(destination) || /^data:image\//iu.test(destination) || /^blob:/iu.test(destination)) return destination
  const suffix = destination.search(/[?#]/u)
  let path: string
  try {
    path = decodeURIComponent(suffix === -1 ? destination : destination.slice(0, suffix))
  } catch (_error) {
    return undefined
  }
  const windowsDrive = /^[a-z]:[/\\]/iu.test(path)
  if (path.length === 0 || /^[/\\]{2}/u.test(path)
    || (!windowsDrive && /^[a-z][a-z\d+.-]*:/iu.test(path))) return undefined
  if (!path.startsWith('/') && !windowsDrive) {
    if (documentPath === undefined) return undefined
    const separator = Math.max(documentPath.lastIndexOf('/'), documentPath.lastIndexOf('\\')) + 1
    path = documentPath.slice(0, separator) + path
  }
  if ((!/^https?:/iu.test(base) && !/^(?:dsh|transo)-app:\/\/app\//u.test(base))
    || (!path.startsWith('/') && !/^[a-z]:[/\\]/iu.test(path))
    || /^[/\\]{2}/u.test(path) || /[\u0000-\u001f\u007f]/u.test(path)) return undefined
  return new URL(`api/file?path=${encodeURIComponent(path)}`, base).href
}

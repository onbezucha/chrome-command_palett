const MAX_BYTES = 64 * 1024

function sniffImageType(b: Uint8Array): string | undefined {
  const at = (i: number, ...v: number[]) => v.every((x, k) => b[i + k] === x)
  if (at(0, 0x89, 0x50, 0x4e, 0x47)) return 'image/png'
  if (at(0, 0xff, 0xd8, 0xff)) return 'image/jpeg'
  if (at(0, 0x47, 0x49, 0x46, 0x38)) return 'image/gif'
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return 'image/webp'
  if (at(0, 0x00, 0x00, 0x01, 0x00)) return 'image/x-icon'
  return undefined
}

/** Favicon as a data URL; read in the service worker so `_favicon` need not be exposed to websites. */
export async function getFavicon(pageUrl: string): Promise<string | undefined> {
  if (typeof pageUrl !== 'string' || pageUrl.length > 2048) return undefined
  const src = `${chrome.runtime.getURL('/_favicon/')}?pageUrl=${encodeURIComponent(pageUrl)}&size=32`
  const res = await fetch(src)
  if (!res.ok) return undefined
  const bytes = new Uint8Array(await res.arrayBuffer())
  if (bytes.length === 0 || bytes.length > MAX_BYTES) return undefined
  // The `_favicon` response may lack a Content-Type header, so the type is detected from the content.
  const type = sniffImageType(bytes)
  if (!type) return undefined
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return `data:${type};base64,${btoa(bin)}`
}

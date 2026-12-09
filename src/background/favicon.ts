const MAX_BYTES = 64 * 1024

/** Favicon jako data URL; čte se ve service workeru, takže `_favicon` nemusí být dostupné webům. */
export async function getFavicon(pageUrl: string): Promise<string | undefined> {
  if (typeof pageUrl !== 'string' || pageUrl.length > 2048) return undefined
  const src = `${chrome.runtime.getURL('/_favicon/')}?pageUrl=${encodeURIComponent(pageUrl)}&size=32`
  const res = await fetch(src)
  const type = res.headers.get('content-type') ?? ''
  if (!res.ok || !type.startsWith('image/')) return undefined
  const bytes = new Uint8Array(await res.arrayBuffer())
  if (bytes.length > MAX_BYTES) return undefined
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return `data:${type};base64,${btoa(bin)}`
}

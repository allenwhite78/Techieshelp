/** File downloads from the browser. */
export function downloadText(filename: string, text: string, mime = 'text/plain') {
  downloadBlob(filename, new Blob([text], { type: `${mime};charset=utf-8` }))
}

/**
 * Counts a browser-built download for the tool page it came from (engagement handoff §3): the tool's slug and the
 * file type only, never the file or its contents. Ignored anywhere other than /apps/<slug>.
 */
function countDownload(filename: string) {
  try {
    const m = /^\/apps\/([a-z0-9-]+)\/?$/.exec(location.pathname)
    if (!m) return
    const format = (filename.split('.').pop() ?? 'file').toLowerCase().slice(0, 12)
    const body = JSON.stringify({ itemType: 'app', itemId: m[1], format })
    if (!navigator.sendBeacon?.('/api/engage/download', new Blob([body], { type: 'text/plain' }))) {
      fetch('/api/engage/download', { method: 'POST', body, keepalive: true }).catch(() => undefined)
    }
  } catch {
    // never block the download
  }
}

export function downloadBlob(filename: string, blob: Blob) {
  countDownload(filename)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

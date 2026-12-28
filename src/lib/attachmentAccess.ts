export interface AttachmentAuthLike {
  user: unknown
  loading: boolean
  initialize: () => Promise<unknown>
  requireLogin: (reason?: string) => void
}

const ATTACHMENT_EXT_RE = /\.(?:pdf|docx?|pptx?|xlsx?|zip|rar|7z)(?:$|[?#])/i

export function resolveAttachmentUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  return path.startsWith('/') ? path : `/${path}`
}

export function isAttachmentUrl(href: string): boolean {
  const trimmed = href.trim()
  if (!trimmed || trimmed.startsWith('#') || /^javascript:/i.test(trimmed)) return false
  if (trimmed.startsWith('/materials/') || trimmed.startsWith('materials/')) return true
  if (/^https?:\/\/r2\.zzzzcx\.cn\/files\//i.test(trimmed)) return true
  if (trimmed.startsWith('/courses/') && ATTACHMENT_EXT_RE.test(trimmed)) return true
  return ATTACHMENT_EXT_RE.test(trimmed)
}

/**
 * Attachments are open for reading and download. Login is optional (used only to
 * sync personal progress/annotations), so guests are never gated by extra auth.
 */
export async function ensureAttachmentAuth(_auth: AttachmentAuthLike): Promise<boolean> {
  return true
}

export async function openProtectedAttachment(
  _auth: AttachmentAuthLike,
  path: string,
  options: {
    fileName?: string
    isTextbook?: boolean
    download?: boolean
    reason?: string
  } = {},
): Promise<boolean> {
  const url = resolveAttachmentUrl(path)
  const isDownload = options.download ?? false
  if (isDownload) {
    const link = document.createElement('a')
    link.href = url
    link.download = options.fileName || ''
    link.rel = 'noopener noreferrer'
    document.body.appendChild(link)
    link.click()
    link.remove()
    return true
  }
  window.open(url, '_blank', 'noopener,noreferrer')
  return true
}

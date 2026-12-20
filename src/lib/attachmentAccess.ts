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

export async function ensureAttachmentAuth(
  auth: AttachmentAuthLike,
  reason = '请先登录账号后再下载附件。',
): Promise<boolean> {
  if (!auth.user && auth.loading) {
    try {
      await auth.initialize()
    } catch {
      // Ignore initialization errors and fall through to login prompt.
    }
  }
  if (auth.user) return true
  auth.requireLogin(reason)
  return false
}

export async function openProtectedAttachment(
  auth: AttachmentAuthLike,
  path: string,
  options: {
    fileName?: string
    isTextbook?: boolean
    download?: boolean
    reason?: string
  } = {},
): Promise<boolean> {
  const reason =
    options.reason ??
    (options.fileName
      ? `请先登录账号后再下载《${options.fileName}》。`
      : '请先登录账号后再下载附件。')
  const allowed = await ensureAttachmentAuth(auth, reason)
  if (!allowed) return false

  if (options.isTextbook) {
    const ok = window.confirm('该电子课本仅供个人学习交流使用，不得用于商业用途。是否继续？')
    if (!ok) return false
  }

  const url = resolveAttachmentUrl(path)
  if (options.download) {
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

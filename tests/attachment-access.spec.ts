// @vitest-environment jsdom
import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { FILES } from '../src/data/files.js'
import ResourceShelf from '../src/features/resources/ResourceShelf.vue'
import {
  ensureAttachmentAuth,
  isAttachmentUrl,
  openProtectedAttachment,
} from '../src/lib/attachmentAccess'
import { useAuthStore } from '../src/stores/auth'

describe('attachment catalog and open browsing policy', () => {
  let openSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    setActivePinia(createPinia())
    openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('registers all local /materials/ attachments with existing files on disk', () => {
    const localMaterials = FILES.filter((file) => file.p.startsWith('/materials/'))
    const paths = localMaterials.map((file) => file.p)

    expect(paths).toContain('/materials/software-engineering/2021-2022-2-se-a.pdf')
    expect(paths).toContain('/materials/software-engineering/2021-2022-2-se-bilingual-a.pdf')
    expect(paths).toContain('/materials/software-engineering/se-review-outline.docx')
    expect(paths).toContain('/materials/software-engineering/se-qa-summary.doc')
    expect(paths).toContain('/materials/software-engineering/se-comprehensive-notes.doc')
    expect(paths).toContain('/materials/graphics/cg-final-exam.pdf')
    expect(new Set(paths).size).toBe(paths.length)

    for (const file of localMaterials) {
      const diskPath = resolve(process.cwd(), 'public', file.p.replace(/^\/+/, ''))
      expect(existsSync(diskPath), diskPath).toBe(true)
      expect(statSync(diskPath).size).toBeGreaterThan(0)
    }
  })

  it('detects attachment URLs accurately', () => {
    expect(isAttachmentUrl('/materials/graphics/cg-final-exam.pdf')).toBe(true)
    expect(isAttachmentUrl('/materials/image/2026-review.pdf#page=16')).toBe(true)
    expect(isAttachmentUrl('https://r2.zzzzcx.cn/files/os/test.pdf')).toBe(true)
    expect(isAttachmentUrl('#section-1')).toBe(false)
    expect(isAttachmentUrl('/courses/graphics')).toBe(false)
  })

  it('allows guests to browse and download attachments without prompting login', async () => {
    const auth = useAuthStore()
    auth.loading = false
    auth.user = null

    const opened = await openProtectedAttachment(auth, '/materials/graphics/cg-final-exam.pdf', {
      fileName: '计算机图形学期末试卷.pdf',
    })
    expect(opened).toBe(true)
    expect(auth.accountOpen).toBe(false)
    expect(openSpy).toHaveBeenCalledWith(
      '/materials/graphics/cg-final-exam.pdf',
      '_blank',
      'noopener,noreferrer',
    )
  })

  it('never blocks attachment access on pending auth initialization', async () => {
    const requireLogin = vi.fn()
    const auth = {
      user: null as { id: string } | null,
      loading: true,
      initialize: vi.fn(async () => null),
      requireLogin,
    }

    const ok = await ensureAttachmentAuth(auth)
    expect(ok).toBe(true)
    expect(requireLogin).not.toHaveBeenCalled()
  })

  it('lets guests open and download ResourceShelf files without login prompts', async () => {
    const auth = useAuthStore()
    auth.loading = false
    auth.user = null
    vi.spyOn(auth, 'initialize').mockResolvedValue(null)

    const wrapper = mount(ResourceShelf, {
      global: {
        directives: {
          'edge-glow': {},
        },
      },
    })

    expect(wrapper.text()).not.toContain('下载附件需先登录账号')
    expect(wrapper.text()).toContain('点击即可浏览或下载')
    const openBtn = wrapper.find('button.resource-open-main')
    expect(openBtn.exists()).toBe(true)

    await openBtn.trigger('click')
    expect(auth.accountOpen).toBe(false)
    expect(openSpy).toHaveBeenCalledOnce()
  })
})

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

describe('attachment catalog and login gate', () => {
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

  it('prompts login for guests and allows authenticated downloads', async () => {
    const auth = useAuthStore()
    auth.loading = false
    auth.user = null

    const blocked = await openProtectedAttachment(auth, '/materials/graphics/cg-final-exam.pdf', {
      fileName: '计算机图形学期末试卷.pdf',
    })
    expect(blocked).toBe(false)
    expect(auth.accountOpen).toBe(true)
    expect(auth.authPrompt).toContain('计算机图形学期末试卷.pdf')
    expect(openSpy).not.toHaveBeenCalled()

    auth.user = { id: 'u1', username: 'alice', role: 'student' }
    auth.accountOpen = false
    const allowed = await openProtectedAttachment(auth, '/materials/graphics/cg-final-exam.pdf', {
      fileName: '计算机图形学期末试卷.pdf',
    })
    expect(allowed).toBe(true)
    expect(openSpy).toHaveBeenCalledWith(
      '/materials/graphics/cg-final-exam.pdf',
      '_blank',
      'noopener,noreferrer',
    )
  })

  it('waits for pending auth initialization before deciding', async () => {
    const requireLogin = vi.fn()
    const auth = {
      user: null as { id: string } | null,
      loading: true,
      initialize: vi.fn(async () => {
        auth.user = { id: 'u2' }
        auth.loading = false
        return auth.user
      }),
      requireLogin,
    }

    const ok = await ensureAttachmentAuth(auth)
    expect(ok).toBe(true)
    expect(auth.initialize).toHaveBeenCalledOnce()
    expect(requireLogin).not.toHaveBeenCalled()
  })

  it('guards ResourceShelf cards behind login without exposing raw hrefs', async () => {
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

    expect(wrapper.findAll('a.resource-card')).toHaveLength(0)
    const firstCard = wrapper.find('button.resource-card')
    expect(firstCard.exists()).toBe(true)
    expect(wrapper.text()).toContain('下载附件需先登录账号')

    await firstCard.trigger('click')
    expect(auth.accountOpen).toBe(true)
    expect(openSpy).not.toHaveBeenCalled()

    auth.user = { id: 'u3', username: 'bob', role: 'student' }
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).not.toContain('下载附件需先登录账号')

    await firstCard.trigger('click')
    expect(openSpy).toHaveBeenCalledOnce()
  })
})

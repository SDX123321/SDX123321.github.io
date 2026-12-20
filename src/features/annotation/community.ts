export interface TextAnchor {
  quote: string
  section?: string | null
  prefix?: string | null
  suffix?: string | null
  offset?: number | null
}

export interface CommunityEntry {
  id: string
  resource: string
  parentId: string | null
  anchor: TextAnchor | null
  author: string
  body: string
  isPublic: boolean
  owned: boolean
  createdAt: string
  updatedAt: string
}

export interface CommunityPage {
  entries: CommunityEntry[]
  next: string | null
}

export interface CommunityItem {
  entry: CommunityEntry
}

export function entryRoute(entry: CommunityEntry) {
  const [, id] = entry.resource.split('/')
  return entry.resource.startsWith('replay/')
    ? { name: 'classroom-replays', query: { course: id, note: entry.id } }
    : { name: 'course', params: { courseId: id }, query: { note: entry.id } }
}

export function communityError(error: unknown) {
  const code = (error as Error)?.message
  return (
    {
      not_authenticated: '登录后可以继续。',
      entry_not_found: '这条内容已删除、转为私密，或当前账号无权查看。',
      password_change_required: '请先在账号中心修改临时密码。',
      too_many_requests: '操作过于频繁，请稍后再试。',
      invalid_input: '请检查选中文字和输入内容的长度。',
    }[code] ?? '批注服务暂时不可用，请稍后重试。'
  )
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code)
    this.name = 'ApiError'
  }
}

export function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'rate_limited':
        return '操作太频繁，请稍后再试。'
      case 'forbidden':
        return '没有权限执行此操作。'
      case 'invalid_input':
        return '请输入 1–2000 字的有效内容。'
      case 'parent_not_found':
        return '原评论已不存在。'
      default:
        return '操作失败，请稍后重试。'
    }
  }
  return '网络异常，请稍后重试。'
}

import { useAuthStore } from '../stores/auth'

export function useAuth() {
  const auth = useAuthStore()
  void auth.initialize()
  return auth
}

import { http } from './http'
import { mockGetAdminPosts, mockHidePost, mockRestorePost, useMock } from '@/mock'
import type { PageResult, Post, PostStatus } from '@/types'

/** 管理员信息列表（全部状态，含隐藏） */
export function getAdminPosts(
  query: { keyword?: string; status?: PostStatus; page?: number; pageSize?: number } = {}
): Promise<PageResult<Post>> {
  if (useMock()) return mockGetAdminPosts(query)
  return http.get<PageResult<Post>>('/admin/posts', { params: query })
}

/** 隐藏违规信息（保存原状态，可恢复） */
export function hidePost(postId: string, reason?: string): Promise<Post> {
  if (useMock()) return mockHidePost(postId, { reason })
  return http.post<Post>(`/admin/posts/${postId}/hide`, { reason })
}

/** 恢复被隐藏的信息（还原原状态） */
export function restorePost(postId: string): Promise<Post> {
  if (useMock()) return mockRestorePost(postId)
  return http.post<Post>(`/admin/posts/${postId}/restore`)
}

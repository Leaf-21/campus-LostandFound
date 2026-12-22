import { http } from './http'
import { mockBookmarkPost, mockGetMyBookmarks, mockUnbookmarkPost, useMock } from '@/mock'
import type { PageResult, Post } from '@/types'

/** 收藏信息（幂等） */
export function bookmarkPost(postId: string): Promise<void> {
  if (useMock()) return mockBookmarkPost(postId)
  return http.post<void>(`/posts/${postId}/bookmark`)
}

/** 取消收藏（幂等） */
export function unbookmarkPost(postId: string): Promise<void> {
  if (useMock()) return mockUnbookmarkPost(postId)
  return http.delete<void>(`/posts/${postId}/bookmark`)
}

/** 我的收藏（按收藏时间倒序分页） */
export function getMyBookmarks(
  query: { page?: number; pageSize?: number } = {}
): Promise<PageResult<Post>> {
  if (useMock()) return mockGetMyBookmarks(query)
  return http.get<PageResult<Post>>('/users/me/bookmarks', { params: query })
}

import { http } from './http'
import { mockCreateComment, mockDeleteComment, mockGetComments, useMock } from '@/mock'
import type { Comment } from '@/types'

/** 某条信息的评论列表（公开，按时间正序） */
export function getComments(postId: string): Promise<Comment[]> {
  if (useMock()) return mockGetComments(postId)
  return http.get<Comment[]>(`/posts/${postId}/comments`)
}

/** 发表评论（登录，2–500 字） */
export function createComment(postId: string, content: string): Promise<Comment> {
  if (useMock()) return mockCreateComment(postId, { content })
  return http.post<Comment>(`/posts/${postId}/comments`, { content })
}

/** 删除评论（本人或管理员） */
export function deleteComment(commentId: string): Promise<void> {
  if (useMock()) return mockDeleteComment(commentId)
  return http.delete<void>(`/comments/${commentId}`)
}

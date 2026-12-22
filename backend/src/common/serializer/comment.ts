import { toIsoShanghai } from '../../utils/time.js';
import { toUserSummary, type UserSummaryDto } from './user.js';

export interface CommentWithRelations {
  id: string;
  postId: string;
  content: string;
  createdAt: Date;
  author: { id: string; nickname: string; avatarUrl: string | null };
}

export interface CommentDto {
  id: string;
  postId: string;
  content: string;
  author: UserSummaryDto;
  createdAt: string | null;
}

export function toCommentDto(comment: CommentWithRelations): CommentDto {
  return {
    id: comment.id,
    postId: comment.postId,
    content: comment.content,
    author: toUserSummary(comment.author),
    createdAt: toIsoShanghai(comment.createdAt),
  };
}

/** 评论序列化所需的 Prisma include：作者只暴露公开摘要字段 */
export const commentInclude = {
  author: { select: { id: true, nickname: true, avatarUrl: true } },
} as const;

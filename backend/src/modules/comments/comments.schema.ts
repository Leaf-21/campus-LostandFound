import { z } from 'zod';

export const postIdParamSchema = z.object({ postId: z.string().trim().min(1, '信息 ID 不能为空') });

export const commentIdParamSchema = z.object({ commentId: z.string().trim().min(1, '评论 ID 不能为空') });

export const createCommentSchema = z.object({
  content: z.string().trim().min(2, '评论需 2–500 字').max(500, '评论需 2–500 字'),
});

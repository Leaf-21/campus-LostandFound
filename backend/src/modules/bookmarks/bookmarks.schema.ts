import { z } from 'zod';

export const postIdParamSchema = z.object({ postId: z.string().trim().min(1, '信息 ID 不能为空') });

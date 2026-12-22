import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { param } from '../../utils/params.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { sendSuccess } from '../../common/response/api-response.js';
import { commentIdParamSchema, createCommentSchema, postIdParamSchema } from './comments.schema.js';
import { createComment, deleteComment, listComments } from './comments.service.js';

/** 挂在 /posts 下的评论路由 */
export const postCommentsRouter = Router({ mergeParams: true });

postCommentsRouter.get(
  '/:postId/comments',
  validate('params', postIdParamSchema),
  asyncHandler(async (req, res) => {
    sendSuccess(res, await listComments(param(req.params.postId, 'postId')));
  }),
);

postCommentsRouter.post(
  '/:postId/comments',
  requireAuth,
  validate('params', postIdParamSchema),
  validate('body', createCommentSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as { content: string };
    await createComment(req.user!.id, param(req.params.postId, 'postId'), body.content);
    sendSuccess(res, null, { status: 201, message: '评论成功' });
  }),
);

/** 挂在 /comments 下的评论删除路由 */
export const commentsRouter = Router();

commentsRouter.delete(
  '/:commentId',
  requireAuth,
  validate('params', commentIdParamSchema),
  asyncHandler(async (req, res) => {
    await deleteComment(req.user!.id, req.user!.role === 'ADMIN', param(req.params.commentId, 'commentId'));
    sendSuccess(res, null, { message: '删除成功' });
  }),
);

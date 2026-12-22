import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { param } from '../../utils/params.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { sendSuccess } from '../../common/response/api-response.js';
import { paginationQuerySchema } from '../../common/pagination/pagination.js';
import { postIdParamSchema } from './bookmarks.schema.js';
import { addBookmark, listMyBookmarks, removeBookmark } from './bookmarks.service.js';

/** 挂在 /posts 下的收藏路由 */
export const postBookmarksRouter = Router({ mergeParams: true });

postBookmarksRouter.post(
  '/:postId/bookmark',
  requireAuth,
  validate('params', postIdParamSchema),
  asyncHandler(async (req, res) => {
    await addBookmark(req.user!.id, param(req.params.postId, 'postId'));
    sendSuccess(res, null, { message: '收藏成功' });
  }),
);

postBookmarksRouter.delete(
  '/:postId/bookmark',
  requireAuth,
  validate('params', postIdParamSchema),
  asyncHandler(async (req, res) => {
    await removeBookmark(req.user!.id, param(req.params.postId, 'postId'));
    sendSuccess(res, null, { message: '已取消收藏' });
  }),
);

/** 我的收藏 */
export const meBookmarksRouter = Router();

meBookmarksRouter.get(
  '/bookmarks',
  requireAuth,
  validate('query', paginationQuerySchema),
  asyncHandler(async (req, res) => {
    sendSuccess(res, await listMyBookmarks(req.user!.id, req.query as never));
  }),
);

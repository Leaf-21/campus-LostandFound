import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { sendSuccess } from '../../common/response/api-response.js';
import { getStats } from './stats.service.js';

/** 平台统计：公开，无需登录 */
export const statsRouter = Router();

statsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    sendSuccess(res, await getStats());
  }),
);

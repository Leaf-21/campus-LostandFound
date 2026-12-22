import { Router } from 'express';
import { authRouter } from './auth/auth.routes.js';
import { categoriesRouter } from './categories/categories.routes.js';
import { mePostsRouter, postsRouter } from './posts/posts.routes.js';
import { filesRouter } from './files/files.routes.js';
import { applicationsRouter, meApplicationsRouter, postApplicationsRouter } from './applications/applications.routes.js';
import { commentsRouter, postCommentsRouter } from './comments/comments.routes.js';
import { meBookmarksRouter, postBookmarksRouter } from './bookmarks/bookmarks.routes.js';
import { statsRouter } from './stats/stats.routes.js';
import { adminRouter } from './admin/admin.routes.js';
import { meProfileRouter } from './users/users.routes.js';

// /api/v1 业务路由聚合（docs/05 §2.1）
export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/categories', categoriesRouter);
apiRouter.use('/files', filesRouter);

// 帖子相关：评论、收藏、申请等具体子路径先注册，再注册通用帖子路由
apiRouter.use('/posts', postCommentsRouter);
apiRouter.use('/posts', postBookmarksRouter);
apiRouter.use('/posts', postApplicationsRouter);
apiRouter.use('/posts', postsRouter);

apiRouter.use('/applications', applicationsRouter);
apiRouter.use('/comments', commentsRouter);

// 管理员接口（P1，docs/05 §10）
apiRouter.use('/admin', adminRouter);

// /users/me/*
apiRouter.use('/users/me', meProfileRouter);
apiRouter.use('/users/me', mePostsRouter);
apiRouter.use('/users/me', meApplicationsRouter);
apiRouter.use('/users/me', meBookmarksRouter);

// 平台统计
apiRouter.use('/stats', statsRouter);

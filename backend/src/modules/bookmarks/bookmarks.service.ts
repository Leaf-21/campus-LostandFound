import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { notFound } from '../../common/exception/app-error.js';
import { buildPageResult, type PageResult, type PaginationQuery } from '../../common/pagination/pagination.js';
import { postInclude, toPostDto, type PostDto } from '../../common/serializer/post.js';

/** 收藏状态限制：HIDDEN 不可收藏（等同不存在），其余状态均可；本人信息也可收藏 */
async function assertBookmarkablePost(postId: string): Promise<void> {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true, status: true } });
  if (!post || post.status === 'HIDDEN') throw notFound('信息不存在或已被删除');
}

/** 幂等收藏：已收藏也返回成功（upsert 防重复点击） */
export async function addBookmark(userId: string, postId: string): Promise<void> {
  await assertBookmarkablePost(postId);
  await prisma.bookmark.upsert({
    where: { userId_postId: { userId, postId } },
    create: { userId, postId },
    update: {},
  });
}

/** 幂等取消收藏 */
export async function removeBookmark(userId: string, postId: string): Promise<void> {
  await prisma.bookmark.deleteMany({ where: { userId, postId } });
}

/** 我的收藏：按收藏时间倒序，排除 HIDDEN 信息（与信息广场一致不展示隐藏内容） */
export async function listMyBookmarks(userId: string, query: PaginationQuery): Promise<PageResult<PostDto>> {
  const where: Prisma.BookmarkWhereInput = { userId, post: { status: { not: 'HIDDEN' } } };

  const [total, rows] = await Promise.all([
    prisma.bookmark.count({ where }),
    prisma.bookmark.findMany({
      where,
      include: { post: { include: postInclude } },
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  return buildPageResult(rows.map((b) => toPostDto(b.post)), total, query);
}

import { prisma } from '../../config/prisma.js';
import { forbidden, notFound } from '../../common/exception/app-error.js';
import { commentInclude, toCommentDto, type CommentDto } from '../../common/serializer/comment.js';

/** 评论状态限制：HIDDEN 不可评论（等同不存在），其余状态均可 */
async function assertCommentablePost(postId: string): Promise<void> {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true, status: true } });
  if (!post || post.status === 'HIDDEN') throw notFound('信息不存在或已被删除');
}

/** 讨论区列表：createdAt 升序（正序） */
export async function listComments(postId: string): Promise<CommentDto[]> {
  await assertCommentablePost(postId);
  const rows = await prisma.comment.findMany({
    where: { postId },
    include: commentInclude,
    orderBy: { createdAt: 'asc' },
  });
  return rows.map(toCommentDto);
}

export async function createComment(userId: string, postId: string, content: string): Promise<void> {
  await assertCommentablePost(postId);
  await prisma.comment.create({ data: { postId, userId, content } });
}

/** 仅作者本人或管理员可删除 */
export async function deleteComment(userId: string, isAdmin: boolean, commentId: string): Promise<void> {
  const comment = await prisma.comment.findUnique({ where: { id: commentId }, select: { id: true, userId: true } });
  if (!comment) throw notFound('评论不存在或已被删除');
  if (!isAdmin && comment.userId !== userId) throw forbidden('只能删除自己的评论');
  await prisma.comment.delete({ where: { id: commentId } });
}

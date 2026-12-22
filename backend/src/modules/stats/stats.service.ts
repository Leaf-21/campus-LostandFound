import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';

export interface StatsDto {
  totalPosts: number;
  openCount: number;
  resolvedCount: number;
  weekNewCount: number;
}

/** 平台统计：全部不含 HIDDEN 信息；weekNewCount 为近 7 天新增 */
export async function getStats(): Promise<StatsDto> {
  const visible: Prisma.PostWhereInput = { status: { not: 'HIDDEN' } };
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [totalPosts, openCount, resolvedCount, weekNewCount] = await Promise.all([
    prisma.post.count({ where: visible }),
    prisma.post.count({ where: { ...visible, status: 'OPEN' } }),
    prisma.post.count({ where: { ...visible, status: 'RESOLVED' } }),
    prisma.post.count({ where: { ...visible, createdAt: { gte: weekAgo } } }),
  ]);

  return { totalPosts, openCount, resolvedCount, weekNewCount };
}

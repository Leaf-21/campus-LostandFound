import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { auth, createPostAs, registerAndLogin, resetDb, seedCategories, type TestUser } from './helpers.js';

let app: Express;
let owner: TestUser;
let bookmarker: TestUser;

beforeAll(async () => {
  app = createApp();
  await resetDb();
  await seedCategories();
  owner = await registerAndLogin(app, 'owner2026', '发布者');
  bookmarker = await registerAndLogin(app, 'bm2026', '收藏者');
});

afterAll(async () => {
  await resetDb();
});

describe('POST /posts/:id/bookmark 收藏', () => {
  it('收藏成功', async () => {
    const post = await createPostAs(app, owner.token);
    const res = await request(app).post(`/api/v1/posts/${post.id}/bookmark`).set(auth(bookmarker.token));
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('收藏成功');
  });

  it('重复收藏幂等返回成功', async () => {
    const post = await createPostAs(app, owner.token);
    await request(app).post(`/api/v1/posts/${post.id}/bookmark`).set(auth(bookmarker.token));
    const again = await request(app).post(`/api/v1/posts/${post.id}/bookmark`).set(auth(bookmarker.token));
    expect(again.status).toBe(200);
  });

  it('可收藏自己发布的信息', async () => {
    const post = await createPostAs(app, owner.token);
    const res = await request(app).post(`/api/v1/posts/${post.id}/bookmark`).set(auth(owner.token));
    expect(res.status).toBe(200);
  });

  it('未登录 → 401', async () => {
    const post = await createPostAs(app, owner.token);
    const res = await request(app).post(`/api/v1/posts/${post.id}/bookmark`);
    expect(res.status).toBe(401);
  });

  it('信息不存在 → 404', async () => {
    const res = await request(app).post('/api/v1/posts/99999999-0000-4000-8000-000000000000/bookmark').set(auth(bookmarker.token));
    expect(res.status).toBe(404);
  });
});

describe('DELETE /posts/:id/bookmark 取消收藏', () => {
  it('取消收藏幂等', async () => {
    const post = await createPostAs(app, owner.token);
    await request(app).post(`/api/v1/posts/${post.id}/bookmark`).set(auth(bookmarker.token));
    const res = await request(app).delete(`/api/v1/posts/${post.id}/bookmark`).set(auth(bookmarker.token));
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('已取消收藏');

    const again = await request(app).delete(`/api/v1/posts/${post.id}/bookmark`).set(auth(bookmarker.token));
    expect(again.status).toBe(200);
  });
});

describe('GET /users/me/bookmarks 我的收藏', () => {
  it('按收藏时间倒序返回 PostDto', async () => {
    const p1 = await createPostAs(app, owner.token, { title: '第一条被收藏的信息' });
    const p2 = await createPostAs(app, owner.token, { title: '第二条被收藏的信息' });
    await request(app).post(`/api/v1/posts/${p1.id}/bookmark`).set(auth(bookmarker.token));
    await request(app).post(`/api/v1/posts/${p2.id}/bookmark`).set(auth(bookmarker.token));

    const res = await request(app).get('/api/v1/users/me/bookmarks').set(auth(bookmarker.token));
    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBe(2);
    expect(res.body.data.items[0].id).toBe(p2.id);
    expect(res.body.data.items[0]).not.toHaveProperty('publisherId');
  });

  it('未登录 → 401', async () => {
    const res = await request(app).get('/api/v1/users/me/bookmarks');
    expect(res.status).toBe(401);
  });
});

describe('详情 currentUserRelation.isBookmarked', () => {
  it('收藏后详情 isBookmarked=true，游客仍为 null 关系', async () => {
    const post = await createPostAs(app, owner.token);
    await request(app).post(`/api/v1/posts/${post.id}/bookmark`).set(auth(bookmarker.token));

    const res = await request(app).get(`/api/v1/posts/${post.id}`).set(auth(bookmarker.token));
    expect(res.body.data.currentUserRelation.isBookmarked).toBe(true);

    const guest = await request(app).get(`/api/v1/posts/${post.id}`);
    expect(guest.body.data.currentUserRelation).toBeNull();
  });
});

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { auth, createPostAs, registerAndLogin, resetDb, seedCategories, type TestUser } from './helpers.js';

let app: Express;
let owner: TestUser;
let commenter: TestUser;
let other: TestUser;

const CONTENT = '你好，我好像见过这个东西，可以联系我。';

beforeAll(async () => {
  app = createApp();
  await resetDb();
  await seedCategories();
  owner = await registerAndLogin(app, 'owner2026', '发布者');
  commenter = await registerAndLogin(app, 'comment2026', '评论者');
  other = await registerAndLogin(app, 'other2026', '路人');
});

afterAll(async () => {
  await resetDb();
});

describe('GET /posts/:id/comments 评论列表', () => {
  it('公开访问，按 createdAt 正序返回', async () => {
    const post = await createPostAs(app, owner.token);
    await request(app).post(`/api/v1/posts/${post.id}/comments`).set(auth(commenter.token)).send({ content: '第一条评论内容' });
    await request(app).post(`/api/v1/posts/${post.id}/comments`).set(auth(other.token)).send({ content: '第二条评论内容' });

    const res = await request(app).get(`/api/v1/posts/${post.id}/comments`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(2);
    expect(res.body.data[0].content).toBe('第一条评论内容');
    expect(res.body.data[0].author.nickname).toBe('评论者');
    expect(res.body.data[0].author).not.toHaveProperty('phone');
  });

  it('信息不存在 → 404', async () => {
    const res = await request(app).get('/api/v1/posts/99999999-0000-4000-8000-000000000000/comments');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe(40401);
  });
});

describe('POST /posts/:id/comments 发表评论', () => {
  it('评论成功返回 201', async () => {
    const post = await createPostAs(app, owner.token);
    const res = await request(app)
      .post(`/api/v1/posts/${post.id}/comments`)
      .set(auth(commenter.token))
      .send({ content: CONTENT });
    expect(res.status).toBe(201);
    expect(res.body.message).toBe('评论成功');
  });

  it('内容过短 → 400 且指向 content', async () => {
    const post = await createPostAs(app, owner.token);
    const res = await request(app)
      .post(`/api/v1/posts/${post.id}/comments`)
      .set(auth(commenter.token))
      .send({ content: '短' });
    expect(res.status).toBe(400);
    expect(res.body.data.fieldErrors[0].field).toBe('content');
  });

  it('未登录 → 401', async () => {
    const post = await createPostAs(app, owner.token);
    const res = await request(app).post(`/api/v1/posts/${post.id}/comments`).send({ content: CONTENT });
    expect(res.status).toBe(401);
  });
});

describe('DELETE /comments/:id 删除评论', () => {
  it('作者本人可删除', async () => {
    const post = await createPostAs(app, owner.token);
    await request(app).post(`/api/v1/posts/${post.id}/comments`).set(auth(commenter.token)).send({ content: CONTENT });
    const list = await request(app).get(`/api/v1/posts/${post.id}/comments`);
    const cid = list.body.data[0].id;

    const res = await request(app).delete(`/api/v1/comments/${cid}`).set(auth(commenter.token));
    expect(res.status).toBe(200);

    const after = await request(app).get(`/api/v1/posts/${post.id}/comments`);
    expect(after.body.data.length).toBe(0);
  });

  it('他人删除 → 403', async () => {
    const post = await createPostAs(app, owner.token);
    await request(app).post(`/api/v1/posts/${post.id}/comments`).set(auth(commenter.token)).send({ content: CONTENT });
    const list = await request(app).get(`/api/v1/posts/${post.id}/comments`);
    const cid = list.body.data[0].id;

    const res = await request(app).delete(`/api/v1/comments/${cid}`).set(auth(other.token));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe(40301);
  });

  it('不存在的评论 → 404', async () => {
    const res = await request(app).delete('/api/v1/comments/99999999-0000-4000-8000-000000000000').set(auth(commenter.token));
    expect(res.status).toBe(404);
  });
});

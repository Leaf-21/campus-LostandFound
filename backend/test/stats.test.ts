import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { createPostAs, registerAndLogin, resetDb, seedCategories, type TestUser } from './helpers.js';

let app: Express;
let user: TestUser;

beforeAll(async () => {
  app = createApp();
  await resetDb();
  await seedCategories();
  user = await registerAndLogin(app, 'stats2026', '统计用户');
});

afterAll(async () => {
  await resetDb();
});

describe('GET /stats 平台统计', () => {
  it('公开访问返回四项统计，均为非负数', async () => {
    const res = await request(app).get('/api/v1/stats');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      totalPosts: expect.any(Number),
      openCount: expect.any(Number),
      resolvedCount: expect.any(Number),
      weekNewCount: expect.any(Number),
    });
    expect(res.body.data.totalPosts).toBe(0);
  });

  it('发布一条信息后 totalPosts/openCount/weekNewCount 计数', async () => {
    await createPostAs(app, user.token);
    const res = await request(app).get('/api/v1/stats');
    expect(res.body.data.totalPosts).toBe(1);
    expect(res.body.data.openCount).toBe(1);
    expect(res.body.data.resolvedCount).toBe(0);
    expect(res.body.data.weekNewCount).toBe(1);
  });
});

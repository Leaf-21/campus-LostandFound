/* 演示视频录制脚本：登录 → 筛选 → 详情 → 发布 → 接受申请 → 完成交接（Mock 模式，1366x768 webm） */
import { chromium } from 'playwright-core'
import { mkdirSync, renameSync, existsSync } from 'node:fs'

const EXE = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = 'http://localhost:4173'
const OUT = '../docs/演示视频'
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: EXE, headless: true })
const ctx = await browser.newContext({
  viewport: { width: 1366, height: 768 },
  recordVideo: { dir: OUT, size: { width: 1366, height: 768 } },
})
const page = await ctx.newPage()
const wait = (ms) => page.waitForTimeout(ms)
const roll = async (px = 360) => { await page.mouse.wheel(0, px); await wait(1000) }
const say = (s) => console.log('[VIDEO]', s)

try {
  // 1. 首页
  say('首页')
  await page.goto(`${BASE}/`)
  await wait(2800)
  await roll()

  // 2. 登录
  say('登录')
  await page.getByRole('link', { name: /登\s*录/ }).first().click().catch(async () => { await page.goto(`${BASE}/login`) })
  await wait(1400)
  await page.locator('input').nth(0).fill('student2026')
  await wait(700)
  await page.locator('input').nth(1).fill('Passw0rd!')
  await wait(700)
  await page.getByRole('button', { name: /登\s*录/ }).first().click()
  await wait(2600)

  // 3. 信息广场：搜索"校园卡"再清空
  say('信息广场搜索')
  await page.goto(`${BASE}/posts`)
  await wait(1600)
  const search = page.locator('input[placeholder*="搜索"], input[placeholder*="关键词"]').first()
  if (await search.count()) {
    await search.fill('校园卡')
    await wait(2200)
    const clear = page.getByRole('button', { name: /清空/ }).first()
    if (await clear.count()) { await clear.click(); await wait(1800) }
    else { await search.fill(''); await page.keyboard.press('Enter'); await wait(1800) }
  }
  await roll()

  // 4. 详情页
  say('详情页')
  await page.goto(`${BASE}/posts/30000000-0000-4000-8000-000000000013`)
  await wait(2400)
  await roll()

  // 5. 发布一条招领信息
  say('发布')
  await page.goto(`${BASE}/publish`)
  await wait(1600)
  await page.getByPlaceholder('一句话描述').fill('二食堂捡到一串钥匙')
  await wait(900)
  await page.getByPlaceholder('描述物品的品牌').fill('在二食堂一楼靠窗座位捡到一串钥匙，三把银色钥匙加一个蓝色小熊挂件，请失主来认领。')
  await wait(900)
  await page.getByPlaceholder('如：图书馆二楼自习区').fill('二食堂一楼')
  await wait(700)
  await page.locator('.el-select__wrapper').first().click()
  await wait(600)
  await page.locator('.el-select-dropdown__item').first().click()
  await wait(900)
  await page.getByRole('button', { name: /发布信息|发\s*布/ }).first().click()
  await wait(2800)

  // 6. 个人中心：我收到的申请 → 接受 → 完成交接
  say('接受申请')
  await page.goto(`${BASE}/me`)
  await wait(1800)
  const tabs = page.locator('.el-tabs__item')
  for (let i = 0; i < (await tabs.count()); i++) {
    const t = (await tabs.nth(i).textContent()) || ''
    if (t.includes('我收到')) { await tabs.nth(i).click(); break }
  }
  await wait(1800)
  const acceptBtn = page.getByRole('button', { name: '接受申请', exact: true }).first()
  if (await acceptBtn.count()) {
    await acceptBtn.click()
    await page.locator('.el-dialog').waitFor({ state: 'visible', timeout: 5000 })
    await wait(1400)
    await page.locator('.el-dialog').getByRole('button', { name: '确认接受' }).click()
    await page.locator('.el-dialog').waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {})
    await wait(2600)
  }
  say('完成交接')
  const completeBtn = page.getByRole('button', { name: '确认完成交接', exact: true }).first()
  if (await completeBtn.count()) {
    await completeBtn.click()
    await page.locator('.el-dialog').waitFor({ state: 'visible', timeout: 5000 })
    await wait(1400)
    await page.locator('.el-dialog').getByRole('button', { name: '确认完成交接' }).click()
    await page.locator('.el-dialog').waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {})
    await wait(3000)
  }

  // 7. 结尾停留
  await wait(2000)
  say('录制完成')
} catch (e) {
  console.error('[VIDEO] 出错（视频仍会保存到出错前的进度）:', e.message)
}

await ctx.close()
await browser.close()

// 把自动命名的 webm 改成人读的名字
const { readdirSync } = await import('node:fs')
const files = readdirSync(OUT).filter((f) => f.endsWith('.webm'))
if (files.length) {
  const target = `${OUT}/演示视频.webm`
  if (existsSync(target)) { /* 覆盖 */ const { unlinkSync } = await import('node:fs'); unlinkSync(target) }
  renameSync(`${OUT}/${files[0]}`, target)
  const { statSync } = await import('node:fs')
  console.log('SAVED:', target, `(${(statSync(target).size / 1024 / 1024).toFixed(1)} MB)`)
} else {
  console.error('NO VIDEO FILE PRODUCED')
}

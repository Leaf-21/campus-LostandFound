/* 演示视频录制 v2（90 秒全功能版，Mock 模式，1366x768 webm）
   纯页面画面，无任何水印/角标叠加；覆盖：注册 → 登录（含错误反馈）→ 筛选 → 详情 → 发布（含图片）→
   切换阿哲申请 → 切回小林接受 → 完成交接 → 个人中心三 Tab */
import { chromium } from 'playwright-core'
import { mkdirSync, renameSync, existsSync, unlinkSync, statSync, readdirSync } from 'node:fs'

const EXE = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = 'http://localhost:4173'
const OUT = '../docs/演示视频'
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: EXE, headless: true })
const ctx = await browser.newContext({
  viewport: { width: 1366, height: 768 },
  recordVideo: { dir: OUT, size: { width: 1366, height: 768 } }
})
const page = await ctx.newPage()
const wait = (ms) => page.waitForTimeout(ms)
const roll = async (px = 340) => { await page.mouse.wheel(0, px); await wait(900) }
const say = (s) => console.log('[VIDEO]', s)

async function login(account, password) {
  await page.locator('input').nth(0).fill(account)
  await wait(550)
  await page.locator('input').nth(1).fill(password)
  await wait(550)
  await page.getByRole('button', { name: /登\s*录/ }).first().click()
  await wait(2200)
}

async function logout() {
  await page.locator('header').getByText(/小林|阿哲/, { exact: true }).first().click().catch(() => {})
  await wait(750)
  await page.getByText('退出登录', { exact: true }).filter({ visible: true }).first().click()
  await wait(1600)
}

try {
  // 1. 首页
  say('1 首页')
  await page.goto(`${BASE}/`)
  await wait(3300)
  await roll()

  // 2. 注册页快览
  say('2 注册页')
  await page.goto(`${BASE}/register`)
  await wait(3600)

  // 3. 登录（先演示错误提示）
  say('3 登录')
  await page.goto(`${BASE}/login`)
  await wait(1100)
  await page.locator('input').nth(0).fill('student2026')
  await wait(650)
  await page.locator('input').nth(1).fill('wrong-pass')
  await wait(450)
  await page.getByRole('button', { name: /登\s*录/ }).first().click()
  await wait(1500)
  await page.locator('input').nth(1).fill('')
  await login('student2026', 'Passw0rd!')

  // 4. 信息广场：搜索 + 清空筛选
  say('4 信息广场')
  await page.goto(`${BASE}/posts`)
  await wait(1400)
  const search = page.locator('input[placeholder*="搜索"], input[placeholder*="关键词"]').first()
  if (await search.count()) {
    await search.fill('校园卡')
    await wait(1900)
    const clear = page.getByRole('button', { name: /清空/ }).first()
    if (await clear.count()) { await clear.click(); await wait(2000) }
    else { await search.fill(''); await page.keyboard.press('Enter'); await wait(1500) }
  }
  await roll(280)

  // 5. 详情页
  say('5 详情页')
  await page.goto(`${BASE}/posts/30000000-0000-4000-8000-000000000013`)
  await wait(2800)
  await roll(260)

  // 6. 发布（含图片上传，类型选「招领」）
  say('6 发布')
  await page.goto(`${BASE}/publish`)
  await wait(1300)
  await page.getByRole('tab', { name: /招领/ }).click()
  await wait(550)
  await page.getByPlaceholder('一句话描述').fill('二食堂捡到一串钥匙')
  await wait(750)
  await page.getByPlaceholder('描述物品的品牌').fill('在二食堂一楼靠窗座位捡到一串钥匙，三把银色钥匙加一个蓝色小熊挂件，请失主来认领。')
  await wait(750)
  await page.getByPlaceholder('如：图书馆二楼自习区').fill('二食堂一楼')
  await wait(550)
  await page.locator('.el-select__wrapper').first().click()
  await wait(500)
  await page.locator('.el-select-dropdown__item').first().click()
  await wait(650)
  await page.locator('input[type="file"]').first().setInputFiles('public/demo-images/post-05-keys.jpg').catch(() => {})
  await wait(1200)
  await page.getByRole('button', { name: /发布信息|发\s*布/ }).first().click()
  await wait(3300)

  // 7. 切阿哲，搜索并提交认领申请
  say('7 阿哲申请')
  await logout()
  await page.goto(`${BASE}/login`)
  await wait(900)
  await login('azhe2026', 'Passw0rd!')
  await page.goto(`${BASE}/posts`)
  await wait(1300)
  await page.getByRole('tab', { name: /招领/ }).click()
  await wait(700)
  const s2 = page.locator('input[placeholder*="搜索"], input[placeholder*="关键词"]').first()
  if (await s2.count()) { await s2.fill('二食堂'); await wait(1900) }
  await page.getByText('二食堂捡到一串钥匙', { exact: false }).first().click()
  await wait(2000)
  await page.getByRole('button', { name: /提交认领申请/ }).first().click()
  await wait(850)
  const dlg = page.locator('.el-dialog').filter({ hasText: /认领|申请/ }).first()
  if (await dlg.count()) {
    await dlg.locator('textarea').first().fill('我是失主，钥匙上有一个蓝色小熊挂件，可以核对。')
    await wait(850)
    await dlg.getByRole('button', { name: /提交|确认/ }).first().click()
    await wait(2400)
  }

  // 8. 切回小林，接受申请（二次确认）
  say('8 接受申请')
  await logout()
  await page.goto(`${BASE}/login`)
  await wait(900)
  await login('student2026', 'Passw0rd!')
  await page.goto(`${BASE}/me`)
  await wait(1500)
  const tabs = page.locator('.el-tabs__item')
  for (let i = 0; i < (await tabs.count()); i++) {
    if (((await tabs.nth(i).textContent()) || '').includes('我收到')) { await tabs.nth(i).click(); break }
  }
  await wait(1500)
  const acceptBtn = page.getByRole('button', { name: '接受申请', exact: true }).first()
  if (await acceptBtn.count()) {
    await acceptBtn.click()
    await page.locator('.el-dialog').waitFor({ state: 'visible', timeout: 5000 })
    await wait(1400)
    await page.locator('.el-dialog').getByRole('button', { name: '确认接受' }).click()
    await page.locator('.el-dialog').waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {})
    await wait(3000)
  }

  // 9. 完成交接
  say('9 完成交接')
  const completeBtn = page.getByRole('button', { name: '确认完成交接', exact: true }).first()
  if (await completeBtn.count()) {
    await completeBtn.click()
    await page.locator('.el-dialog').waitFor({ state: 'visible', timeout: 5000 })
    await wait(1400)
    await page.locator('.el-dialog').getByRole('button', { name: '确认完成交接' }).click()
    await page.locator('.el-dialog').waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {})
    await wait(3400)
  }

  // 10. 个人中心三个 Tab 快览
  say('10 个人中心三 Tab')
  await page.goto(`${BASE}/me`)
  await wait(1400)
  const tabs2 = page.locator('.el-tabs__item')
  for (let i = 0; i < (await tabs2.count()); i++) {
    await tabs2.nth(i).click()
    await wait(1500)
  }

  await wait(2000)
  say('录制完成')
} catch (e) {
  console.error('[VIDEO] 出错（视频保存到出错前的进度）:', e.message)
}

await ctx.close()
await browser.close()

const files = readdirSync(OUT).filter((f) => f.endsWith('.webm'))
if (files.length) {
  const target = `${OUT}/演示视频.webm`
  if (existsSync(target)) unlinkSync(target)
  renameSync(`${OUT}/${files[0]}`, target)
  console.log('SAVED:', target, `(${(statSync(target).size / 1024 / 1024).toFixed(1)} MB)`)
} else {
  console.error('NO VIDEO FILE PRODUCED')
}

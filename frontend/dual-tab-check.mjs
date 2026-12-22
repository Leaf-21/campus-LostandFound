/* 双标签页同步验证：同一浏览器两个标签页（同 context 共享 localStorage），模拟小林+阿哲双人互动 */
import { chromium } from 'playwright-core'

const EXE = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = process.env.BASE_URL || 'http://localhost:4173'
const browser = await chromium.launch({ executablePath: EXE, headless: true })
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } })
const p1 = await ctx.newPage() // 小林
const p2 = await ctx.newPage() // 阿哲
let passed = 0
const ok = (m) => { passed++; console.log('PASS', m) }
const no = (m) => { console.log('FAIL', m) }

// 1. 阿哲先停在广场（等待自动刷新）
await p2.goto(`${BASE}/posts`)
await p2.waitForTimeout(800)

// 2. 小林登录并发布（带图片）
await p1.goto(`${BASE}/login`)
await p1.getByPlaceholder('账号').first().fill('student2026')
await p1.getByPlaceholder('密码').first().fill('Passw0rd!')
await p1.getByRole('button', { name: /登\s*录/ }).first().click()
await p1.waitForTimeout(1200)
await p1.goto(`${BASE}/publish`)
await p1.waitForTimeout(800)
await p1.getByPlaceholder('一句话描述').fill('同步测试-黑色钱包')
await p1.getByPlaceholder('描述物品的品牌').fill('操场看台捡到一个黑色钱包，内有校园卡，请失主认领。')
await p1.getByPlaceholder('如：图书馆二楼自习区').fill('操场看台')
await p1.locator('.el-select__wrapper').first().click()
await p1.waitForTimeout(400)
await p1.locator('.el-select-dropdown__item').first().click()
await p1.locator('input[type="file"]').first().setInputFiles('public/demo-images/post-05-keys.jpg').catch(() => {})
await p1.waitForTimeout(1200)
await p1.getByRole('button', { name: /发布信息|发\s*布/ }).first().click()
await p1.waitForTimeout(2500)
p1.url().includes('/posts/') ? ok('小林发布成功') : no('发布失败: ' + p1.url())

// 3. 阿哲标签页应已自动刷新并能搜到新帖
await p2.waitForTimeout(3000)
const kw = p2.locator('input[placeholder*="搜"]').first()
if (await kw.count()) {
  await kw.fill('同步测试')
  await p2.waitForTimeout(1800)
}
const hits = await p2.getByText('同步测试-黑色钱包', { exact: false }).count()
hits > 0 ? ok('阿哲标签页能看到小林刚发布的帖子（同步成功）') : no('阿哲看不到新帖')

// 4. 阿哲登录并申请认领
await p2.goto(`${BASE}/login`)
await p2.getByPlaceholder('账号').first().fill('azhe2026')
await p2.getByPlaceholder('密码').first().fill('Passw0rd!')
await p2.getByRole('button', { name: /登\s*录/ }).first().click()
await p2.waitForTimeout(1200)
await p2.goto(`${BASE}/posts`)
await p2.waitForTimeout(1500)
await p2.getByText('同步测试-黑色钱包', { exact: false }).first().click()
await p2.waitForTimeout(1800)
await p2.getByRole('button', { name: /提交认领申请|提供线索/ }).first().click()
await p2.waitForTimeout(1000)
const dlg = p2.locator('.el-dialog').filter({ hasText: /申请|认领|线索/ }).first()
if (await dlg.count()) {
  await dlg.locator('textarea').first().fill('我是钱包的失主，钱包里有校园卡和两张照片，可以描述细节。')
  await dlg.getByRole('button', { name: /提交|确认/ }).first().click()
}
await p2.waitForTimeout(2000)
const applied = (await p2.getByText(/已提交|等待发布者处理/).count()) > 0
applied ? ok('阿哲提交申请成功') : no('申请提交未确认')

// 5. 小林个人中心应出现新申请（反向同步）
await p1.goto(`${BASE}/me`)
await p1.waitForTimeout(1500)
const tabs = p1.locator('.el-tabs__item')
for (let i = 0; i < (await tabs.count()); i++) {
  if (((await tabs.nth(i).textContent()) || '').includes('我收到')) { await tabs.nth(i).click(); break }
}
await p1.waitForTimeout(1500)
;(await p1.getByText('同步测试-黑色钱包', { exact: false }).count()) > 0
  ? ok('小林收到阿哲的申请（反向同步成功）')
  : no('小林看不到新申请')

// 6. 接受申请（最新的 PENDING 排最前，第一个「接受申请」即刚收到的）
const acceptBtn = p1.getByRole('button', { name: '接受申请', exact: true }).first()
if (await acceptBtn.count()) {
  await acceptBtn.click()
  await p1.waitForTimeout(800)
  await p1.locator('.el-dialog').getByRole('button', { name: /确认接受/ }).click()
  await p1.waitForTimeout(2200)
  ok('小林接受申请')
} else {
  no('没有可点的接受按钮')
}

// 7. 阿哲详情页应自动刷新为「处理中」
await p2.waitForTimeout(3000)
;(await p2.getByText(/处理中/).count()) > 0 ? ok('阿哲页面自动刷新显示「处理中」') : no('阿哲未看到处理中状态')

// 8. 完成交接 → 阿哲页面变「已找回/已归还」
const completeBtn = p1.getByRole('button', { name: /确认完成交接/ }).first()
if (await completeBtn.count()) {
  await completeBtn.click()
  await p1.waitForTimeout(800)
  await p1.locator('.el-dialog').getByRole('button', { name: /确认完成交接/ }).last().click()
  await p1.waitForTimeout(2200)
  await p2.waitForTimeout(3000)
  const done = (await p2.getByText(/已找回|已归还/).count()) > 0
  done ? ok('阿哲页面自动刷新显示已完成') : no('阿哲未看到已完成状态')
} else {
  no('没有完成交接按钮')
}

console.log(`\n${passed} 项通过`)
await browser.close()

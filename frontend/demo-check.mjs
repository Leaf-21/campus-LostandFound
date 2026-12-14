/* 演示流程验证脚本：登录 → 发布 → 申请处理闭环（Mock 模式） */
import { chromium } from 'playwright-core'

const EXE = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser = await chromium.launch({ executablePath: EXE, headless: true })
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } })
const log = (s) => console.log('[CHECK]', s)

// 1. 登录
await page.goto('http://localhost:5173/login')
await page.waitForTimeout(1000)
await page.locator('input').nth(0).fill('student2026')
await page.locator('input').nth(1).fill('Passw0rd!')
await page.getByRole('button', { name: /登\s*录/ }).first().click()
await page.waitForTimeout(1500)
log('登录后 URL: ' + page.url())

// 2. 发布一条招领信息
await page.goto('http://localhost:5173/publish')
await page.waitForTimeout(1000)
await page.getByPlaceholder('一句话描述').fill('演示验证-黑色保温杯') // 标题
await page.getByPlaceholder('描述物品的品牌').fill('在图书馆三楼自习区捡到一个黑色保温杯，杯身有白色贴纸，请失主认领。')
await page.getByPlaceholder('如：图书馆二楼自习区').fill('图书馆三楼') // 地点
// 分类下拉
await page.locator('.el-select__wrapper').first().click()
await page.waitForTimeout(500)
await page.locator('.el-select-dropdown__item').first().click()
await page.waitForTimeout(300)
// 提交
await page.getByRole('button', { name: /发布信息|发\s*布/ }).first().click()
await page.waitForTimeout(2000)
log('发布后 URL: ' + page.url())
const detailTitle = await page.locator('h1, .post-detail__title, .detail-title').first().textContent().catch(() => '(未取到)')
log('详情页标题: ' + detailTitle.trim().slice(0, 30))

// 3. 个人中心 → 我收到 → 接受一条待处理申请
await page.goto('http://localhost:5173/me')
await page.waitForTimeout(1500)
const tabs = page.locator('.el-tabs__item')
for (let i = 0; i < (await tabs.count()); i++) {
  const t = (await tabs.nth(i).textContent()) || ''
  if (t.includes('我收到')) { await tabs.nth(i).click(); break }
}
await page.waitForTimeout(1500)
const acceptBtn = page.getByRole('button', { name: '接受申请', exact: true }).first()
if (await acceptBtn.count()) {
  // 记录点击前的状态徽章文本
  const before = await page.locator('.status-badge, [class*=status]').first().textContent().catch(() => '')
  await acceptBtn.click()
  await page.locator('.el-dialog').waitFor({ state: 'visible', timeout: 5000 })
  log('确认弹窗已出现，标题: ' + (await page.locator('.el-dialog__title').textContent()).trim())
  await page.locator('.el-dialog').getByRole('button', { name: '确认接受' }).click()
  await page.locator('.el-dialog').waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(2500)
  const after = await page.locator('.status-badge, [class*=status]').first().textContent().catch(() => '')
  log(`接受前后状态: 「${before.trim()}」 → 「${after.trim()}」`)
} else {
  log('我收到列表无「接受」按钮（可能列表为空）')
}

// 4. 完成交接
const completeBtn = page.getByRole('button', { name: '确认完成交接', exact: true }).first()
if (await completeBtn.count()) {
  await completeBtn.click()
  await page.locator('.el-dialog').waitFor({ state: 'visible', timeout: 5000 })
  log('完成弹窗已出现，标题: ' + (await page.locator('.el-dialog__title').textContent()).trim())
  await page.locator('.el-dialog').getByRole('button', { name: '确认完成交接' }).click()
  await page.locator('.el-dialog').waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(2500)
  log('完成交接已确认，列表状态: ' + (await page.locator('.status-badge, [class*=status]').first().textContent().catch(() => '(无)')).trim())
} else {
  log('无「完成交接」按钮')
}

// 5. 首页与广场快速体检
await page.goto('http://localhost:5173/')
await page.waitForTimeout(1200)
log('首页正常: ' + (await page.locator('.hero-section, .el-button').count() > 0))
await page.goto('http://localhost:5173/posts')
await page.waitForTimeout(1200)
log('广场卡片数: ' + (await page.locator('.post-card').count()))

await page.screenshot({ path: '../docs/演示截图/展示-演示流程验证.png' })
await browser.close()
console.log('ALL CHECK DONE')

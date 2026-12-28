/* 新功能验证：统计看板 / 收藏 / 评论 / 管理员（跑在 preview 服务上） */
import { chromium } from 'playwright-core'

const EXE = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = process.env.BASE_URL || 'http://localhost:4174'
const browser = await chromium.launch({ executablePath: EXE, headless: true })
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } })
const page = await ctx.newPage()
const wait = (ms) => page.waitForTimeout(ms)

const results = []
function check(name, ok, extra = '') {
  results.push({ name, ok, extra })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ' | ' + extra : ''}`)
}

async function login(account, password) {
  await page.goto(`${BASE}/login`)
  await wait(800)
  await page.locator('input').nth(0).fill(account)
  await page.locator('input').nth(1).fill(password)
  await page.getByRole('button', { name: /登\s*录/ }).first().click()
  await wait(2000)
}

async function logout() {
  await page.goto(`${BASE}/me`)
  await wait(1200)
  await page.getByRole('button', { name: /退出登录/ }).first().click()
  await page.getByRole('button', { name: /^退出$/ }).first().click().catch(() => {})
  await wait(1500)
}

try {
  // 1. 首页统计看板
  await page.goto(`${BASE}/`)
  await wait(2200)
  const statCards = page.locator('.stats-section .stat-card')
  check('统计看板渲染 4 张卡片', (await statCards.count()) === 4, `实际 ${await statCards.count()}`)
  const weekText = await statCards.nth(3).locator('strong').textContent()
  check('本周新增 > 0', parseInt(weekText || '0', 10) > 0, `值 ${weekText}`)

  // 2. 登录小林 → 收藏
  await login('student2026', 'Passw0rd!')
  await page.goto(`${BASE}/posts/30000000-0000-4000-8000-000000000005`)
  await wait(2200)
  const bmBtn = page.locator('.bookmark-btn')
  await bmBtn.click()
  await wait(1500)
  check('收藏后按钮变「已收藏」', ((await bmBtn.textContent()) || '').includes('已收藏'))
  await bmBtn.click()
  await wait(1500)
  check('再次点击取消收藏', ((await bmBtn.textContent()) || '').includes('收藏') && !((await bmBtn.textContent()) || '').includes('已收藏'))

  // 3. 评论区
  const beforeCount = await page.locator('.comment-item').count()
  check('详情页有种子评论', beforeCount >= 2, `共 ${beforeCount} 条`)
  await page.locator('.comment-form textarea').fill('我来补一条评论，帮忙顶一下。')
  await page.getByRole('button', { name: /发布评论/ }).click()
  await wait(2000)
  const afterCount = await page.locator('.comment-item').count()
  check('发布评论后 +1', afterCount === beforeCount + 1, `${beforeCount} -> ${afterCount}`)
  // 删除自己刚发的（最后一条）
  const lastItem = page.locator('.comment-item').last()
  const delBtn = lastItem.getByRole('button', { name: /删除/ })
  if (await delBtn.count()) {
    await delBtn.click()
    await page.getByRole('button', { name: /^删除$/ }).last().click().catch(() => {})
    await wait(2000)
    check('删除自己的评论成功', (await page.locator('.comment-item').count()) === afterCount - 1)
  } else {
    check('删除自己的评论成功', false, '未找到删除按钮')
  }

  // 4. 我的收藏 Tab
  await page.goto(`${BASE}/me`)
  await wait(1800)
  await page.locator('.el-tabs__item').filter({ hasText: '我的收藏' }).click()
  await wait(2000)
  const bmCards = await page.locator('.me-tabs .post-card, .me-tabs [class*=post-card]').count()
  check('我的收藏 Tab 有种子收藏', bmCards >= 2, `卡片 ${bmCards}`)

  // 5. 管理员
  await logout()
  await login('24125011003', '830707ws')
  await page.goto(`${BASE}/admin`)
  await wait(2200)
  const rows = page.locator('.admin-row')
  check('管理页有列表', (await rows.count()) >= 5, `共 ${await rows.count()} 条`)
  const firstRow = rows.first()
  const hideBtn = firstRow.getByRole('button', { name: /隐藏/ })
  if (await hideBtn.count()) {
    await hideBtn.click()
    await wait(800)
    const input = page.locator('.el-message-box__input input')
    if (await input.count()) {
      await input.fill('演示：隐藏违规信息')
      await page.locator('.el-message-box').getByRole('button', { name: /确认隐藏/ }).click()
      await wait(2200)
      check('隐藏后行内状态变「已隐藏」', ((await firstRow.textContent()) || '').includes('已隐藏'))
      const restoreBtn = firstRow.getByRole('button', { name: /恢复/ })
      if (await restoreBtn.count()) {
        await restoreBtn.click()
        await page.locator('.el-message-box').getByRole('button', { name: /^恢复$/ }).click().catch(() => {})
        await wait(2200)
        check('恢复成功', !((await firstRow.textContent()) || '').includes('已隐藏'))
      }
    } else {
      check('隐藏流程', false, '原因输入框未出现')
    }
  } else {
    check('隐藏流程', false, '未找到隐藏按钮')
  }

  // 6. 权限：普通用户进 /admin 被拦回首页
  await logout()
  await login('student2026', 'Passw0rd!')
  await page.goto(`${BASE}/admin`)
  await wait(1800)
  check('普通用户访问 /admin 被拦截', !page.url().includes('/admin'), `当前 ${page.url()}`)

  const fails = results.filter((r) => !r.ok)
  console.log(`\n结果：${results.length - fails.length}/${results.length} 通过`)
  if (fails.length) process.exitCode = 1
} catch (e) {
  console.error('脚本异常:', e.message)
  process.exitCode = 1
} finally {
  await browser.close()
}

/* 验证：注册的新账号在其他标签页、刷新后都能登录 */
import { chromium } from 'playwright-core'

const EXE = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = 'http://localhost:4173'
const browser = await chromium.launch({ executablePath: EXE, headless: true })
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } })
const p1 = await ctx.newPage()
const p2 = await ctx.newPage()
let passed = 0
const ok = (m) => { passed++; console.log('PASS', m) }
const no = (m) => { console.log('FAIL', m) }

// 1. 标签页1 注册新账号
await p1.goto(`${BASE}/register`)
await p1.waitForTimeout(800)
await p1.getByPlaceholder('4–30 位字母、数字或下划线').fill('xinxin2026')
await p1.getByPlaceholder('将展示给其他同学').fill('新新')
await p1.getByPlaceholder('8–32 位密码').fill('Xinxin@2026')
await p1.getByPlaceholder('再次输入密码').fill('Xinxin@2026')
await p1.getByRole('button', { name: /注\s*册/ }).first().click()
await p1.waitForTimeout(2000)
const regOk = p1.url().includes('/login') || p1.url() === `${BASE}/` || (await p1.getByText(/注册成功/).count()) > 0
regOk ? ok('标签页1 注册成功') : no('注册未成功: ' + p1.url())

// 2. 标签页2 用新账号登录（跨标签页可见）
await p2.goto(`${BASE}/login`)
await p2.waitForTimeout(800)
await p2.getByPlaceholder('账号').first().fill('xinxin2026')
await p2.getByPlaceholder('密码').first().fill('Xinxin@2026')
await p2.getByRole('button', { name: /登\s*录/ }).first().click()
await p2.waitForTimeout(2000)
;(await p2.getByText('新新', { exact: true }).count()) > 0
  ? ok('标签页2 用新注册账号登录成功（跨标签页可见）')
  : no('标签页2 登录失败: ' + p2.url())

// 3. 刷新后重新登录（持久化生效）
await p2.reload()
await p2.waitForTimeout(1200)
// 刷新后导航栏应仍显示"新新"（登录态保持）
;(await p2.getByText('新新', { exact: true }).count()) > 0
  ? ok('刷新后登录态保持')
  : no('刷新后登录态丢失')

console.log(`\n${passed} 项通过`)
await browser.close()

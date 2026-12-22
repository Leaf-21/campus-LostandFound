/* 讲稿 Markdown → 排版 PDF（marked 转 HTML + Chrome 无头打印） */
import { readFileSync, writeFileSync } from 'node:fs'
import { marked } from 'marked'
import { chromium } from 'playwright-core'

const MD = 'C:/Users/a1511/Documents/Trae-CN/default/campus-LostandFound/docs/16_成果展示流程与讲稿.md'
const OUT_HTML = 'C:/Users/a1511/Documents/Trae-CN/default/campus-LostandFound/frontend/.tmp-讲稿.html'
const OUT_PDF = 'C:/Users/a1511/Documents/Trae-CN/default/campus-LostandFound/docs/16_成果展示流程与讲稿.pdf'

const css = `
@page { size: A4; margin: 14mm 13mm; }
* { box-sizing: border-box; }
body { font-family: "Microsoft YaHei", "PingFang SC", sans-serif; font-size: 13.5px; line-height: 1.75; color: #1F2A27; margin: 0; }
h1 { font-size: 24px; margin: 0 0 6px; color: #176B5B; }
h2 { font-size: 18px; margin: 26px 0 10px; padding-bottom: 6px; border-bottom: 2px solid #176B5B; color: #176B5B; }
h3 { font-size: 15px; margin: 18px 0 8px; color: #0F4A3E; }
p { margin: 8px 0; }
ul, ol { margin: 8px 0; padding-left: 24px; }
li { margin: 4px 0; }
blockquote { margin: 10px 0; padding: 10px 14px; border-left: 4px solid #176B5B; background: #E8F4EF; border-radius: 4px; }
blockquote p { margin: 4px 0; }
table { border-collapse: collapse; width: 100%; margin: 10px 0; font-size: 12.5px; }
th, td { border: 1px solid #C9D6D1; padding: 6px 8px; text-align: left; vertical-align: top; }
th { background: #E8F4EF; color: #0F4A3E; }
tr { page-break-inside: avoid; }
code { font-family: Consolas, monospace; background: #F1F4F3; padding: 1px 5px; border-radius: 3px; font-size: 12px; color: #C2571F; }
strong { color: #0F4A3E; }
hr { border: none; border-top: 1px solid #E3EAE6; margin: 18px 0; }
h2, h3 { page-break-after: avoid; }
blockquote, table, li { page-break-inside: avoid; }
`

const md = readFileSync(MD, 'utf8')
const body = marked.parse(md)
const html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`
writeFileSync(OUT_HTML, html, 'utf8')

const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true })
const page = await (await b.newContext()).newPage()
await page.goto('file:///' + OUT_HTML.replaceAll('\\', '/'), { waitUntil: 'load' })
await page.pdf({ path: OUT_PDF, format: 'A4', printBackground: true })
await b.close()
console.log('PDF 已生成:', OUT_PDF)

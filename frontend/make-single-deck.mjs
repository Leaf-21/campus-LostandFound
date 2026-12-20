/* 把成果展示 PPT 打包成单文件 HTML：内联 CSS/JS，截图转 base64，便于微信发送 */
import { readFileSync, writeFileSync } from 'node:fs'

const DECK = '../docs/成果展示'
let html = readFileSync(`${DECK}/成果展示.html`, 'utf8')

const read = (p) => readFileSync(`${DECK}/_shared/${p}`, 'utf8')
const css = (p) => `<style>\n${read(p)}\n</style>`

html = html.replace(/<link rel="stylesheet" href="\.\/_shared\/fonts\.css">\s*/, css('fonts.css') + '\n')
html = html.replace(/<link rel="stylesheet" href="\.\/_shared\/base\.css">\s*/, css('base.css') + '\n')
html = html.replace(/<link id="theme-link" rel="stylesheet" href="\.\/_shared\/themes\/scholar-teal\.css">\s*/, css('themes/scholar-teal.css') + '\n')
html = html.replace(/<link rel="stylesheet" href="\.\/_shared\/animations\/animations\.css">\s*/, css('animations/animations.css') + '\n')
html = html.replace(/<link rel="stylesheet" href="\.\/_shared\/decorations\.css">\s*/, css('decorations.css') + '\n')
html = html.replace(/<script src="\.\/_shared\/runtime\.js"><\/script>/, `<script>\n${read('runtime.js')}\n</script>`)
html = html.replace(/<script src="\.\/_shared\/echarts-theme-sync\.js"><\/script>/, `<script>\n${read('echarts-theme-sync.js')}\n</script>`)
html = html.replace(/\sdata-themes="[^"]*"\sdata-theme-base="[^"]*"/, '')

html = html.replace(/src="\.\/assets\/([^"]+)"/g, (m, name) => {
  const b64 = readFileSync(`${DECK}/assets/${name}`).toString('base64')
  return `src="data:image/png;base64,${b64}"`
})

writeFileSync(`${DECK}/成果展示-单文件.html`, html)
console.log('OK 单文件版:', (html.length / 1024 / 1024).toFixed(1), 'MB')

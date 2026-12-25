import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {open,root} from './harness.mjs'
const axe=fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'),'utf8')
// Every key exists in every language and every used key is defined
const src=fs.readFileSync(root+'src/i18n.js','utf8'),{words}=await import('data:text/javascript,'+encodeURIComponent(src.replace('const words=','export const words=').replace('/mac|','globalThis.navigator&&/mac|')))
assert.deepEqual(Object.keys(words.vi).sort(),Object.keys(words.en).sort())
const html=fs.readFileSync(root+'plugin/editor/index.html','utf8')
for(const [,k] of html.matchAll(/data-(?:t|hint|name|aria|placeholder)="(\w+)"/g))assert(words.en[k],k)
const marks=/[\u00c0-\u1ef9]/
for(const f of fs.readdirSync(root+'src').filter(f=>/\.js$/.test(f)&&f!=='i18n.js'))for(const [,k] of fs.readFileSync(root+'src/'+f,'utf8').matchAll(/\bt(?:r)?\('(\w+)'/g))assert(words.en[k],f+' '+k)
const sample='---\na: 1\n---\n# Doc\n\n> [!WARNING]\n> x\n\n![](a.png) ![](https://e.com/b.png)\n\n- [ ] t\n\n| a |\n|---|\n| 1 |\n\n```js\nlet a\n```\n\n```mermaid\nflowchart LR\n A-->B\n```\n\n```mermaid\nnope\n```\n'
const shown=p=>p.evaluate(()=>[...document.querySelectorAll('*')].flatMap(e=>[e.title,e.ariaLabel,e.placeholder,...[...e.childNodes].filter(n=>n.nodeType===3&&!e.closest('script,style')).map(n=>n.data)]).filter(Boolean).join('\n'))
const en=await open(sample,{locale:'en-US'}),vi=await open(sample,{locale:'vi'}),de=await open(sample,{locale:'de-DE'})
try{
 for(const x of [en,de]){
   const text=(await shown(x.p)).replace('Tiếng Việt','')
   assert(!marks.test(text),text.split('\n').filter(s=>marks.test(s)).join('|'))
   assert.equal(await x.p.getAttribute('html','lang'),'en')
 }
 assert.equal(await vi.p.textContent('.alertTitle'),'Cảnh báo');assert((await vi.p.innerText('#bar')).includes('Mục lục'))
 // Switching keeps the document and is remembered
 await en.p.click('#split');await en.p.click('#format');await en.p.selectOption('#lang','vi');await en.p.keyboard.press('Escape');await en.ready()
 assert.equal(await en.p.textContent('.alertTitle'),'Cảnh báo');assert.equal(await en.p.getAttribute('.cm-content','aria-label'),'Nguồn Markdown')
 await en.p.waitForTimeout(150);assert.equal(await en.p.evaluate(()=>saved.lang),'vi');assert.equal(await en.p.evaluate(()=>changes.length),0)
 // Accessibility in every theme
 const p=vi.p;await p.evaluate(axe)
 const check=async name=>{const v=await p.evaluate(()=>axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','best-practice']}).then(r=>r.violations.map(v=>v.id+' '+v.nodes.map(n=>n.target.join(' ')).join(', '))));assert.deepEqual(v,[],name)}
 for(const theme of ['light','dark','paper','night','nord','contrast']){await p.click('#format');await p.click('button[data-theme='+theme+']');await p.waitForTimeout(200);await check('prefs '+theme);await p.keyboard.press('Escape');await vi.ready();await p.waitForTimeout(100);await check(theme)}
 await p.click('#outline');await p.click('#search');await p.waitForTimeout(200);await check('contents and find')
 await p.click('#split');await p.keyboard.press('Escape');await p.waitForTimeout(200);await check('split');await p.click('#export');await p.waitForTimeout(200);await check('export menu');await p.keyboard.press('Escape');await p.click('#help');await p.waitForTimeout(200);await check('shortcuts');await p.keyboard.press('Escape');await p.click('#format');await p.click('#tabEditor');await p.click('#gutter');await p.waitForTimeout(200);await check('editor settings');await p.keyboard.press('Escape')
 await p.setViewportSize({width:420,height:700});await p.waitForTimeout(200);await check('narrow')
 await vi.show('```mermaid\nflowchart LR\n A[One] --> B[Two]\n```');await vi.show('```mermaid\nflowchart LR\n A[One] --> B[Two\n```');await p.waitForTimeout(1100);assert.equal(await p.locator('.stale').count(),1);assert.deepEqual(await p.evaluate(()=>axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa']}).then(r=>r.violations.map(v=>v.id+v.nodes.map(n=>n.target)))),[],'stale diagram')
 for(const x of [en,vi,de])assert.deepEqual(x.errors,[])
 console.log('English, Vietnamese, fallback language and accessibility OK')
}finally{for(const x of [en,vi,de])await x.browser.close()}

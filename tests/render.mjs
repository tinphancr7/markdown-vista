import assert from 'node:assert/strict'
import {open} from './harness.mjs'
const {browser,p,errors,show}=await open('# x')
try{
 const text=()=>p.locator('#page').innerText()
 const has=s=>p.locator('#page '+s).count()
 // HTML commonly found in READMEs
 await show('<p align="center">\n  <img src="docs/logo.png" width="200">\n</p>\n<h1 align="center">Acme</h1>\n\n<!-- hidden\nnote -->\n\nPress <kbd>Ctrl</kbd> line<br>two <sub>low</sub>\n\n<div align="center">\n\n## Inside *div*\n\n</div>\n\nAfter')
 let t=await text()
 assert(!/[<>]|hidden/.test(t),t)
 assert.equal(await has('kbd'),1);assert.equal(await has('br'),1)
 assert(t.includes('logo.png'))
 assert.equal(await p.locator('#page h1').evaluate(e=>getComputedStyle(e).textAlign),'center')
 assert(await p.evaluate(()=>{const h=document.querySelector('#page h1'),r=document.createRange();r.selectNodeContents(h.firstChild);const a=r.getBoundingClientRect(),b=h.getBoundingClientRect();return Math.abs(a.x+a.width/2-b.x-b.width/2)<1.5}),'centred heading')
 assert.equal(await p.locator('#page h2').evaluate(e=>e.parentElement.getAttribute('align')),'center')
 assert.equal(await p.locator('#page > p').last().innerText(),'After')
 await p.click('#outline');assert.deepEqual(await p.locator('.jump').allTextContents(),['Acme','Inside div']);await p.click('#close')
 for(const src of ['<details><summary>More</summary>\n\nBody **b**\n\n</details>\n\nEnd','<details>\n<summary><b>More</b></summary>\n\nBody **b**\n\n</details>\n\nEnd']){
   await show('reset');await show(src)
   assert.equal((await p.locator('summary').innerText()).trim(),'More')
   assert(!await p.locator('details strong').isVisible())
   await p.click('summary');assert(await p.locator('details strong').isVisible())
   assert.equal(await p.locator('#page > p').innerText(),'End')
 }
 // Markup that is unbalanced, or that imitates the plugin
 const bad=['</div></div></article>\n\nok','<div><div>\n\ntext','<b>open\n\nnext','a </span></p> b','<ul><li>1<li>2</ul>','<table><tr><td>1<td>2</table>','> <div>\n> quoted\n\nout','<a href="#x"><a href="#y">n</a>','- <details>\n  <summary>s</summary>\n\n  in\n\nout','<p>one<p>two','<select><option>x</select>','<svg><style><img src=x onerror=alert(1)></style></svg>','<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>']
 for(const src of bad){await show(src+'\n\nTAIL');assert((await text()).includes('TAIL'),src);assert(await p.locator('#view').isVisible());assert.equal(await p.locator('#page [onerror]').count(),0)}
 await show('<div class="block" id="notice" style="position:fixed;inset:0" onclick="alert(1)">x</div>\n\n<button class="copy">b</button> <input type="checkbox"> <iframe src="https://e.com"></iframe>\n\n<script>alert(1)</script>\n\n<style>body{display:none}</style>\n\n[a](javascript:alert(1)) <a href="javascript:alert(1)">b</a> <a href="jav&#x09;ascript:alert(1)">c</a>\n\n$\\href{javascript:alert(1)}{x}$')
 assert.equal(await p.locator('#page .block, #page [style*=fixed], #page [onclick], #page button, #page input, #page iframe, #page script, #page style, #page [href*=script]').count(),0)
 assert.equal(await p.locator('#notice').count(),1)
 // GitHub anchors, plus older collapsed ones
 const heads=[['Q & A','q--a'],['Q & A','q-a'],['🚀 Getting Started','-getting-started'],['🚀 Getting Started','getting-started'],['⚙️ Config','️-config'],['Install / Setup','install--setup'],["What's new?",'whats-new'],['API: `foo()`','api-foo'],['Đề mục','đề-mục'],[':rocket: Go','rocket-go'],['Section 1.2','section-12']]
 for(const [h,id] of heads){
   await show('[go](#'+encodeURIComponent(id)+')\n\n'+'text\n\n'.repeat(60)+'## '+h+'\n\n'+'text\n\n'.repeat(60))
   await p.click('#page p a');await p.waitForTimeout(40)
   assert(await p.evaluate(()=>document.querySelector('#view').scrollTop>100),h+' #'+id)
 }
 await show('[go](#custom)\n\n'+'text\n\n'.repeat(60)+'<a name="custom"></a>\n\nhere\n\n'+'text\n\n'.repeat(60))
 await p.click('#page p a');assert(await p.evaluate(()=>document.querySelector('#view').scrollTop>100))
 // Text details
 await show(':rocket: at 10:30:00 costs $5 and $10\n\nline one\nline two')
 t=await text();assert(t.includes('🚀 at 10:30:00 costs $5 and $10'),t)
 assert.equal(await has('br'),0)
 await p.click('#format');await p.click('#breaks');await p.keyboard.press('Escape');await p.waitForTimeout(80);assert.equal(await has('br'),1)
 await show('# عنوان\n\nمرحبا بالعالم.\n\n- عنصر\n\n> اقتباس\n\nEnglish line')
 assert.equal(await p.locator('blockquote').evaluate(e=>getComputedStyle(e).borderRightWidth),'4px')
 assert.deepEqual(await p.evaluate(()=>['h1','p','ul','>p:last-child'].map(s=>getComputedStyle(document.querySelector('#page '+s)).direction)),['rtl','rtl','rtl','ltr'])
 // Formulas keep their source for the contents, and screen readers hear them once
 await show('## Speed $v^2$\n\n$$a$$');await p.click('#outline');assert.equal(await p.locator('.jump').innerText(),'Speed v^2');await p.click('#close');assert.equal(await p.locator('#page h2 math').evaluate(e=>e.textContent),'v2')
 // Incremental updates equal a fresh render, keep untouched elements and keep line numbers right
 const base='---\na: 1\n---\n# A\n\n[TOC]\n\ntext[^1]\n\n<div align="center">\n\nmid\n\n</div>\n\n```js\nlet a=1\n```\n\n## B\n\n| a |\n|---|\n| 1 |\n\n- [ ] t\n\n## B\n\nlast\n\n[^1]: note\n'
 const edits=[base.replace('mid','mid\n\nmore'),base.replace('## B','## C'),base.replace('text','text **x**\n\nnew'),base.replace('</div>',''),base.replace('last\n','last\n\n## D\n'),base.replace('---\na: 1\n---\n',''),'',base]
 const snap=()=>p.evaluate(()=>document.querySelector('#page').innerHTML.replace(/>\s+</g,'><'))
 await show(base);const first=await p.evaluateHandle(()=>document.querySelector('#page .block'))
 await show(base.replace('last','LAST'));assert(await first.evaluate(e=>e.isConnected),'untouched code block is kept')
 for(const e of edits){await show(e);const live=await snap();await show('zzz');await show(e);assert.equal(live,await snap())}
 assert.deepEqual(errors,[])
 console.log('README HTML, hostile markup, anchors, emoji, line breaks, RTL and incremental rendering OK')
}finally{await browser.close()}

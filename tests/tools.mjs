import assert from 'node:assert/strict'
import {open} from './harness.mjs'
const wait=(p,n=260)=>p.waitForTimeout(n)
const cases={
 async 'formatting toolbar'(){
  const x=await open('x',{saved:{split:true}}),{p,value,show}=x
  // `|` marks the cursor and `[` … `]` a selection in the text
  const at=async(text,...cmds)=>{
    const from=text.search(/[|\u27e6]/),plain=text.replace(/[|\u27e6\u27e7]/g,m=>m==='|'&&text.indexOf('|')===from?'':m==='|'?'|':''),to=text.includes('\u27e7')?text.indexOf('\u27e7')-1:from
    await show('reset');await show(plain);await p.locator('.cm-content').focus();await p.keyboard.press('Control+Home')
    const up=plain.slice(0,from).split('\n'),down=plain.slice(from,to)
    for(let i=1;i<up.length;i++)await p.keyboard.press('ArrowDown')
    await p.keyboard.press('Home');for(let i=0;i<up.at(-1).length;i++)await p.keyboard.press('ArrowRight')
    for(let i=0;i<down.length;i++)await p.keyboard.press('Shift+ArrowRight')
    for(const c of cmds)/^h\d$/.test(c)?await p.selectOption('#level',c[1]):await p.click('[data-cmd='+c+']')
    await wait(p,50);return value()}
  const S='\u27e6',E='\u27e7'
  assert.equal(await at('say '+S+'hello there'+E+' now','bold'),'say **hello there** now')
  assert.equal(await at('say **hello th|ere** now','bold'),'say hello there now','removes from inside')
  assert.equal(await at('a '+S+'b '+E+'c','italic'),'a *b* c','spaces stay outside')
  assert.equal(await at('some| text','strike'),'~~some~~ text');assert.equal(await at('~~so|me~~ text','strike'),'some text')
  assert.equal(await at('use foo| now','code'),'use `foo` now');assert.equal(await at('use `fo|o` now','code'),'use foo now')
  assert.equal(await at(S+'- one\n- two'+E,'bold'),'- **one**\n- **two**');assert.equal(await at(S+'- one\n- two'+E,'bold','bold'),'- one\n- two')
  assert.equal(await at('ti|tle','h2'),'## title');assert.equal(await at('# ti|tle','h3'),'### title');assert.equal(await at('## ti|tle','h0'),'title');assert.equal(await at('> - ti|tle','h1'),'> # title')
  assert.equal(await at(S+'a\nb\n\nc'+E,'bullet'),'- a\n- b\n\n- c');assert.equal(await at(S+'a\nb'+E,'bullet','bullet'),'a\nb')
  assert.equal(await at(S+'a\nb'+E,'number'),'1. a\n2. b');assert.equal(await at('1. a\nb|','number'),'1. a\n2. b')
  assert.equal(await at(S+'- a\n  - b\n- c'+E,'number'),'1. a\n   1. b\n2. c');assert.equal(await at('- a|\n  - b\n    - c\n- d','number'),'1. a\n   - b\n     - c\n- d','nested items stay nested')
  assert.equal(await at(S+'1. a\n2. b'+E,'task'),'1. [ ] a\n2. [ ] b');assert.equal(await at('- [x] a|','bullet'),'- a');assert.equal(await at('- a|','task'),'- [ ] a');assert.equal(await at('## a|','task'),'- [ ] a')
  await at('|','task');await p.keyboard.type('milk');await p.keyboard.press('Enter');await p.keyboard.type('tea');await wait(p);assert.equal(await value(),'- [ ] milk\n- [ ] tea','checklists continue')
  assert.equal(await at(S+'a\n\nb'+E,'quote'),'> a\n> \n> b');assert.equal(await at(S+'a\n\nb'+E,'quote','quote'),'a\n\nb')
  assert.equal(await at('text|\nnext','table'),'text\n\n| Column 1 | Column 2 |\n| --- | --- |\n|  |  |\n\nnext');await p.keyboard.type('Name');await wait(p);assert.match(await value(),/\| Name \| Column 2 \|/);assert.equal(await p.locator('#page table').count(),1)
  assert.equal(await at('|','diagram'),'```mermaid\nflowchart LR\n  A[Start] --> B[End]\n```');await p.keyboard.type('Go');await wait(p,500);assert.match(await p.textContent('.drawing'),/Go/)
  assert.equal(await at('|','codeBlock'),'```\n\n```');assert.equal(await at('p\n'+S+'let a\nlet b'+E+'\nq','codeBlock'),'p\n\n```\nlet a\nlet b\n```\n\nq');await p.keyboard.type('js');await wait(p);assert.match(await value(),/```js\nlet a/)
  assert.equal(await at('see docs|','link'),'see [docs]()')
  await at('a|','bold');await p.locator('.cm-content').focus();await p.keyboard.press('Control+z');await wait(p,60);assert.equal(await value(),'a')
  // It shows the formatting at the cursor and works from the keyboard
  const state=()=>p.evaluate(()=>[document.querySelector('#level').value,...[...document.querySelectorAll('#toolbar [aria-pressed=true]')].map(b=>b.dataset.cmd)].join())
  await at('> - [ ] **b *o|ld***');await wait(p,80);assert.equal(await state(),'0,bold,italic,task,quote')
  await at('### `co|de`');await wait(p,80);assert.equal(await state(),'3,code');await at('```\n# **n|o**\n```');await wait(p,80);assert.equal(await state(),'0')
  await at('wo|rd');await p.focus('#level');await p.keyboard.press('ArrowRight');assert.equal(await p.evaluate(()=>document.activeElement.dataset.cmd),'bold');assert.equal(await p.inputValue('#level'),'0')
  await p.keyboard.press('Enter');await wait(p,60);assert.equal(await value(),'**word**')
  assert.equal(await p.locator('#toolbar [tabindex="0"]').count(),1)
  // It can be hidden, and never shows for read-only documents
  await p.click('#format');await p.click('#tabEditor');await p.click('#toolbarOn');await p.click('#gutter');assert(!await p.isVisible('#toolbar'));assert.equal(await p.locator('.cm-lineNumbers').count(),1)
  await wait(p,200);const saved=await p.evaluate(()=>window.saved);assert(saved.gutter&&!saved.toolbar)
  await show('a\nb\nc');assert.equal(await p.locator('.cm-lineNumbers .cm-gutterElement:visible').last().innerText(),'3')
  const y=await open('a',{saved:{split:true},readOnly:true});assert(!await y.p.isVisible('#toolbar'))
  return[x,y]
 },
 async 'export menu'(){
  const doc='---\na: 1\n---\n# Báo cáo Q&A\n\n[go](#phần-hai) [w](https://e.com) [f](x.md) **b** `c` ==m==\n\n> [!NOTE]\n> hi\n\n- [x] done\n- [ ] todo\n\n| A | B |\n|---|--:|\n| 1 | 2 |\n\n```js\nlet a=1\nlet b\n```\n\n```mermaid\nflowchart LR\n A[Đầu] --> B[Cuối]\n```\n\n```mermaid\nnope\n```\n\n$x^2$\n\n$$y$$\n\n![p](https://e.com/a.png) ![l](l.png)\n\n## Phần hai\n'
  const x=await open(doc,{saved:{imagesNote:true}}),{p}=x
  await p.click('#export');assert.equal(await p.evaluate(()=>document.activeElement.id),'saveHtml');await p.selectOption('#exportTheme','dark');await p.click('#saveHtml');await p.waitForFunction(()=>saves.length)
  let s=await p.evaluate(()=>saves[0]);assert.equal(s.name,'Báo-cáo-Q-A.html');assert(!await p.isVisible('#share'));assert.equal(await p.evaluate(()=>document.activeElement.id),'export')
  assert.equal(await p.getAttribute('body','data-theme'),'light','the view keeps its colors')
  const out=await x.browser.newPage();await out.route('https://**',r=>r.abort());await out.setContent(s.data)
  assert.equal(await out.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(13, 17, 23)');assert.equal(await out.evaluate(()=>getComputedStyle(document.querySelector('.drawing .node rect')).fill),'rgb(37, 57, 87)','diagrams follow the page color')
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.drawing .node rect')).fill),'rgb(238, 244, 255)')
  await out.click('a >> nth=0');assert(await out.evaluate(()=>document.querySelector(':target')?.textContent==='Phần hai'))
  await wait(p,200);assert.equal(await p.evaluate(()=>window.saved.exportTheme),'dark')
  // Formatted copy
  await p.evaluate(()=>{window.rich=null;document.addEventListener('copy',e=>setTimeout(()=>0),false);const set=DataTransfer.prototype.setData;DataTransfer.prototype.setData=function(type,v){(window.rich??={})[type]=v;return set.call(this,type,v)}})
  await p.click('#export');await p.click('#copyRich');await p.waitForFunction(()=>window.rich?.['text/html']);const rich=await p.evaluate(()=>rich)
  assert.equal(rich['text/plain'],doc);assert.equal(await p.innerText('#notice'),'Copied. Paste it into your document.')
  await out.setContent(rich['text/html'])
  const got=await out.evaluate(()=>({text:document.body.innerText,h:document.querySelector('h1').outerHTML,png:document.querySelector('img[src^="data:image/png"]')?.naturalWidth,links:[...document.querySelectorAll('a')].map(a=>a.href),pre:[...document.querySelectorAll('pre')].map(e=>e.textContent),left:document.querySelectorAll('button,svg,input,[class],[data-line],[id]').length,cell:document.querySelector('td:last-child').style.textAlign}))
  assert.equal(got.h,'<h1>Báo cáo Q&amp;A</h1>');assert(got.png>100);assert.deepEqual(got.links,['https://e.com/']);assert.deepEqual(got.pre,['let a=1\nlet b','nope']);assert.equal(got.left,0);assert.equal(got.cell,'right')
  for(const part of ['☑ done','☐ todo','$x^2$','$$y$$','[l]','Note'])assert(got.text.includes(part),part+'\n'+got.text);assert(!/a: 1/.test(got.text))
  // Diagram images
  await p.click('.expand');await p.click('#savePng');await p.waitForFunction(()=>saves.length===2);assert(await p.locator('#viewer #notice').isVisible(),'the message shows above the viewer')
  const png=await p.evaluate(async()=>{const {name,data}=saves[1],b=new Uint8Array(data);let bin='';b.forEach(c=>bin+=String.fromCharCode(c));const i=new Image();i.src='data:image/png;base64,'+btoa(bin);await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let ink=0;for(let k=0;k<d.length;k+=4)if(d[k]<120)ink++;return{name,w:i.width,h:i.height,ink,view:document.querySelector('#page .drawing svg').viewBox.baseVal.width}})
  assert.equal(png.name,'Báo-cáo-Q-A-diagram.png');assert(Math.abs(png.w-png.view*2)<3);assert(png.ink>200,'text and lines are drawn')
  await p.click('#saveSvg');await p.waitForFunction(()=>saves.length===3);const svg=await p.evaluate(()=>saves[2]);assert.equal(svg.type,'image/svg+xml')
  assert(await p.evaluate(t=>{const d=new DOMParser().parseFromString(t,'image/svg+xml');return !d.querySelector('parsererror')&&d.documentElement.getAttribute('width')>50&&d.documentElement.textContent.includes('Cuối')},svg.data))
  await p.keyboard.press('Escape');assert(!await p.isVisible('#viewer'))
  return[x]
 },
 async 'reading fonts and themes'(){
  const x=await open('# A\n\ntext'),{p}=x,font=()=>p.evaluate(()=>getComputedStyle(page).fontFamily)
  await p.click('#format');assert.match(await font(),/^"Inter/)
  await p.selectOption('#font','serif');assert.match(await font(),/^"Source Serif/);await p.selectOption('#font','mono');assert.match(await font(),/Cascadia/)
  await p.click('[data-theme=paper]');assert.match(await font(),/Cascadia/);await p.selectOption('#font','auto');assert.match(await font(),/^"Source Serif/)
  for(const [id,bg] of [['nord','rgb(46, 52, 64)'],['contrast','rgb(0, 0, 0)']]){await p.click('button[data-theme='+id+']');assert.equal(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor),bg)}
  await wait(p,200);const saved=await p.evaluate(()=>window.saved),y=await open('# A',{saved:{...saved,font:'serif'}});assert.equal(await y.p.getAttribute('body','data-theme'),'contrast');assert.equal(await y.p.getAttribute('body','data-font'),'serif')
  // Tabs work from the keyboard
  await p.focus('#tabPage');await p.keyboard.press('ArrowRight');assert(await p.isVisible('#axis')&&!await p.isVisible('#themes'));assert.equal(await p.evaluate(()=>document.activeElement.id),'tabEditor')
  await p.keyboard.press('Escape');await p.click('#format');assert.equal(await p.evaluate(()=>document.activeElement.id),'tabEditor');return[x,y]
 },
 async 'mode keys and shortcut sheet'(){
  const x=await open('# A\n\ntext'),{p}=x,mode=()=>p.evaluate(()=>[!source.hidden,bar.hidden].join())
  await p.keyboard.press('Alt+2');assert.equal(await mode(),'true,false');await p.keyboard.type('hi?');await wait(p);assert.match(await x.value(),/hi\?/);assert(!await p.isVisible('#keys'),'typing ? in the editor is text')
  await p.keyboard.press('Alt+3');assert.equal(await mode(),'false,true');await p.keyboard.press('Alt+3');assert.equal(await mode(),'true,false');await p.keyboard.press('Alt+3');await p.keyboard.press('Alt+1');assert.equal(await mode(),'false,false')
  await p.keyboard.press('?');assert(await p.isVisible('#keys'));assert.match(await p.innerText('#keys'),/Keyboard shortcuts[\s\S]*Alt\s*2[\s\S]*Ctrl\s*K/);await p.keyboard.press('Escape');assert(!await p.isVisible('#keys'))
  await p.click('#help');await p.mouse.click(5,5);assert(!await p.isVisible('#keys'));await p.click('#format');await p.click('#prefsKeys');assert(await p.isVisible('#keys')&&!await p.isVisible('#prefs'));return[x]
 },
 async 'labels and toolbar fit'(){
  const all=[]
  for(const locale of ['en','vi']){
    const x=await open('# A\n\ntext',{width:1000,height:800,locale}),{p}=x;all.push(x)
    // A label is cut when it is wider than its button, or its option is wider than the select
    const cut=box=>p.evaluate(box=>{
      const c=document.createElement('canvas').getContext('2d'),bad=[]
      for(const e of document.querySelectorAll(box+' :is(button,select,.setting>span)')){
        if(!e.offsetWidth)continue
        const s=getComputedStyle(e)
        if(e.scrollWidth>e.clientWidth+1)bad.push(e.id||e.textContent)
        if(e.matches('.foot button')&&e.offsetHeight>34)bad.push(e.id+' wraps')
        if(e.matches('select')){c.font=s.font;for(const o of e.options)if(c.measureText(o.text).width+parseFloat(s.paddingLeft)+20>e.clientWidth)bad.push(e.id+': '+o.text)}
      }
      return bad},box)
    await p.click('#export');assert.deepEqual(await cut('#share'),[],locale)
    await p.click('#format');assert.deepEqual(await cut('#prefs'),[],locale);await p.click('#tabEditor');assert.deepEqual(await cut('#prefs'),[],locale)
    await p.keyboard.press('Escape');await p.click('#split')
    for(const [width,rows] of [[1000,1],[900,1],[420,1],[340,2]]){
      await p.setViewportSize({width,height:800});await wait(p,120)
      const got=await p.evaluate(()=>{const t=document.getElementById('toolbar'),b=[...t.querySelectorAll('button')].map(e=>e.getBoundingClientRect());return{rows:new Set(b.map(r=>Math.round(r.top))).size,small:Math.min(...b.map(r=>r.width))>=24,inside:b.every(r=>r.right<=t.getBoundingClientRect().right)}})
      assert.deepEqual(got,{rows,small:true,inside:true},locale+' '+width)}
    assert.deepEqual(await cut('#toolbar'),[],locale)
  }
  return all
 },
 async 'word count'(){
  const x=await open('---\na: b c d\n---\n# One two\n\nIt\'s a re-run, 3.5 km\n\n```\nnot counted\n```\n\n你好\n\n![no](a.png)',{saved:{toc:true,imagesNote:true}}),{p}=x
  await wait(p,400);assert.equal(await p.innerText('#stats'),'9 words · 1 min read')
  await x.show('word '.repeat(2200));await wait(p,400);assert.equal(await p.innerText('#stats'),'2,200 words · 10 min read')
  await x.show('');await wait(p,400);assert(!await p.isVisible('#stats'))
  const y=await open('từ '.repeat(1300),{saved:{toc:true},locale:'vi'});await wait(y.p,400);assert.equal(await y.p.innerText('#stats'),'1.300 từ · đọc khoảng 6 phút');return[x,y]
 }}
const failed=[]
await Promise.all(Object.entries(cases).map(async([name,run])=>{
 try{for(const x of await run()){assert.deepEqual(x.errors,[]);await x.browser.close()}}
 catch(e){failed.push(name+': '+(e.stack||e).split('\n').filter(l=>!/node:internal/.test(l)).slice(0,14).join('\n'))}
}))
if(failed.length){console.log(failed.join('\n\n'));process.exit(1)}
console.log(Object.keys(cases).join(', ')+' OK')

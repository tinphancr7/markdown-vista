import assert from 'node:assert/strict'
import {open} from './harness.mjs'
const wait=(p,n=260)=>p.waitForTimeout(n)
const cases={
 async 'undo from the preview'(){
  const mixed='- [ ] one\r\n- [ ] two\n\n'+'text\n\n'.repeat(60)+'- [ ] last\n'
  const x=await open(mixed),{p,value}=x,box=n=>p.locator('.task-list-item-checkbox').nth(n)
  await box(0).click();await box(1).click();await wait(p,60)
  await p.keyboard.press('Control+z');await wait(p,60);assert.equal(await value(),mixed.replace('[ ] one','[x] one'))
  await p.keyboard.press('Control+z');await wait(p,60);assert.equal(await value(),mixed,'line endings stay as they were')
  await p.keyboard.press('Control+z');assert.equal(await value(),mixed)
  await p.keyboard.press('Control+y');await wait(p,60);assert.equal(await value(),mixed.replace('[ ] one','[x] one'))
  await p.keyboard.press('Control+Shift+z');await wait(p,60);assert((await value()).includes('[x] two'))
  // An agent moves the line, then the tick is undone
  await p.evaluate(()=>replace('# New\n\nintro\n\n'+session.value));await x.ready();await p.locator('#view').focus()
  await p.keyboard.press('Control+z');await wait(p,60);assert((await value()).includes('[ ] two')&&(await value()).includes('[x] one')&&(await value()).includes('intro'))
  // The undone place scrolls into view
  await box(2).click();await p.evaluate(()=>{view.scrollTop=0});await p.locator('#view').focus();await p.keyboard.press('Control+z');await wait(p,120)
  assert(await box(2).evaluate(e=>{const r=e.getBoundingClientRect();return r.top>54&&r.bottom<innerHeight}),'shows the undone task')
  // Ticks made before and after opening the editor share one history
  const y=await open('- [ ] a\n- [ ] b\n'),q=y.p,tick=n=>q.locator('.task-list-item-checkbox').nth(n)
  await tick(0).click();await q.click('#split');await wait(q);await tick(1).click();await wait(q)
  assert.equal(await y.value(),'- [x] a\n- [x] b\n')
  await q.keyboard.press('Control+z');await wait(q);assert.equal(await y.value(),'- [x] a\n- [ ] b\n')
  await q.locator('.cm-content').focus();await q.keyboard.press('Control+z');await wait(q);assert.equal(await y.value(),'- [ ] a\n- [ ] b\n')
  await q.keyboard.press('Control+y');await wait(q);await q.keyboard.press('Control+y');await wait(q);assert.equal(await y.value(),'- [x] a\n- [x] b\n')
  const r=await open('- [ ] a',{readOnly:true});await r.p.locator('#view').focus();await r.p.keyboard.press('Control+z');assert.equal(await r.p.evaluate(()=>changes.length),0)
  return[x,y,r]
 },
 async 'remembered view'(){
  const x=await open('# A\n\n## B'),{p}=x
  await p.click('#split');await p.click('#outline');await wait(p,200)
  const saved=await p.evaluate(()=>window.saved);assert(saved.split&&saved.toc)
  const y=await open('# A\n\n## B',{saved});assert(await y.p.isVisible('#source')&&await y.p.isVisible('#toc'));assert.equal(await y.p.getAttribute('#split','aria-pressed'),'true')
  assert.equal(await y.p.evaluate(()=>document.activeElement===document.body),true,'opening does not take focus')
  // Focused reading is temporary; narrow windows fold the contents away and wide ones bring them back
  await y.p.click('#read');await wait(y.p,200);await y.p.keyboard.press('Escape');assert(await y.p.isVisible('#source')&&await y.p.isVisible('#toc'))
  await y.p.setViewportSize({width:700,height:700});await wait(y.p,150);assert(!await y.p.isVisible('#toc'))
  await y.p.setViewportSize({width:1100,height:700});await wait(y.p,150);assert(await y.p.isVisible('#toc'))
  // Another tab changed the theme meanwhile: saving here keeps it
  await y.p.evaluate(s=>{window.saved={...s,theme:'paper'}},saved);await y.p.click('#preview');await wait(y.p,200)
  assert.deepEqual(await y.p.evaluate(()=>[window.saved.theme,window.saved.split]),['paper',false])
  const r=await open('# A',{saved,readOnly:true});assert(!await r.p.isVisible('#notice'))
  return[x,y,r]
 },
 async 'diagrams while typing'(){
  const x=await open('# D\n\n```mermaid\nflowchart TD\n  A[Start] --> B[Mid]\n  B --> C[End]\n```\n\nafter'),{p}=x
  await p.click('#split');await p.locator('.cm-line',{hasText:'B --> C'}).click();await p.keyboard.press('End')
  const height=()=>p.evaluate(()=>Math.round(document.querySelector('.diagram').getBoundingClientRect().height)),before=await height()
  await p.evaluate(()=>{window.lost=0;new MutationObserver(()=>{if(!document.querySelector('.drawing svg'))lost++}).observe(page,{childList:true,subtree:true})})
  await p.keyboard.type('\nC --> D[Ne',{delay:60});await wait(p,1300)
  assert.equal(await height(),before,'no jump');assert.equal(await p.evaluate(()=>lost),0,'drawing never disappears')
  assert.match(await p.textContent('.diagram figcaption'),/could not read: C --> D\[Ne Last working/)
  await p.evaluate(()=>events.theme({colorScheme:'dark'}));await wait(p,200);assert.equal(await p.locator('.stale figcaption').count(),1)
  await p.keyboard.type('w]');await wait(p,500)
  assert.equal(await p.locator('.stale,.diagram figcaption').count(),0);assert(await p.evaluate(()=>document.querySelector('.drawing').textContent.includes('New')))
  await x.show('```mermaid\nsequenceDiagram\n A->>B: hi\n foo bar\n```');assert.match(await p.textContent('figcaption'),/read: foo bar$/);assert(await p.isVisible('.diagram pre'))
  await x.show('```mermaid\n%% note\nflowchart LR\n A --> \n```');assert.match(await p.textContent('figcaption'),/Check its syntax/)
  return[x]
 },
 async 'editor keys'(){
  const x=await open('x'),{p,value,show}=x
  await p.click('#split')
  const at=async(text,line,...keys)=>{await show('reset');await show(text);await p.locator('.cm-content').focus();await p.keyboard.press('Control+Home');for(let i=0;i<line;i++)await p.keyboard.press('ArrowDown');await p.keyboard.press('End');for(const k of keys)await p.keyboard.press(k);await wait(p,60);return value()}
  assert.equal(await at('- a\n- b\n  - c\n- d',1,'Tab'),'- a\n  - b\n    - c\n- d','children move along')
  assert.equal(await at('- a\n  - b\n    - c\n- d',1,'Shift+Tab'),'- a\n- b\n  - c\n- d')
  assert.equal(await at('- a\n- b',0,'Tab'),'- a\n- b','a first item has no parent')
  assert.equal(await at('- a\n  - b',1,'Tab'),'- a\n  - b','one level below the parent at most')
  assert.equal(await at('1. a\n2. b\n3. c',1,'Tab'),'1. a\n   1. b\n3. c')
  await wait(p);assert.equal(await p.locator('#page ol ol li').count(),1,'renders as a nested list')
  assert.equal(await at('1. a\n   1. b\n3. c',1,'Shift+Tab'),'1. a\n2. b\n3. c')
  assert.equal(await at('- a\n- b\n- c\n- d',1,'Home','Shift+ArrowDown','Shift+End','Tab'),'- a\n  - b\n  - c\n- d')
  assert.equal(await at('- [ ] a\n- [ ] b',1,'Tab'),'- [ ] a\n  - [ ] b')
  assert.equal(await at('plain',0,'Tab'),'plain  ');assert.equal(await at('- a',0,'Enter','Tab'),'- a\n  - ')
  await at('- a',0,'Escape','Tab');assert(!await p.evaluate(()=>document.activeElement.closest('#source')),'Escape then Tab leaves the editor')
  assert.equal(await at('see docs',0,'Control+k'),'see [docs]()');await p.keyboard.type('u');await wait(p);assert.equal(await value(),'see [docs](u)')
  assert.equal(await at('https://e.com/a',0,'Shift+Home','Control+k'),'[](https://e.com/a)');await p.keyboard.type('t');await wait(p);assert.equal(await value(),'[t](https://e.com/a)')
  // Front matter is not coloured as a heading, and lists still continue after it
  assert.equal(await at('---\nowner: Docs\nstatus: draft\n---\n- a',4,'Enter'),'---\nowner: Docs\nstatus: draft\n---\n- a\n- ')
  assert(await p.evaluate(()=>[...document.querySelectorAll('.cm-line')].slice(1,3).every(l=>[l,...l.querySelectorAll('*')].every(e=>getComputedStyle(e).fontWeight<600))))
  await at('---\n\n# Title\n\ntext',2);assert(await p.evaluate(()=>[...document.querySelectorAll('.cm-line')][2].querySelector('span')&&getComputedStyle([...document.querySelectorAll('.cm-line')][2].querySelector('span:last-child')).fontWeight>=700),'a leading rule is not front matter');assert.equal(await p.locator('.cm-line.meta').count(),0)
  // Orca's editor font
  assert.deepEqual(await p.evaluate(()=>{const s=getComputedStyle(document.querySelector('.cm-content'));return[s.fontFamily,s.fontSize]}),['Consolas, monospace','15px'])
  await p.evaluate(()=>events['editor.typography.changed']({cssFontFamily:'monospace',fontSize:18,lineHeight:30,fontWeight:'500',fontLigatures:true}));assert.deepEqual(await p.evaluate(()=>{const s=getComputedStyle(document.querySelector('.cm-content'));return[s.fontSize,s.lineHeight,s.fontWeight]}),['18px','30px','500'])
  return[x]
 },
 async 'finding the way'(){
  const long='# A\n\n[go](#z) and [file](docs/api.md)\n\n'+'para one two\n\n'.repeat(70)+'## Z\n\nalpha beta alpha gamma\n\n```js\nlet a=1\nlet target=2\n```\n\n'+'tail\n\n'.repeat(60)
  const x=await open(long),{p}=x,top=()=>p.evaluate(()=>view.scrollTop)
  await p.evaluate(()=>{view.scrollTop=40});await wait(p,60);assert(!await p.isVisible('#back'))
  await p.click('#page a >> nth=0');await wait(p,60);assert(await top()>1500);assert(await p.isVisible('#back'))
  await p.click('#back');await wait(p,60);assert(Math.abs(await top()-40)<3);assert(!await p.isVisible('#back'))
  await p.click('#page a >> nth=0');await wait(p,60);await p.keyboard.press('Alt+ArrowLeft');await wait(p,60);assert(Math.abs(await top()-40)<3)
  // Links to files offer their path
  await p.click('#page a >> nth=1');assert(await p.isVisible('#notice button'));await wait(p,3500);await p.click('#notice button');assert.equal(await p.evaluate(()=>copies.at(-1)),'docs/api.md');assert.equal(await p.innerText('#notice'),'Copied')
  assert(await p.isVisible('#page'),'the document stays')
  // Double-click finds the source, and the preview does not move
  await p.dblclick('#page h1');assert(!await p.isVisible('#source'))
  await p.click('#split');await p.evaluate(()=>{document.querySelector('#page h2').scrollIntoView()});await wait(p,200)
  const picked=()=>p.evaluate(()=>getSelection().toString()),before=await top()
  const word=async(sel,text,nth)=>{const r=await p.evaluate(([sel,text,nth])=>{const w=document.createTreeWalker(document.querySelector(sel),4);let n,all='';const r=document.createRange();while(n=w.nextNode()){let i=-1;while((i=n.data.indexOf(text,i+1))>=0)if(!nth--){r.setStart(n,i);r.setEnd(n,i+text.length);const b=r.getBoundingClientRect();return[b.x+b.width/2,b.y+b.height/2]}}},[sel,text,nth]);await p.mouse.dblclick(...r);await wait(p,250)}
  await word('#page h2 + p','alpha',1);assert.equal(await picked(),'alpha')
  assert.equal(await p.evaluate(()=>{const r=document.createRange(),s=getSelection(),l=s.anchorNode.parentElement.closest('.cm-line');r.setStart(l,0);r.setEnd(s.getRangeAt(0).startContainer,s.getRangeAt(0).startOffset);return r.toString()}),'alpha beta ','the second one')
  assert(Math.abs(await top()-before)<2,'preview stays')
  await word('#page .block code','target',0);assert.equal(await p.textContent('.cm-activeLine'),'let target=2')
  return[x]
 },
 async 'images, tables and empty documents'(){
  const x=await open('![Pic](https://e.com/a.png)\n\n<img src="//e.com/w.png" width="120" height="40">\n\n![Loc](img/b.png)\n\n![x](javascript:alert(1))\n'),{p}=x
  assert(await p.isVisible('#notice'));await wait(p,300);await p.click('#notice button');await wait(p,200);assert(await p.evaluate(()=>window.saved.imagesNote))
  await p.click('.imgref >> nth=2');assert.match(await p.innerText('#notice'),/does not let plugins load/)
  await p.click('#export');await p.click('#saveHtml');await p.waitForFunction(()=>window.html);const html=await p.evaluate(()=>window.html)
  const out=await x.browser.newPage(),asked=[];await out.route('**/*',r=>{asked.push(r.request().url());r.abort()});await out.setContent(html);await wait(out,150)
  assert.deepEqual(asked.sort(),['https://e.com/a.png','https://e.com/w.png']);assert.deepEqual(await out.locator('#page img').evaluateAll(l=>l.map(i=>[i.alt,i.getAttribute('width')])),[['Pic',null],['','120']]);assert.equal(await out.locator('.imgref').count(),1)
  assert(!/Orca/.test(await out.locator('.imgref').first().getAttribute('title')))
  const y=await open('![a](a.png)',{saved:{imagesNote:true}});assert(!await y.p.isVisible('#notice'))
  // A table that fits is shown whole; a wide one keeps its own scrolling
  await y.show('| a | b |\n|-|-|\n'+'| r | v |\n'.repeat(60));assert(await y.p.evaluate(()=>{const g=document.querySelector('.grid');return g.scrollHeight<=g.clientHeight+1&&g.clientHeight>1500&&!g.hasAttribute('tabindex')}))
  await y.p.evaluate(()=>{view.scrollTop=700});assert(await y.p.evaluate(()=>Math.abs(document.querySelector('th').getBoundingClientRect().top-view.getBoundingClientRect().top)<2),'header follows')
  await y.show('|'+' wide column |'.repeat(30)+'\n|'+'-|'.repeat(30)+'\n'+('|'+' v |'.repeat(30)+'\n').repeat(60));assert(await y.p.evaluate(()=>{const g=document.querySelector('.grid');return g.scrollWidth>g.clientWidth&&g.clientHeight<600&&g.tabIndex===0&&view.scrollWidth<=view.clientWidth}))
  // Empty documents
  await y.show('');assert.equal(await y.p.innerText('.empty'),'This document is empty.\n\nStart writing');await y.p.click('.start');await wait(y.p,60)
  assert.match(await y.p.innerText('.empty'),/^Type in the editor/);await y.p.keyboard.type('hi');await wait(y.p);assert.equal(await y.p.innerText('#page'),'hi')
  const r=await open('',{readOnly:true});assert.equal(await r.p.innerText('.empty'),'This document is empty.')
  return[x,y,r]
 },
 async 'contents follow the chosen heading'(){
  // The last sections are too short to reach the top of the page
  const text='# Top\n\n'+'text\n\n'.repeat(30)+['One','Two','Three'].map(n=>'## '+n+'\n\nshort\n\n').join('')
  const x=await open(text,{saved:{toc:true}}),{p}=x,now=()=>p.locator('[aria-current]').innerText()
  for(const name of ['One','Three','Two','Top','Two']){await p.locator('.jump',{hasText:name}).click();await wait(p,120);assert.equal(await now(),name)}
  // Outside edits keep the choice, scrolling gives it up
  await p.evaluate(()=>replace(session.value.replace('short','brief')));await x.ready();await wait(p,120);assert.equal(await now(),'Two')
  await p.evaluate(()=>{view.scrollTop=0});await wait(p,120);assert.equal(await now(),'Top')
  await p.evaluate(()=>{view.scrollTop=view.scrollHeight});await wait(p,120);assert.equal(await now(),'Three')
  return[x]
 },
 async 'appearance panel'(){
  const x=await open('```js\nlet a\n```',{saved:{theme:'paper',size:20,lang:'vi'}}),{p}=x
  await p.click('#format');await p.click('#reset');await wait(p,200)
  assert.deepEqual(await p.evaluate(()=>[window.saved.theme,window.saved.size,window.saved.lang]),['auto',14,'vi'],'language is kept')
  await p.click('#notice button');await wait(p,200);assert.deepEqual(await p.evaluate(()=>[window.saved.theme,window.saved.size]),['paper',20])
  await p.keyboard.press('Escape')
  for(const width of [320,420]){await p.setViewportSize({width,height:600});await p.evaluate(()=>{back.hidden=false});assert(await p.evaluate(()=>bar.scrollWidth<=innerWidth),'toolbar '+width);await p.click('#format');assert(await p.evaluate(()=>{const r=prefs.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&prefs.scrollWidth<=prefs.clientWidth}),'panel '+width);await p.keyboard.press('Escape')}
  return[x]
 }}
const failed=[]
await Promise.all(Object.entries(cases).map(async([name,run])=>{
 try{for(const x of await run()){assert.deepEqual(x.errors.filter(e=>!/ERR_FAILED/.test(e)),[]);await x.browser.close()}}
 catch(e){failed.push(name+': '+(e.stack||e).split('\n').filter(l=>!/node:internal/.test(l)).slice(0,14).join('\n'))}
}))
if(failed.length){console.log(failed.join('\n\n'));process.exit(1)}
console.log(Object.keys(cases).join(', ')+' OK')

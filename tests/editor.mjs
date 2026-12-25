import assert from 'node:assert/strict'
import {open} from './harness.mjs'
const long=Array.from({length:60},(_,i)=>'## H'+i+'\n\nParagraph '+i).join('\n\n')
const x=await open(long),{browser,p,errors,show,value}=x
const key=k=>p.keyboard.press(k),pause=(n=230)=>p.waitForTimeout(n)
try{
 await p.click('#split');await p.locator('.cm-content').focus()
 await key('Control+Home');for(let i=0;i<8;i++)await key('ArrowDown')
 await p.keyboard.type('MINE ');await pause()
 // An agent edits above and below the cursor
 await p.evaluate(()=>replace(session.value.replace('Paragraph 0','Agent text\n\nParagraph 0')+'\n\nappended'));await pause()
 const count=await p.evaluate(()=>changes.length)
 await p.keyboard.type('HERE');await pause()
 assert((await value()).includes('MINE HERE## H2'),'cursor stays put')
 assert(await p.evaluate(()=>changes.length)>count)
 for(let i=0;i<4;i++)await key('Control+z');await pause()
 let v=await value()
 assert(!v.includes('MINE')&&v.includes('Agent text')&&v.includes('appended'),'undo only removes own typing')
 // Formatting shortcuts
 await show('one two')
 await key('Control+Home');await key('Control+b');await pause();assert.equal(await value(),'**one** two')
 await key('Control+i');await pause();assert.equal(await value(),'***one*** two')
 await key('Control+b');await pause();assert.equal(await value(),'*one* two')
 await key('Control+i');await pause();assert.equal(await value(),'one two')
 await key('Control+End');await p.keyboard.type(' ');await key('Control+b');await p.keyboard.type('x');await pause();assert.equal(await value(),'one two **x**')
 // Find and replace in the editor
 await key('Control+f');assert(await p.locator('.cm-search').isVisible());await key('Escape');assert(!await p.locator('.cm-search').isVisible())
 await p.click('#preview')
 // Checklists write only their own character, keep line endings and can be undone
 const list='---\nt: 1\n---\r\n# L\r\n\r\n- [ ] one\r\n  - [x] two\r\n\r\n> 1. [ ] three\r\n\nend\n'
 const y=await open(list)
 const box=n=>y.p.locator('.task-list-item-checkbox').nth(n)
 await box(0).click();await pause(80);assert.equal(await y.value(),list.replace('[ ] one','[x] one'))
 assert(await box(0).isChecked()&&await box(0).evaluate(e=>e===document.activeElement),'focus stays')
 await box(1).press('Space');await pause(80);await box(2).click();await pause(80)
 assert.equal(await y.value(),list.replace('[ ] one','[x] one').replace('[x] two','[ ] two').replace('[ ] three','[x] three'))
 await y.p.click('#split');await box(0).click();await pause();assert((await y.value()).includes('[ ] one'))
 await y.p.locator('.cm-content').focus();await y.p.keyboard.press('Control+z');await pause();assert((await y.value()).includes('[x] one'))
 assert.deepEqual(y.errors,[]);await y.browser.close()
 // Read-only documents
 const r=await open('- [ ] a',{readOnly:true})
 await r.p.click('.task-list-item-checkbox');assert(!await r.p.isChecked('.task-list-item-checkbox'))
 await r.p.click('#split');assert(await r.p.isVisible('#notice'));assert.equal(await r.p.evaluate(()=>changes.length),0);await r.browser.close()
 // Find in the preview
 await show('# Tìm kiếm\n\nĐà Lạt và da lat, **đà** *lạt*.\n\n'+'text\n\n'.repeat(80)+'<details>\n<summary>S</summary>\n\nĐà Lạt ẩn\n\n</details>\n\n| a |\n|---|\n'+'| r |\n'.repeat(50)+'| đà lạt cuối |\n')
 await p.locator('#view').focus();await key('Control+f');await p.keyboard.type('da lat');await pause(120)
 assert.equal(await p.textContent('#findCount'),'1/5')
 for(let i=0;i<3;i++)await key('Enter')
 assert.equal(await p.textContent('#findCount'),'4/5');assert(await p.locator('details p').isVisible())
 await key('Enter');assert(await p.evaluate(()=>{const r=[...CSS.highlights.get('find-current')][0].getBoundingClientRect(),g=document.querySelector('.grid').getBoundingClientRect();return r.top>=g.top&&r.bottom<=g.bottom&&r.bottom<innerHeight}))
 await key('Enter');assert.equal(await p.textContent('#findCount'),'1/5');await key('Shift+Enter');assert.equal(await p.textContent('#findCount'),'5/5')
 await p.fill('#findText','đà lạt');await pause(120);assert.equal(await p.textContent('#findCount').then(s=>s.split('/')[1]),'4')
 await p.fill('#findText','zzz');await pause(120);assert.equal(await p.textContent('#findCount'),'No results')
 await key('Escape');assert(!await p.isVisible('#findbar'));assert.equal(await p.evaluate(()=>CSS.highlights.size),0)
 assert.deepEqual(errors,[])
 console.log('Outside edits, undo, shortcuts, checklists, read-only and find OK')
}finally{await browser.close()}

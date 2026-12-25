import assert from 'node:assert/strict'
import {open} from './harness.mjs'
const D={
flow:'flowchart TD\n A[Start here] -->|yes label| B{Decide}\n B --> C((End))',
flowbr:'flowchart LR\n A["Line one<br/>Line two"] --> B',
subgraph:'flowchart TB\n subgraph Group1\n A-->B\n end\n click A "https://x.y"',
styled:'flowchart LR\n A-->B\n style A fill:#f9f,stroke:#333\n classDef k fill:#0f0\n class B k',
sequence:'sequenceDiagram\n participant Alice\n Alice->>Bob: Hello there\n Note right of Bob: thinking\n Bob-->>Alice: Fine',
class:'classDiagram\n class Animal{\n +String name\n +eat()\n }\n Animal <|-- Duck : inherits',
state:'stateDiagram-v2\n [*] --> Idle\n Idle --> Running : begin\n Running --> [*]',
er:'erDiagram\n CUSTOMER ||--o{ ORDER : places\n CUSTOMER {\n string name\n }',
gantt:'gantt\n title Plan\n dateFormat YYYY-MM-DD\n section Alpha\n Task1 :a1, 2026-01-01, 5d\n Task2 :after a1, 5d',
pie:'pie title Pets\n "Dogs" : 40\n "Cats" : 60',
git:'gitGraph\n commit id:"one"\n branch dev\n commit id:"two"\n checkout main\n merge dev',
mindmap:'mindmap\n  root((Center))\n    BranchA\n      Leaf1\n    BranchB',
timeline:'timeline\n title History\n 2020 : Alpha\n 2021 : Beta',
journey:'journey\n title Day\n section Work\n  Coding: 5: Me',
quadrant:'quadrantChart\n title Reach\n x-axis Low --> High\n y-axis Bad --> Good\n CampA: [0.3, 0.6]',
xy:'xychart-beta\n title "Sales"\n x-axis [jan, feb]\n bar [5, 6]',
sankey:'sankey-beta\n\nSrcA,DstB,10\nSrcA,DstC,5',
block:'block-beta\n columns 2\n BlkA BlkB',
kanban:'kanban\n  Todo\n    [Write docs]\n  Done\n    [Ship it]',
arch:'architecture-beta\n group api(cloud)[MyApi]\n service db(database)[MyDatabase] in api\n service srv(server)[MyServer] in api\n db:L -- R:srv',
c4:'C4Context\n title Sys\n Person(a, "Cust", "desc")\n System(b, "Bank", "desc")\n Rel(a, b, "Uses")',
req:'requirementDiagram\n requirement test_req {\n id: 1\n text: the text\n risk: high\n verifymethod: test\n }',
init:'%%{init: {"theme":"forest"}}%%\nflowchart LR\n A-->B',
front:'---\ntitle: My title\n---\nflowchart LR\n A-->B'}
const expect={flow:['Start here','yes label','Decide','End'],flowbr:['Line one','Line two'],subgraph:['Group1'],styled:['A','B'],sequence:['Alice','Hello there','thinking'],class:['Animal','name','eat','Duck','inherits'],state:['Idle','Running','begin'],er:['CUSTOMER','ORDER','places','name'],gantt:['Plan','Alpha','Task1'],pie:['Pets','Dogs'],git:['one','two','dev'],mindmap:['Center','BranchA','Leaf1'],timeline:['History','Alpha'],journey:['Day','Coding'],quadrant:['Reach','CampA'],xy:['Sales','jan'],sankey:['SrcA','DstB'],block:['BlkA'],kanban:['Todo','Write docs'],arch:['MyApi','MyDatabase'],c4:['Cust','Bank'],req:['test_req','the text'],init:['A'],front:['My title','A']}

D.evil='%%{init: {"securityLevel":"loose","htmlLabels":true,"themeCSS":"} body{display:none} #x{","flowchart":{"htmlLabels":true}}}%%\nflowchart LR\n A["<img src=x onerror=alert(1)>Label"]-->B';expect.evil=['Label','B']
const {browser,p,errors,show}=await open('# x',{width:1000,height:900})
try{
 for(const [k,src] of Object.entries(D)){
  await show('# '+k+'\n\n```mermaid\n'+src+'\n```')
  const r=await p.evaluate(()=>{const s=document.querySelector('.drawing svg');if(!s)return null;const c=s.cloneNode(true);c.querySelectorAll('style').forEach(e=>e.remove());return {text:c.textContent.replace(/\s/g,''),w:s.getBoundingClientRect().width,bad:c.querySelectorAll('foreignObject,script,image,[onerror],a').length}})
  assert(r,k+' was not drawn');assert(r.w>50&&!r.bad,k)
  for(const word of expect[k])assert(r.text.includes(word.replace(/\s/g,'')),k+': '+word)
  assert(await p.isVisible('#bar'))
 }
 await show('```mermaid\n'+D.mindmap+'\n```')
 assert(await p.evaluate(()=>{const n=document.querySelector('.mindmap-node circle').getBoundingClientRect(),t=document.querySelector('.mindmap-node text').getBoundingClientRect();return Math.abs(n.x+n.width/2-t.x-t.width/2)<2}),'root label is centred')
 await show('```mermaid\nnot a diagram\n```');assert(await p.isVisible('.diagram figcaption'))
 await p.evaluate(()=>events.theme({colorScheme:'dark'}));await p.waitForTimeout(150);assert.equal(await p.locator('.diagram figcaption').count(),1)
 assert.deepEqual(errors,[])
 console.log(Object.keys(D).length+' Mermaid diagrams, custom settings and safety OK')
}finally{await browser.close()}

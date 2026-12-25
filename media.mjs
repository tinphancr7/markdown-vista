// Draws the plugin icon, cover and store screenshots into plugin/media.
import {open,launch,root} from './tests/harness.mjs'
const out=root+'plugin/media/'
const mark='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#2f7bf0"/><stop offset="1" stop-color="#123f98"/></linearGradient></defs><rect width="256" height="256" rx="56" fill="url(#g)"/><path d="M54 176V84l38 46 38-46v92" fill="none" stroke="#fff" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/><path d="M160 96h44M160 130h44M160 164h27" fill="none" stroke="#a9ccff" stroke-width="17" stroke-linecap="round"/></svg>'
const doc=`---
owner: Docs team
---
# Trail Notes

A shared plan for the weekend hike. Tick items off as you pack, and press **Ctrl+F** to find anything.

> [!TIP]
> Start before 7:00 to have the ridge to yourselves. :sunrise:

## Route

\`\`\`mermaid
flowchart LR
  A[Car park] --> B[Forest]
  B --> C{Clear sky?}
  C -->|Yes| D[Ridge]
  C -->|No| E[Valley]
\`\`\`

## Packing list

- [x] Water and snacks
- [x] Rain jacket
- [ ] Head torch

## Timing

| Stage | Distance | Climb |
| --- | ---: | ---: |
| Forest | 3.2 km | 180 m |
| Ridge | 4.5 km | 420 m |
| Descent | 3.8 km | −600 m |

At a pace $v$, a distance $d$ takes $t = d / v$ hours.

## Script

\`\`\`typescript
function hours(km: number, pace = 4) {
  return km / pace
}
\`\`\`
`
const b=await launch(),i=await b.newPage({viewport:{width:256,height:256}})
await i.setContent('<style>body{margin:0;background:transparent}svg{display:block}</style>'+mark)
await i.screenshot({path:out+'icon.png',omitBackground:true})
const shots={
 light:[{},async p=>{await p.click('#outline');await p.locator('#view').focus()}],
 dark:[{saved:{theme:'dark'}},async p=>{await p.click('#split')}],
 find:[{saved:{theme:'paper'}},async p=>{await p.click('#search');await p.keyboard.type('ridge');await p.waitForTimeout(150)}]}
await Promise.all(Object.entries(shots).map(async([name,[options,act]])=>{
 const x=await open(doc,{width:1280,height:800,...options});await act(x.p);await x.p.waitForTimeout(300)
 await x.p.screenshot({path:out+name+'.png'});await x.browser.close()}))
const fs=await import('node:fs'),data=n=>'data:image/png;base64,'+fs.readFileSync(out+n+'.png').toString('base64')
await i.setViewportSize({width:1600,height:1000})
await i.setContent('<style>body{margin:0;width:1600px;height:1000px;overflow:hidden;background:linear-gradient(130deg,#eaf2ff,#cfe0fb);font-family:"Segoe UI",system-ui,sans-serif;color:#12305f;position:relative}.top{position:absolute;left:96px;top:78px;display:flex;align-items:center;gap:30px}.top svg{width:112px}h1{font-size:74px;margin:0;letter-spacing:-.03em;line-height:1.1}p{font-size:30px;margin:6px 0 0;color:#3b5a8c}img{position:absolute;border-radius:18px;box-shadow:0 26px 70px #12305f45}</style><div class="top">'+mark+'<div><h1>Markdown Vista</h1><p>Read, navigate and edit Markdown in Orca</p></div></div><img src="'+data('light')+'" style="left:96px;top:270px;width:1060px"><img src="'+data('dark')+'" style="left:690px;top:430px;width:960px">')
await i.waitForTimeout(200)
await i.screenshot({path:out+'cover.jpg',type:'jpeg',quality:88});await b.close()

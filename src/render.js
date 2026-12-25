import {icon,btn} from './ui.js'
import {t as tr} from './i18n.js'
import {rewrite,closeDeeper,image,rtlText} from './html.js'
import MarkdownIt from 'markdown-it'
import footnote from 'markdown-it-footnote'
import deflist from 'markdown-it-deflist'
import sub from 'markdown-it-sub'
import sup from 'markdown-it-sup'
import mark from 'markdown-it-mark'
import tasks from 'markdown-it-task-lists'
import {full as emoji} from 'markdown-it-emoji'
import texmath from 'markdown-it-texmath'
import katex from 'katex'
import hljs from 'highlight.js/lib/common'
import purify from 'dompurify'

// Typing re-renders the document, so formulas and highlighted code are remembered.
const remember=(limit,make)=>{
  const seen=new Map()
  return (key,...args)=>{
    let value=seen.get(key)
    if(value===undefined){
      value=make(...args)
      if(seen.size>=limit)seen.delete(seen.keys().next().value)
      seen.set(key,value)
    }
    return value
  }
}
const formula=remember(3000,(src,options)=>katex.renderToString(src,options))
const math={renderToString:(src,options)=>formula((options.displayMode?'D':'I')+src,src,options)}
const highlight=remember(800,(src,lang)=>hljs.highlight(src,{language:lang,ignoreIllegals:true}).value)

const md = new MarkdownIt({html:true,linkify:true,breaks:false})
  .use(footnote).use(deflist).use(mark).use(sub).use(sup).use(tasks,{enabled:true}).use(emoji,{shortcuts:{}})
  .use(texmath,{engine:math,delimiters:['dollars','brackets'],katexOptions:{trust:false,maxSize:10,maxExpand:800,strict:'ignore'}})
const esc=md.utils.escapeHtml
export {esc}
const checkbox=/^<input class="task-list-item-checkbox"(?: checked="")?(?: disabled="")? ?type="checkbox">$/

function balance(tokens,rtl){
  const out=[],stack=[]
  const html=content=>Object.assign(new tokens[0].constructor('html_block','',0),{content})
  let depth=0
  for(const t of tokens){
    if(t.nesting<0){
      depth--
      const closers=closeDeeper(stack,depth)
      if(closers)out.push(html(closers))
    }
    if(t.type==='html_block')t.content=rewrite(t.content,stack,depth,t.map?.[0]??0,rtl)
    if(t.children)t.children=balanceInline(t.children)
    if(t.nesting>0)depth++
    t.settled=depth===0&&!stack.length
    out.push(t)
  }
  if(stack.length){const end=html(closeDeeper(stack,-1));end.settled=true;out.push(end)}
  return out
}
function balanceInline(children){
  if(!children.some(c=>c.type==='html_inline'))return children
  const out=[],stack=[]
  const html=content=>Object.assign(new children[0].constructor('html_inline','',0),{content})
  let depth=0
  for(const c of children){
    if(c.nesting<0){
      depth--
      const closers=closeDeeper(stack,depth)
      if(closers)out.push(html(closers))
    }
    if(c.type==='html_inline'&&!checkbox.test(c.content))c.content=rewrite(c.content,stack,depth)
    if(c.nesting>0)depth++
    out.push(c)
  }
  if(stack.length)out.push(html(closeDeeper(stack,-1)))
  return out
}
const directional=new Set(['paragraph_open','heading_open','bullet_list_open','ordered_list_open','blockquote_open','td_open','th_open','dt_open','dd_open'])
md.core.ruler.push('document_html',state=>{
  const rtl=state.env.rtl
  state.tokens=balance(state.tokens,rtl)
  // `dir="auto"` ignores children that set their own direction, so read the first letter instead.
  if(rtl)state.tokens.forEach((t,i,all)=>{
    if(!directional.has(t.type))return
    const letter=all.slice(i+1,i+12).find(n=>n.type==='inline')?.content.match(/\p{L}/u)?.[0]
    if(letter)t.attrSet('dir',rtlText.test(letter)?'rtl':'ltr')
  })
})

md.renderer.rules.emoji=(ts,i)=>'<span data-emoji="'+esc(ts[i].markup)+'">'+ts[i].content+'</span>'
md.renderer.rules.image=(ts,i)=>image(esc(ts[i].attrGet('src')||''),esc(ts[i].content||''))
function codeBlock(src,lang,line){
  let code=esc(src)
  if(lang && src.length<120000 && hljs.getLanguage(lang)){
    try{code=highlight(lang+'\n'+src,src,lang)}catch{}
  }
  // Close and reopen highlighter spans across newlines. Numbers use CSS counters.
  const open=[]
  const lines=code.split('\n').map(part=>{
    const before=open.join('')
    for(const [tag] of part.matchAll(/<span[^>]*>|<\/span>/g)){
      if(tag==='</span>')open.pop()
      else open.push(tag)
    }
    return '<span class="cline">'+before+part+'</span>'.repeat(open.length+1)
  }).join('')
  return '<div class="block" data-line="'+line+'"><div class="caption"><span>'+esc(lang||'text')+'</span></div><pre><code>'+lines+'</code></pre></div>'
}
md.renderer.rules.code_block=(ts,i)=>codeBlock(ts[i].content.replace(/\n$/,''),'',ts[i].line)
md.renderer.rules.fence=(ts,i)=>{
  const t=ts[i],lang=t.info.trim().split(/[\s{]/)[0].toLowerCase(),src=t.content.replace(/\n$/,'')
  const line=' data-line="'+t.line+'"'
  if(lang==='mermaid')return '<figure class="diagram"'+line+'><pre>'+esc(src)+'</pre></figure>'
  if(lang==='math'||lang==='latex')return '<section'+line+'>'+math.renderToString(src,{throwOnError:false,displayMode:true,maxExpand:800,maxSize:10})+'</section>'
  return codeBlock(src,lang,t.line)
}
function callout(tokens,i){
  const children=tokens[i+2]?.children, first=children?.[0]
  const match=first?.type==='text' && first.content.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i)
  if(!match)return
  const kind=match[1].toLowerCase()
  tokens[i].attrSet('class','alert '+kind)
  first.content=first.content.slice(match[0].length)
  if(!first.content && children[1]?.type==='softbreak') children.splice(1,1)
  children.unshift({type:'html_inline',content:'<strong class="alertTitle">'+tr(kind)+'</strong>'})
}
/** Splits the document into independent top-level pieces whose HTML does not depend on their position. */
function pieces(tokens,env){
  const out=[]
  let from=0
  tokens.forEach((t,i)=>{
    if(t.type==='blockquote_open')callout(tokens,i)
    if(!t.settled)return
    const slice=tokens.slice(from,i+1)
    from=i+1
    const base=slice.find(s=>s.map)?.map[0]??0
    for(const s of slice)if(s.map){
      s.line=s.map[0]-base
      if(s.nesting===1)s.attrSet('data-line',String(s.line))
    }
    const html=md.renderer.render(slice,md.options,env).replace(/\0(\d+)\0/g,(_,line)=>line-base)
    if(html.trim())out.push({html,base})
  })
  return out
}
const clean=html=>purify.sanitize(html,{ADD_TAGS:['eq','eqn'],FORBID_TAGS:['script','style','iframe','object','embed','form'],RETURN_DOM_FRAGMENT:true})

/** Adds the plugin's controls to freshly rendered elements. */
function decorate(root){
  // The sanitizer unwraps KaTeX's annotation and leaves the TeX source as loose text. Keep it as data instead.
  for(const formula of root.querySelectorAll('.katex')){
    const loose=formula.querySelector('math')?.lastChild
    if(loose?.nodeType!==3)continue
    formula.dataset.tex=loose.data.trim()
    loose.remove()
  }
  for(const p of root.querySelectorAll('p')){
    if(/^\[toc\]$/i.test(p.textContent.trim())&&!p.querySelector('code')){
      const box=document.createElement('div')
      box.className='index'
      if(p.dataset.line)box.dataset.line=p.dataset.line
      p.replaceWith(box)
    }
  }
  for(const h of root.querySelectorAll('h1,h2,h3,h4,h5,h6')){
    describe(h)
    h.insertAdjacentHTML('beforeend',btn('link','anchor',tr('copyAnchor')))
  }
  for(const ref of root.querySelectorAll('.imgref')){
    const remote=/^(https?:)?\/\//i.test(ref.dataset.src)
    ref.insertAdjacentHTML('afterbegin',icon('image'))
    if(!ref.closest('a')){
      ref.title=tr('imageBlocked')+'\n'+ref.dataset.src
      ref.insertAdjacentHTML('beforeend','<span class="hint">'+esc(remote?tr('remoteImage'):tr('localImage',{src:ref.dataset.src}))+'</span>'+btn(remote?'link':'copy','path',tr(remote?'openImage':'copyImage')))
    }
  }
  for(const el of root.querySelectorAll('.alertTitle')){
    const cls=el.closest('.alert')?.classList
    el.insertAdjacentHTML('afterbegin',icon(cls?.contains('tip')?'tip':cls?.contains('warning')||cls?.contains('caution')?'warning':'info'))
  }
  for(const box of root.querySelectorAll('.task-list-item-checkbox')){
    const text=box.closest('li')?.textContent.trim().split('\n')[0]||''
    box.setAttribute('aria-label',tr('task',{name:text.slice(0,90)}))
  }
  for(const table of root.querySelectorAll('table')){
    if(table.parentElement.closest('table'))continue
    const wrap=document.createElement('div')
    wrap.className='grid'
    wrap.tabIndex=0
    wrap.setAttribute('role','region')
    wrap.setAttribute('aria-label',tr('table'))
    table.replaceWith(wrap)
    wrap.append(table)
  }
  for(const cap of root.querySelectorAll('.caption')){
    cap.insertAdjacentHTML('afterbegin',icon('code'))
    cap.insertAdjacentHTML('beforeend',btn('wrap','wrap',tr('wrapLines'))+btn('chevron','fold',tr('foldCode'))+btn('copy','copy',tr('copyCode')))
  }
  for(const figure of root.querySelectorAll('.diagram'))sources.set(figure,{text:figure.textContent})
  root.querySelector('.emptyPreview')?.insertAdjacentHTML('afterend','<button type="button" class="start">'+icon('split')+esc(tr('startWriting'))+'</button>')
}
/** Whether one text is an edit of the other: at least half of it is unchanged around the edit. */
function related(a,b){
  const size=Math.min(a.length,b.length)
  let head=0,tail=0
  while(head<size&&a[head]===b[head])head++
  while(tail<size-head&&a.at(-1-tail)===b.at(-1-tail))tail++
  return (head+tail)*2>=size
}
/** Keeps the last working drawing in place while an edited diagram is redrawn. */
export function keepDrawing(was,now){
  const drawing=was.querySelector('.drawing')
  if(!drawing||!related(sources.get(was)?.text||'',sources.get(now)?.text||''))return
  now.replaceChildren(drawing,...was.querySelectorAll('button.expand'))
}

const headings=new WeakMap(),sources=new WeakMap()
/** GitHub's anchor for a heading: one dash per space, symbols and emoji removed. */
export const slug=text=>text.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu,'').replace(/ /g,'-')
/** Forgives anchors written for other tools that collapse dashes. */
export const looseSlug=text=>text.toLowerCase().replace(/\ufe0f/g,'').replace(/-+/g,'-').replace(/^-|-$/g,'')
function describe(h){
  const copy=h.cloneNode(true)
  for(const el of copy.querySelectorAll('.katex'))el.replaceWith(el.dataset.tex||'')
  const label=copy.textContent.replace(/\s+/g,' ').trim()
  for(const el of copy.querySelectorAll('[data-emoji]'))el.replaceWith(el.dataset.emoji)
  headings.set(h,{label:label||'…',slug:slug(copy.textContent.replace(/\n/g,' '))||'section',level:Number(h.tagName[1])})
}
function outline(page){
  const seen=new Set()
  return [...page.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(node=>{
    const h=headings.get(node)
    let id=h.slug,suffix=1
    while(seen.has(id))id=h.slug+'-'+suffix++
    seen.add(id)
    if(node.id!=='vista-'+id)node.id='vista-'+id
    return {label:h.label,level:h.level,id,node}
  })
}
function fillIndex(box,items){
  box.replaceChildren(...items.map(({label,id,level})=>{
    const a=document.createElement('a')
    a.href='#vista-'+id
    a.textContent=label
    a.style.paddingInlineStart=(level-1)+'em'
    return a
  }))
}

let shown=[],signature
/** Forget what is on the page, so the next render rebuilds everything (used when the language changes). */
export function forget(page){shown=[];signature=null;page.replaceChildren()}
/** Renders into `page`, touching only pieces that changed. */
export function render(text,page,{breaks=false}={}){
  md.set({breaks})
  const normalized=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
  const front=normalized.match(/^(---|\+\+\+)\n([\s\S]*?)\n\1[ \t]*(?:\n|$)/)
  const body=front?'\n'.repeat(front[0].split('\n').length-1)+normalized.slice(front[0].length):normalized
  const env={rtl:rtlText.test(normalized)}
  const next=pieces(md.parse(body,env),env)
  if(front)next.unshift({html:'<details class="properties"><summary>'+esc(tr('meta'))+'</summary><pre>'+esc(front[2])+'</pre></details>',base:0})
  if(!text.trim())next.push({html:'<div class="empty"><p class="emptyPreview">'+esc(tr('empty'))+'</p><p class="emptySplit">'+esc(tr('emptySplit'))+'</p></div>',base:0})

  const limit=Math.min(shown.length,next.length)
  let head=0,tail=0
  while(head<limit&&shown[head].html===next[head].html)head++
  while(tail<limit-head&&shown.at(-1-tail).html===next.at(-1-tail).html)tail++
  const old=shown.slice(head,shown.length-tail),fresh=next.slice(head,next.length-tail)
  const removed=old.flatMap(p=>p.nodes),added=[]
  if(fresh.length){
    const parsed=clean(fresh.map(p=>'<div>'+p.html+'</div>').join(''))
    if(parsed.children.length!==fresh.length)throw Error('Unbalanced document HTML')
    const holder=document.createDocumentFragment()
    ;[...parsed.children].forEach((box,i)=>{
      decorate(box)
      fresh[i].lines=[...box.querySelectorAll('[data-line]')].map(el=>[el,Number(el.dataset.line)])
      fresh[i].nodes=[...box.childNodes]
      added.push(...fresh[i].nodes)
      holder.append(...fresh[i].nodes)
    })
    if(!shown.length)page.replaceChildren(holder)
    else{
      const after=shown.slice(shown.length-tail).find(p=>p.nodes.length)?.nodes[0]||null
      page.insertBefore(holder,after)
    }
  }
  for(const node of removed)node.remove()
  shown=next.map((p,i)=>{
    const known=i<head?shown[i]:i>=next.length-tail?shown[shown.length-next.length+i]:p
    if(known!==p||known.at===undefined){
      if(known.at!==p.base)for(const [el,line] of known.lines)el.dataset.line=line+p.base
      known.at=p.base
    }
    return known
  })
  const items=outline(page)
  const now=items.map(i=>i.level+i.id+'\n'+i.label).join('\n')
  const changed=now!==signature
  signature=now
  for(const box of page.querySelectorAll('.index'))if(changed||!box.childElementCount)fillIndex(box,items)
  return {items,changed,removed,added}
}

let diagramId=0,configured,queue=Promise.resolve()
const recent=new Map()
export const diagramText=figure=>sources.get(figure)?.text||''
const palettes={
 light:{primaryColor:'#eef4ff',primaryTextColor:'#1a3762',primaryBorderColor:'#819fd4',lineColor:'#64819e',edgeLabelBackground:'#ffffff',secondaryColor:'#e6f5f2',tertiaryColor:'#f6f7fc'},
 dark:{darkMode:true,primaryColor:'#253957',primaryTextColor:'#e9f1ff',primaryBorderColor:'#7aa7e8',lineColor:'#93adc5',edgeLabelBackground:'#192636',secondaryColor:'#254039',tertiaryColor:'#253957'},
 paper:{primaryColor:'#f6e7d0',primaryTextColor:'#46311f',primaryBorderColor:'#bd8f63',lineColor:'#86705a',edgeLabelBackground:'#fcf8ee',secondaryColor:'#e8ecd8',tertiaryColor:'#f5efe1'},
 night:{darkMode:true,primaryColor:'#39465a',primaryTextColor:'#e9eef6',primaryBorderColor:'#82b4e0',lineColor:'#a5aec0',edgeLabelBackground:'#20242b',secondaryColor:'#3d4a40',tertiaryColor:'#343a46'},
 nord:{darkMode:true,primaryColor:'#434c5e',primaryTextColor:'#eceff4',primaryBorderColor:'#88c0d0',lineColor:'#b5bfd0',edgeLabelBackground:'#3b4252',secondaryColor:'#46544e',tertiaryColor:'#3b4252'},
 contrast:{darkMode:true,primaryColor:'#00325c',primaryTextColor:'#ffffff',primaryBorderColor:'#7cc4ff',lineColor:'#e0e0e0',edgeLabelBackground:'#000000',secondaryColor:'#0c3a22',tertiaryColor:'#1c1c1c'}}
// A diagram may choose its theme and layout, but not loosen these.
const secure=['secure','securityLevel','startOnLoad','maxTextSize','maxEdges','suppressErrorRendering','htmlLabels','themeCSS','fontFamily','altFontFamily','dompurifyConfig','deterministicIds','logLevel']
/** Keeps only CSS rules that apply inside the diagram itself. */
function scopeStyles(svg,id){
  for(const el of svg.querySelectorAll('style')){
    const sheet=new CSSStyleSheet()
    sheet.replaceSync(el.textContent)
    el.textContent=[...sheet.cssRules].filter(r=>r instanceof CSSKeyframesRule||r instanceof CSSStyleRule&&r.selectorText.split(',').every(s=>s.trim().startsWith('#'+id))).map(r=>r.cssText).join('\n')
  }
}
/** The line of the diagram that Mermaid could not read, when it can be told reliably. */
function badLine(src,error){
  // Mermaid removes comments and settings before counting lines.
  if(/%%|^\s*---/.test(src))return ''
  const n=error?.hash?.loc?.first_line??Number(String(error?.message).match(/error on line (\d+), column/)?.[1])
  return src.split('\n')[n-1]?.trim().slice(0,80)||''
}
/** Draws one diagram in a theme. Mermaid's settings are global, so drawings take turns. */
export function drawing(src,scheme){
  const key=scheme+'\n'+src
  if(recent.has(key))return Promise.resolve(recent.get(key))
  const job=queue.then(async()=>{
    if(recent.has(key))return recent.get(key)
    const engine=globalThis.mermaid
    if(configured!==scheme){
      engine.initialize({startOnLoad:false,theme:'base',themeVariables:palettes[scheme],securityLevel:'strict',htmlLabels:false,secure,
        flowchart:{htmlLabels:false,useMaxWidth:true},suppressErrorRendering:true,maxEdges:350,maxTextSize:40000,
        fontFamily:'Segoe UI, system-ui, sans-serif'})
      configured=scheme
    }
    const {svg}=await engine.render('vistaGraph'+(++diagramId),src)
    const safe=purify.sanitize(svg,{USE_PROFILES:{svg:true,svgFilters:true},FORBID_TAGS:['foreignObject','image','a','script','animate','set'],KEEP_CONTENT:true})
    if(!safe.includes('<svg'))throw Error('Empty diagram')
    if(safe.length<200000){
      if(recent.size>=60)recent.delete(recent.keys().next().value)
      recent.set(key,safe)
    }
    return safe
  })
  queue=job.catch(()=>{})
  return job
}
/** Puts a drawing into its box, with ids of its own. */
export function placeDrawing(box,svgText){
  const id='vistaGraph'+(++diagramId)
  box.innerHTML=svgText.replaceAll(/vistaGraph\d+/g,id)
  const svg=box.querySelector('svg')
  scopeStyles(svg,id)
  // Mermaid 11 places these labels by their centre but leaves them start-aligned.
  for(const label of svg.querySelectorAll('.mindmap-node>.label'))if(/^translate\(0[ ,]/.test(label.getAttribute('transform')||''))
    for(const text of label.querySelectorAll('text'))text.style.textAnchor='middle'
  const width=svg.viewBox.baseVal.width
  if(width>0)svg.style.minWidth=(width*.85)+'px'
}
export async function diagrams(page,scheme,changing,current=()=>true){
  for(const figure of page.querySelectorAll('.diagram')){
    const source=sources.get(figure)
    if(!source||source.scheme===scheme)continue
    const src=source.text
    try{
      const svg=await drawing(src,scheme)
      if(!current())return
      if(!figure.isConnected)continue
      changing(()=>{
        figure.classList.remove('stale')
        figure.innerHTML='<div class="drawing"></div>'+btn('expand','expand',tr('enlarge'))
        placeDrawing(figure.firstElementChild,svg)
      })
    }catch(error){
      if(!current())return
      if(!figure.isConnected)continue
      changing(()=>{
        const code=document.createElement('pre'),msg=document.createElement('figcaption')
        const line=badLine(src,error),drawing=figure.querySelector('.drawing')
        code.textContent=src
        msg.textContent=tr(line?'badLine':'badDiagram')
        if(line){
          const quote=document.createElement('code')
          quote.textContent=line
          msg.append(' ',quote)
        }
        figure.classList.toggle('stale',!!drawing)
        if(drawing){
          figure.querySelector('figcaption')?.remove()
          const note=document.createElement('small')
          note.textContent=tr('lastDrawing')
          msg.append(' ',note)
          figure.append(msg)
        }else figure.replaceChildren(msg,code)
      })
    }
    source.scheme=scheme
  }
}
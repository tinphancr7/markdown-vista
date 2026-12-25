// Everything that leaves the plugin: the HTML file, formatted text for the clipboard and diagram images.
import {t} from './i18n.js'
import {esc,drawing,placeDrawing,diagramText} from './render.js'

const remote=/^(https?:)?\/\//i
/** A copy of the page in a separate document, where adding an image does not start loading it. */
function detach(page){
  const paper=document.implementation.createHTMLDocument(''),clone=paper.importNode(page,true)
  clone.querySelectorAll('button').forEach(b=>b.remove())
  // Browsers can load online images, unlike plugins. Local ones stay labels: their files are not exported.
  for(const ref of clone.querySelectorAll('.imgref')){
    const {src,alt,width,height}=ref.dataset
    ref.title=src
    if(!remote.test(src))continue
    const img=paper.createElement('img')
    img.setAttribute('src',src.startsWith('//')?'https:'+src:src)
    img.alt=alt||''
    img.setAttribute('referrerpolicy','no-referrer')
    if(width)img.setAttribute('width',width)
    if(height)img.setAttribute('height',height)
    ref.replaceWith(img)
  }
  return clone
}
/** Redraws the copy's diagrams in another theme. Diagrams that cannot be drawn stay as they are. */
async function redraw(page,clone,scheme){
  const live=[...page.querySelectorAll('.diagram')],copies=[...clone.querySelectorAll('.diagram')]
  await Promise.all(live.map(async(figure,i)=>{
    if(!figure.querySelector('.drawing')||figure.matches('.stale'))return
    try{
      const svg=await drawing(diagramText(figure),scheme),box=copies[i].querySelector('.drawing')
      placeDrawing(box,svg)
    }catch{}
  }))
}
/** Draws the diagrams ahead of time, so exporting is immediate. */
export const prepare=(page,scheme)=>Promise.all([...page.querySelectorAll('.diagram:not(.stale)')].map(f=>drawing(diagramText(f),scheme).catch(()=>{})))

export const titleOf=page=>page.querySelector('h1')?.textContent.trim()||'Markdown'
export const fileName=(title,ending)=>(title.replace(/[^\p{L}\p{M}\p{N}_-]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,70)||'markdown')+ending

/** The whole document as one HTML file. */
export async function htmlFile(page,css,scheme,config,find){
  const clone=detach(page)
  clone.querySelectorAll('input').forEach(b=>{b.disabled=true})
  clone.querySelectorAll('.folded').forEach(el=>el.classList.remove('folded'))
  clone.querySelectorAll('.fits').forEach(el=>el.classList.remove('fits'))
  clone.querySelectorAll('[tabindex]').forEach(el=>el.removeAttribute('tabindex'))
  for(const a of clone.querySelectorAll('a[href]')){
    const href=a.getAttribute('href')
    if(href.startsWith('#')){
      const target=find(href.slice(1))
      if(target)a.setAttribute('href','#'+target.id)
    }else if(!/^(https?:\/\/|mailto:)/i.test(href))a.removeAttribute('href')
  }
  const now=document.body.dataset
  if(scheme!==now.theme)await redraw(page,clone,scheme)
  const font=config.font==='auto'?(scheme==='paper'?'serif':'sans'):config.font
  const kinds=['standalone',config.wide&&'wide',config.numbers&&'numbered'].filter(Boolean).join(' ')
  const vietnamese=/[ăơưđạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(page.textContent)
  return '<!doctype html><html'+(vietnamese?' lang="vi"':'')+'><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; font-src data:; img-src data: https: http:"><title>'+esc(titleOf(page))+'</title><style>'+css+'</style></head><body class="'+kinds+'" data-theme="'+scheme+'" data-font="'+font+'" style="--size:'+config.size+'px;--leading:'+config.spacing+'">'+clone.outerHTML+'</body></html>'
}

/** Turns a drawn diagram into a standalone SVG file. */
export function svgFile(svg){
  const copy=svg.cloneNode(true),{x,y,width,height}=svg.viewBox.baseVal
  const w=Math.ceil(width||svg.clientWidth||640),h=Math.ceil(height||svg.clientHeight||360)
  copy.removeAttribute('style')
  copy.setAttribute('xmlns','http://www.w3.org/2000/svg')
  copy.setAttribute('viewBox',[x,y,width||w,height||h].join(' '))
  copy.setAttribute('width',w);copy.setAttribute('height',h)
  return {text:new XMLSerializer().serializeToString(copy),width:w,height:h}
}
/** Paints a diagram as PNG, at twice its size unless that would be too large to open. */
export async function paint(svg,background){
  const {text,width,height}=svgFile(svg),scale=Math.min(2,8000/width,8000/height)
  const img=new Image()
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(text)
  await img.decode()
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale))
  const pen=canvas.getContext('2d')
  pen.fillStyle=background
  pen.fillRect(0,0,canvas.width,canvas.height)
  pen.drawImage(img,0,0,canvas.width,canvas.height)
  return {canvas,width,height}
}

const mono='font-family:Consolas,Menlo,monospace'
/** The document as plain, inline-styled HTML that Word and Google Docs understand. */
export async function officeHtml(page){
  const clone=detach(page),paper=clone.ownerDocument
  const make=(tag,style,...children)=>{const el=paper.createElement(tag);if(style)el.setAttribute('style',style);el.append(...children);return el}
  const figures=[...page.querySelectorAll('.diagram')]
  await Promise.all([...clone.querySelectorAll('.diagram')].map(async(copy,i)=>{
    const text=diagramText(figures[i])
    try{
      const box=make('div','')
      placeDrawing(box,await drawing(text,'light'))
      const {canvas,width}=await paint(box.querySelector('svg'),'#ffffff')
      const img=make('img','')
      img.setAttribute('src',canvas.toDataURL('image/png'));img.setAttribute('width',String(Math.min(620,width)));img.alt=text.split('\n')[0]
      copy.replaceWith(make('p','',img))
    }catch{copy.replaceWith(make('pre',mono,text))}
  }))
  clone.querySelectorAll('.properties,.empty').forEach(el=>el.remove())
  for(const ref of clone.querySelectorAll('.imgref'))ref.replaceWith('['+(ref.dataset.alt||ref.dataset.src)+']')
  // Neither program reads web formulas, so paste their source.
  for(const el of clone.querySelectorAll('.katex-display'))el.replaceWith(make('p','text-align:center','$$'+(el.querySelector('.katex')?.dataset.tex||'')+'$$'))
  for(const el of clone.querySelectorAll('.katex'))el.replaceWith('$'+(el.dataset.tex||'')+'$')
  for(const box of clone.querySelectorAll('.task-list-item-checkbox'))box.replaceWith(box.hasAttribute('checked')?'☑ ':'☐ ')
  clone.querySelectorAll('.task-list-item').forEach(li=>li.setAttribute('style','list-style:none'))
  for(const block of clone.querySelectorAll('.block')){
    const text=[...block.querySelectorAll('.cline')].map(l=>l.textContent).join('\n')
    block.replaceWith(make('pre',mono+';font-size:10pt;background:#f6f8fa;padding:8px',text))
  }
  for(const code of clone.querySelectorAll('code'))code.setAttribute('style',mono+';background:#f1f3f5')
  for(const grid of clone.querySelectorAll('.grid')){
    const table=grid.firstElementChild
    table.setAttribute('style','border-collapse:collapse')
    for(const cell of table.querySelectorAll('th,td')){
      const align=cell.style.textAlign||cell.getAttribute('align')
      cell.setAttribute('style','border:1px solid #c8d0d9;padding:4px 9px'+(cell.tagName==='TH'?';background:#f1f4f7;font-weight:bold':'')+(align?';text-align:'+align:''))
    }
    grid.replaceWith(table)
  }
  for(const quote of clone.querySelectorAll('blockquote'))quote.setAttribute('style','border-left:3px solid #b8c2cc;margin-left:0;padding-left:12px')
  for(const title of clone.querySelectorAll('.alertTitle')){title.querySelectorAll('svg').forEach(s=>s.remove());title.after(paper.createElement('br'))}
  for(const box of clone.querySelectorAll('.index'))box.replaceWith(...[...box.children].map(a=>make('p','margin:0',a.textContent)))
  clone.querySelectorAll('mark').forEach(el=>el.setAttribute('style','background:#fff2b3'))
  for(const a of clone.querySelectorAll('a')){
    if(/^(https?:\/\/|mailto:)/i.test(a.getAttribute('href')||''))continue
    a.replaceWith(...a.childNodes)
  }
  for(const el of clone.querySelectorAll('*'))for(const {name} of [...el.attributes])if(/^(data-|aria-|class$|id$|title$|role$|tabindex$|referrerpolicy$)/.test(name))el.removeAttribute(name)
  return '<meta charset="utf-8"><div style="font-family:Calibri,Arial,sans-serif">'+clone.innerHTML+'</div>'
}
/** Puts formatted and plain text on the clipboard. Resolves to false when the browser refuses. */
export function copyRich(html,text){
  const field=document.createElement('textarea')
  field.className='clip';field.readOnly=true;field.value=' '
  field.setAttribute('aria-label',t('copyText'))
  document.body.append(field)
  const back=document.activeElement
  const fill=e=>{
    e.clipboardData.setData('text/html',html)
    e.clipboardData.setData('text/plain',text)
    e.preventDefault();e.stopImmediatePropagation()
  }
  document.addEventListener('copy',fill,{capture:true,once:true})
  field.focus({preventScroll:true});field.select()
  let ok=false
  try{ok=document.execCommand('copy')}catch{}
  document.removeEventListener('copy',fill,{capture:true})
  field.remove()
  back?.focus?.({preventScroll:true})
  return ok
}

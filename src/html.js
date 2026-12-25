// Rewrites HTML written in the document to a small, always balanced subset.
// This keeps user markup from closing or imitating the plugin's own elements;
// DOMPurify still sanitizes the final result.
import {t} from './i18n.js'
const tags=new Set('a abbr b bdi bdo blockquote br caption cite code col colgroup dd del details dfn div dl dt em figcaption h1 h2 h3 h4 h5 h6 hr i ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub summary sup table tbody td tfoot th thead time tr u ul var wbr'.split(' '))
const inline=new Set('a abbr b bdi bdo br cite code del dfn em i ins kbd mark q rp rt ruby s samp small span strong sub sup time u var wbr col colgroup'.split(' '))
const empty=new Set(['br','hr','col','wbr'])
const optionalEnd=new Set(['p','li','td','th','tr','dt','dd'])
const alias={center:'div',font:'span',strike:'s',tt:'code',big:'span'}
const silent=new Set(['picture','source','html','body','figure','article','section','header','footer','main','nav'])
const attributes=new Set(['align','valign','width','height','colspan','rowspan','href','title','start','open','dir','lang','datetime','reversed','cite'])
const pattern=/<!--[\s\S]*?(?:-->|$)|<(\/?)([a-z][a-z0-9-]*)((?:\s+[a-z_:@][\w:.@-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>|</gi
const attribute=/([a-z_:@][\w:.@-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/gi
export const rtlText=/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const quote=value=>value.replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
const plainEsc=value=>value.replace(/&(?!#?\w+;)/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
const read=text=>Object.fromEntries([...text.matchAll(attribute)].map(m=>[m[1].toLowerCase(),m[2]??m[3]??m[4]??'']))
const embedded=/^data:image\/(png|gif|jpeg|webp);base64,/i
/** Offline frames cannot load files or URLs, so other images become labelled chips. `src` and `alt` are already escaped. */
export function image(src,alt,width='',height=''){
  if(embedded.test(src))return '<img src="'+src+'" alt="'+alt+'"'+(/^\d+%?$/.test(width)?' width="'+width+'"':'')+'>'
  const file=src.split(/[?#]/)[0].split('/').pop()
  const size=(name,value)=>/^\d+%?$/.test(value)?' data-'+name+'="'+value+'"':''
  return '<span class="imgref" title="'+src+'" data-src="'+src+'" data-alt="'+alt+'"'+size('width',width)+size('height',height)+'>'+(alt||file||t('image'))+'</span>'
}
const drop=(stack,from)=>stack.splice(from).reverse().map(e=>'</'+e.name+'>').join('')
export const closeDeeper=(stack,depth)=>{
  const from=stack.findIndex(e=>e.depth>depth)
  return from<0?'':drop(stack,from)
}
export function rewrite(raw,stack,depth,line,rtl){
  let out='',last=0
  const block=line!=null
  if(block)raw=raw.replace(/<(script|style)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi,s=>s.replace(/[^\n]/g,''))
  for(const m of raw.matchAll(pattern)){
    out+=raw.slice(last,m.index);last=m.index+m[0].length
    if(m[0]==='<'){out+='&lt;';continue}
    if(!m[2])continue
    const written=m[2].toLowerCase(),name=alias[written]||written
    if(silent.has(name))continue
    if(name==='img'){
      const a=read(m[3])
      out+=image(quote(a.src||''),quote(a.alt||''),a.width,a.height)
      continue
    }
    if(!tags.has(name)){out+=plainEsc(m[0]);continue}
    if(m[1]){
      const at=stack.findLastIndex(e=>e.name===name&&e.depth===depth)
      if(at>=0)out+=drop(stack,at)
      continue
    }
    if(optionalEnd.has(name)&&stack.at(-1)?.name===name&&stack.at(-1).depth===depth)out+=drop(stack,stack.length-1)
    const given=read(m[3])
    let attrs=written==='center'?' align="center"':''
    for(const [key,value] of Object.entries(given)){
      if((key==='id'||key==='name')&&!attrs.includes(' id=')&&/^[^\s"'<>&]+$/.test(value))attrs+=' id="vista-'+value.toLowerCase()+'"'
      else if(attributes.has(key)&&!(key==='align'&&written==='center'))attrs+=' '+key+'="'+quote(value)+'"'
    }
    if(block&&!inline.has(name)){
      // NUL marks a source line that the renderer makes relative; Markdown input never contains it.
      attrs+=' data-line="\0'+(line+raw.slice(0,m.index).split('\n').length-1)+'\0"'
      if(rtl&&!given.dir)attrs+=' dir="auto"'
    }
    out+='<'+name+attrs+'>'
    if(empty.has(name))continue
    if(m[4])out+='</'+name+'>'
    else stack.push({name,depth})
  }
  return out+raw.slice(last)
}

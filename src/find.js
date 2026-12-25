import {$} from './ui.js'
import {t} from './i18n.js'
const blocks='p,li,td,th,dt,dd,h1,h2,h3,h4,h5,h6,summary,figcaption,.cline,pre,text,.caption'
const lower=new Map(),bare=new Map()
function fold(text,accents){
  const cache=accents?lower:bare
  let out=''
  for(let i=0;i<text.length;i++){
    const c=text[i]
    let f=cache.get(c)
    if(f===undefined){
      f=/\s/.test(c)?' ':c.toLowerCase()
      if(!accents&&c>='\u00c0'&&c<'\u2000')f=c==='đ'||c==='Đ'?'d':c.normalize('NFD')[0].toLowerCase()
      if(f.length!==1)f=c
      cache.set(c,f)
    }
    out+=f
  }
  return out
}
/** Find in the preview. Matches are painted with the CSS Highlight API, so the document DOM never changes. */
export function createFind(page,view,reveal){
  const bar=$('findbar'),input=$('findText'),paint=globalThis.CSS?.highlights
  let hits=[],at=-1,timer,back
  function scan(){
    hits=[]
    const query=fold(input.value.normalize('NFC'),true).replace(/ +/g,' ')
    if(!query.trim())return
    // Plain letters match accented ones; typing an accent makes the search exact.
    const accents=fold(query,false)!==query
    const walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT)
    const parts=[]
    let text='',last
    for(let node;node=walker.nextNode();){
      const parent=node.parentElement
      if(parent.closest('button,style,.katex-mathml'))continue
      const block=parent.closest(blocks)
      if(block!==last){text+='\n';last=block}
      parts.push({node,start:text.length})
      text+=fold(node.data,accents)
    }
    const find=offset=>{
      let low=0,high=parts.length
      while(low<high){const mid=(low+high)>>1;if(parts[mid].start<=offset)low=mid+1;else high=mid}
      return parts[low-1]
    }
    for(let i=text.indexOf(query);i>=0&&hits.length<5000;i=text.indexOf(query,i+query.length)){
      const a=find(i),b=find(i+query.length-1)
      hits.push({startContainer:a.node,startOffset:i-a.start,endContainer:b.node,endOffset:i+query.length-b.start})
    }
  }
  function range(hit){
    const r=document.createRange()
    r.setStart(hit.startContainer,hit.startOffset);r.setEnd(hit.endContainer,hit.endOffset)
    return r
  }
  function show(move){
    paint?.set('find',new Highlight(...hits.map(h=>new StaticRange(h))))
    const hit=hits[at]
    if(hit){
      const r=range(hit),mark=new Highlight(r)
      mark.priority=1
      paint?.set('find-current',mark)
      if(move)reveal(r)
    }else paint?.delete('find-current')
    $('findCount').textContent=hits.length?(at+1)+'/'+hits.length:input.value.trim()?t('noMatch'):''
    $('findPrev').disabled=$('findNext').disabled=!hits.length
  }
  function search(){
    scan()
    const top=view.getBoundingClientRect().top
    at=hits.findIndex(h=>{const r=range(h).getBoundingClientRect();return r.height&&r.top>=top})
    if(at<0&&hits.length)at=0
    show(true)
  }
  function step(by){
    if(!hits.length)return
    at=(at+by+hits.length)%hits.length
    show(true)
  }
  function open(){
    if(bar.hidden)back=document.activeElement
    bar.hidden=false
    $('search').setAttribute('aria-expanded','true')
    input.focus({preventScroll:true});input.select()
    search()
  }
  function close(){
    if(bar.hidden)return
    bar.hidden=true;hits=[];at=-1
    paint?.delete('find');paint?.delete('find-current')
    $('search').setAttribute('aria-expanded','false')
    const target=back?.isConnected&&back.getClientRects().length?back:view
    target.focus({preventScroll:true})
  }
  input.oninput=()=>{clearTimeout(timer);timer=setTimeout(search,70)}
  bar.onkeydown=e=>{
    if(e.key==='Enter'&&e.target===input){
      e.preventDefault()
      clearTimeout(timer)
      if(!hits.length)search()
      else step(e.shiftKey?-1:1)
    }
  }
  $('findPrev').onclick=()=>step(-1)
  $('findNext').onclick=()=>step(1)
  $('findClose').onclick=close
  return {open,close,isOpen:()=>!bar.hidden,refresh(){
    if(bar.hidden)return
    const keep=at
    scan();at=Math.min(Math.max(keep,0),hits.length-1);show(false)
  }}
}

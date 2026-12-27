import {$,btn,label} from './ui.js'
import {t} from './i18n.js'

export function createOutline(go){
  const query=$('query'),links=$('links'),view=$('view'),toc=$('toc')
  const collapsed=new Set()
  let items=[],matching=[],active,chosen
  const simplify=value=>value.normalize('NFD').toLowerCase().replace(/\p{M}/gu,'').replaceAll('đ','d')
  function revealActive(){
    if(toc.hidden||query.value)return
    let showing=active
    while(showing?.row.hidden)showing=showing.parent
    if(!showing)return
    const bounds=links.getBoundingClientRect(),pos=showing.row.getBoundingClientRect()
    if(pos.top<bounds.top)links.scrollTop-=bounds.top-pos.top+5
    else if(pos.bottom>bounds.bottom)links.scrollTop+=pos.bottom-bounds.bottom+5
  }
  /** Marks the current section. `target` is the heading just jumped to, if any. */
  function update(force=false,target){
    if(target)chosen={node:target,top:view.scrollTop}
    else if(chosen&&Math.abs(view.scrollTop-chosen.top)>=1)chosen=null
    const top=view.getBoundingClientRect().top+48
    const end=view.scrollHeight>view.clientHeight&&view.scrollTop>=view.scrollHeight-view.clientHeight-1
    let next
    for(const item of items){
      if(!item.node?.getClientRects().length)continue
      const pos=item.node.getBoundingClientRect().top
      if(!end&&pos>top)break
      next=item
    }
    // Near the end the page cannot scroll far enough to bring every heading to the top.
    if(end&&chosen)next=items.find(i=>i.node===chosen.node)||next
    if(!next&&view.scrollTop===0)next=items.find(i=>i.node?.getClientRects().length)
    if(next===active&&!force)return
    if(active){active.button.removeAttribute('aria-current');active.row.classList.remove('current')}
    active=next
    if(next){next.button.setAttribute('aria-current','location');next.row.classList.add('current')}
    revealActive()
  }
  function filter(){
    const key=simplify(query.value.trim())
    matching=items.filter(i=>i.search.includes(key))
    const visible=new Set(matching)
    if(key)for(const item of matching)for(let p=item.parent;p;p=p.parent)visible.add(p)
    for(const item of items){
      item.row.hidden=key?!visible.has(item):!!item.parent&&(item.parent.row.hidden||collapsed.has(item.parent.id))
      if(item.twist){
        const open=!!key||!collapsed.has(item.id)
        item.twist.setAttribute('aria-expanded',String(open))
        label(item.twist,t(open?'collapse':'expand',{name:item.label}))
        item.twist.disabled=!!key
      }
    }
    $('none').hidden=matching.length>0
    if(!matching.length)$('none').textContent=t(items.length?'noHeadingMatch':'noHeadings')
    if(key)links.scrollTop=0
    else revealActive()
  }
  function build(list){
    const offset=links.scrollTop
    const stack=[]
    active=null
    items=list.map(i=>{
      while(stack.length&&stack.at(-1).level>=i.level)stack.pop()
      const item={...i,parent:stack.at(-1),depth:stack.length,search:simplify(i.label)}
      if(item.parent)item.parent.branch=true
      stack.push(item)
      return item
    })
    const fragment=document.createDocumentFragment()
    for(const item of items){
      const row=item.row=document.createElement('div')
      row.style.setProperty('--depth',item.depth)
      row.className='entry'
      if(item.branch){
        row.innerHTML=btn('chevron','twist','')
        item.twist=row.firstChild
        item.twist.onclick=()=>{
          if(collapsed.has(item.id))collapsed.delete(item.id)
          else collapsed.add(item.id)
          filter()
        }
      }
      const b=item.button=document.createElement('button')
      b.textContent=item.label;b.title=item.label;b.className='jump'
      b.onclick=()=>{
        for(let parent=item.parent;parent;parent=parent.parent)collapsed.delete(parent.id)
        go(item.node)
      }
      row.append(b);fragment.append(row)
    }
    const none=document.createElement('p')
    none.id='none';fragment.append(none)
    links.replaceChildren(fragment)
    links.scrollTop=offset
    filter()
    update(true)
  }
  query.oninput=filter
  query.onkeydown=e=>{
    if(e.key==='Enter'&&matching[0])matching[0].button.click()
    if(e.key==='ArrowDown'&&matching[0]){e.preventDefault();matching[0].button.focus()}
    if(e.key==='Escape'&&query.value){e.preventDefault();e.stopPropagation();query.value='';filter()}
  }
  // Same headings, new elements: keep the list and only follow the replacements.
  const relink=list=>list.forEach((i,n)=>{if(!items[n])return;if(chosen?.node===items[n].node)chosen.node=i.node;items[n].node=i.node})
  return {build,relink,update,clear:()=>{query.value='';filter()}}
}

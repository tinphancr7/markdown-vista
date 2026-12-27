import {EditorView,ViewPlugin,Decoration,keymap,highlightActiveLine,drawSelection,lineNumbers} from '@codemirror/view'
import {EditorState,Compartment,Annotation,Transaction,RangeSetBuilder} from '@codemirror/state'
import {history,historyKeymap,defaultKeymap,undo,redo,isolateHistory} from '@codemirror/commands'
import {syntaxHighlighting,HighlightStyle} from '@codemirror/language'
import {markdown,markdownLanguage} from '@codemirror/lang-markdown'
import {search,searchKeymap} from '@codemirror/search'
import {diff} from '@codemirror/merge'
import {tags} from '@lezer/highlight'
import {$,notice} from './ui.js'
import {t,editorPhrases} from './i18n.js'
import {rtlText} from './html.js'
import {editorKeys} from './keys.js'
import {createToolbar} from './toolbar.js'

const colors=HighlightStyle.define([
  {tag:tags.heading,color:'var(--accent)',fontWeight:'700'},
  {tag:tags.strong,fontWeight:'700'},
  {tag:tags.emphasis,fontStyle:'italic'},
  {tag:tags.strikethrough,textDecoration:'line-through'},
  {tag:tags.link,color:'var(--blue)'},
  {tag:[tags.url,tags.monospace],color:'var(--purple)'},
  {tag:tags.quote,color:'var(--green)'},
  {tag:[tags.processingInstruction,tags.meta,tags.list],color:'var(--muted)'}
])
const external=Annotation.define(),quiet=Annotation.define()
const rtlLine=Decoration.line({attributes:{dir:'auto'}})
const direction=ViewPlugin.fromClass(class{
  constructor(view){this.decorations=this.build(view)}
  update(u){if(u.docChanged||u.viewportChanged)this.decorations=this.build(u.view)}
  build(view){
    const set=new RangeSetBuilder()
    for(const {from,to} of view.visibleRanges)for(let pos=from;pos<=to;){
      const line=view.state.doc.lineAt(pos)
      if(rtlText.test(line.text))set.add(line.from,line.from,rtlLine)
      pos=line.to+1
    }
    return set.finish()
  }
},{decorations:p=>p.decorations})
const metaLine=Decoration.line({class:'meta'})
/** Marks front matter by the preview's rule, because Markdown itself reads it as a heading. */
const frontMatter=ViewPlugin.fromClass(class{
  constructor(view){this.decorations=this.build(view.state.doc)}
  update(u){if(u.docChanged)this.decorations=this.build(u.state.doc)}
  build(doc){
    const mark=doc.line(1).text
    if(mark!=='---'&&mark!=='+++')return Decoration.none
    let end=3
    while(end<=doc.lines&&end<500&&doc.line(end).text.trimEnd()!==mark)end++
    if(end>doc.lines||end===500)return Decoration.none
    const set=new RangeSetBuilder()
    for(let n=1;n<=end;n++)set.add(doc.line(n).from,doc.line(n).from,metaLine)
    return set.finish()
  }
},{decorations:p=>p.decorations})
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const source=$('source'),view=$('view'),page=$('page'),panes=$('panes'),divider=$('divider')
const y=el=>el.getBoundingClientRect().top-view.getBoundingClientRect().top+view.scrollTop-22
function floorIndex(array,value,by){
  let low=0,high=array.length
  while(low<high){
    const mid=(low+high)>>1
    if(array[mid][by]<=value+.5)low=mid+1
    else high=mid
  }
  return Math.max(0,low-1)
}
const task=/^(?:\s|>)*(?:(?:[-*+]|\d+[.)])\s+)+\[(?=[ xX]\])/
const fence=/^[\s>]*(?:(?:[-*+]|\d+[.)])\s+)*(?:`{3}|~{3})/
export function viewport(config,updateOutline,onEdit,persist,onTrail){
  let editor,doc,points=[],last={line:0,part:0},scrollFrame,measureFrame,leader
  let split=false,drag=false,vertical=false,following=false,changedLine
  // Places to return to after following a link or heading, and ticks made before the editor existed.
  const trail=[],ticks={done:[],undone:[]}
  const folded=new Map()
  const scroller=()=>editor?.scrollDOM
  const max=el=>Math.max(0,el.scrollHeight-el.clientHeight)
  const atEnd=el=>max(el)>0&&el.scrollTop>=max(el)-1
  // Use document lines for correspondence and fractions within blocks for reflow.
  function index(){
    points=[]
    for(const el of page.querySelectorAll('[data-line]')){
      if(!el.getClientRects().length)continue
      const top=y(el),line=Number(el.dataset.line),prev=points.at(-1)
      if(prev&&(line<=prev.line||top<=prev.top))continue
      points.push({line,top,id:el.id})
    }
    if(!points.length||points[0].top>0)points.unshift({line:-1,top:0})
  }
  function capture(){
    const pos=view.scrollTop
    if(!points.length||pos<1)return {line:-1,part:0}
    const i=floorIndex(points,pos,'top'), block=points[i]
    const range=(points[i+1]?.top??view.scrollHeight)-block.top
    return {line:block.line,id:block.id,part:clamp((pos-block.top)/Math.max(1,range),0,1),bottom:atEnd(view)}
  }
  function resolve(anchor){
    if(anchor.bottom)return max(view)
    if(anchor.line<0)return 0
    const matching=anchor.id?points.findIndex(b=>b.id===anchor.id):-1
    const i=matching>=0?matching:floorIndex(points,anchor.line,'line')
    const start=points[i].top,end=points[i+1]?.top??view.scrollHeight
    return start+(end-start)*anchor.part
  }
  function move(el,target){
    if(!el)return
    el.scrollTop=target
    folded.set(el,el.scrollTop)
  }
  function srcTop(line){
    if(line<0)return 0
    const doc=editor.state.doc
    if(line>=doc.lines)return editor.contentHeight
    return editor.lineBlockAt(doc.line(line+1).from).top
  }
  function syncSource(){
    if(!split||!editor||!config.sync||!points.length)return
    // CodeMirror can re-estimate wrapped line heights while revealing distant lines.
    // Keep the preview authoritative until the user interacts with the editor.
    following=true
    const a=capture()
    const i=floorIndex(points,a.line,'line')
    const start=srcTop(a.line),end=srcTop(points[i+1]?.line??editor.state.doc.lines)
    move(scroller(),a.bottom?max(scroller()):start+(end-start)*a.part)
  }
  function syncPreview(){
    if(!split||!config.sync||!points.length)return
    const el=scroller(),pos=el.scrollTop
    if(pos<1){move(view,0);return}
    if(atEnd(el)){move(view,max(view));return}
    const line=editor.state.doc.lineAt(editor.lineBlockAtHeight(pos).from).number-1
    const i=floorIndex(points,line,'line')
    const a=points[i],b=points[i+1],top=srcTop(a.line)
    const delta=(pos-top)/Math.max(1,srcTop(b?.line??editor.state.doc.lines)-top)
    move(view,a.top+delta*((b?.top??view.scrollHeight)-a.top))
  }
  function scrolled(el){
    if(el===scroller()&&following)return
    if(Math.abs(el.scrollTop-(folded.get(el)??-10))<1)return
    folded.delete(el)
    leader=el
    cancelAnimationFrame(scrollFrame)
    scrollFrame=requestAnimationFrame(()=>{
      if(leader===view)syncSource()
      else if(leader===scroller())syncPreview()
      last=capture()
      updateOutline()
    })
  }
  view.onscroll=()=>scrolled(view)
  function layout(){
    const w=panes.clientWidth
    vertical=config.axis==='column'||(config.axis==='auto'&&w<900)||w<540
    panes.classList.toggle('vertical',vertical)
    const share=config[vertical?'height':'width']
    panes.style.setProperty('--split',share+'%')
    divider.setAttribute('aria-orientation',vertical?'horizontal':'vertical')
    divider.setAttribute('aria-valuenow',Math.round(share))
  }
  /** Tables that fit the page are shown whole, and their header follows the page. Wider ones scroll on their own. */
  function fitTables(){
    const drawings=[...page.querySelectorAll('.drawing')],wide=drawings.map(d=>d.scrollWidth>d.clientWidth)
    drawings.forEach((d,i)=>{if(wide[i])d.tabIndex=0;else d.removeAttribute('tabindex')})
    const grids=[...page.querySelectorAll('.grid')]
    const fits=grids.map(g=>g.firstElementChild.offsetWidth<=g.clientWidth+1)
    grids.forEach((g,i)=>{
      g.classList.toggle('fits',fits[i])
      if(fits[i])g.removeAttribute('tabindex')
      else g.tabIndex=0
    })
  }
  function refresh(anchor=last,link=true){
    cancelAnimationFrame(scrollFrame)
    if(link)cancelAnimationFrame(measureFrame)
    layout()
    fitTables()
    index()
    move(view,resolve(anchor))
    last=capture()
    updateOutline()
    if(!split||!editor)return
    editor.requestMeasure()
    // CodeMirror measures newly visible wrapped lines after its next paint.
    if(link){
      syncSource()
      measureFrame=requestAnimationFrame(()=>{measureFrame=requestAnimationFrame(()=>{if(following)syncSource()})})
    }
  }
  function keep(change,link=true){
    const a=capture()
    change()
    refresh(a,link)
  }
  function jump(el){
    if(!el)return
    const from=capture(),before=view.scrollTop
    for(let node=el.parentElement;node&&node!==page;node=node.parentElement){
      if(node.tagName==='DETAILS')node.open=true
    }
    index()
    move(view,y(el))
    if(Math.abs(view.scrollTop-before)>120){
      if(trail.length>49)trail.shift()
      trail.push(from)
      onTrail(true)
    }
    last=capture()
    syncSource()
    updateOutline(el)
  }
  /** Returns to where the reader was before the last jump. */
  function back(){
    if(!trail.length)return false
    refresh(trail.pop())
    onTrail(trail.length>0)
    return true
  }
  const access=new Compartment(),wording=new Compartment(),gutter=new Compartment()
  const toolbar=createToolbar(()=>editor)
  const gutterRules=()=>config.gutter?lineNumbers():[]
  /** Applies the editor settings: formatting toolbar and line numbers. */
  function options(){
    $('toolbar').hidden=!config.toolbar||!doc||doc.readOnly
    if(!editor)return
    editor.dispatch({effects:gutter.reconfigure(gutterRules())})
    toolbar.update(editor.state)
  }
  const accessRules=()=>[EditorState.readOnly.of(doc.readOnly),EditorView.editable.of(!doc.readOnly)]
  const wordingRules=()=>[EditorState.phrases.of(editorPhrases()),EditorView.contentAttributes.of({'aria-label':t('source'),spellcheck:'false',tabindex:'0'})]
  function state(){
    return EditorState.create({doc:doc.value.replace(/\r\n?/g,'\n'),extensions:[
      history(),search({top:true}),keymap.of([{key:'Mod-z',run:()=>step(false)!=null,preventDefault:true},{key:'Mod-y',mac:'Mod-Shift-z',run:()=>step(true)!=null,preventDefault:true},...editorKeys,...searchKeymap,...defaultKeymap,...historyKeymap]),markdown({base:markdownLanguage}),frontMatter,gutter.of(gutterRules()),
      EditorView.perLineTextDirection.of(true),direction,
      syntaxHighlighting(colors),EditorView.lineWrapping,highlightActiveLine(),drawSelection(),
      access.of(accessRules()),wording.of(wordingRules()),
      EditorView.updateListener.of(u=>{
        if(u.docChanged||u.selectionSet)toolbar.update(u.state)
        if(!u.docChanged||doc.readOnly||u.transactions.some(tr=>tr.annotation(external)))return
        const fromPreview=u.transactions.some(tr=>tr.annotation(quiet))
        u.changes.iterChangedRanges((a,b,from)=>{changedLine=u.state.doc.lineAt(from).number-1})
        if(!fromPreview){following=false;ticks.undone=[]}
        onEdit(u.state.doc.toString(),!fromPreview)
      })
    ]})
  }
  function load(session){
    doc=session
    if(!editor)return
    // Apply only the differences, so the cursor, selection and undo history survive changes made by agents.
    const next=doc.value.replace(/\r\n?/g,'\n'),now=editor.state.doc.toString()
    editor.dispatch({
      changes:now===next?[]:diff(now,next,{scanLimit:500,timeout:100}).map(c=>({from:c.fromA,to:c.toA,insert:next.slice(c.fromB,c.toB)})),
      effects:access.reconfigure(accessRules()),
      annotations:[external.of(true),Transaction.addToHistory.of(false)]
    })
    folded.set(scroller(),scroller().scrollTop)
  }
  /** Checks or clears the task on a source line. Returns what would reverse it, or null when the line holds no task. */
  function setTask(line,done,remember=true){
    const source=doc.value
    let from=0
    if(!editor){
      const breaks=/\r\n?|\n/g
      for(let n=0;n<line;n++){if(!breaks.exec(source))return null;from=breaks.lastIndex}
    }else if(line>=editor.state.doc.lines)return null
    const row=editor?editor.state.doc.line(line+1):{from,text:source.slice(from).split(/[\r\n]/,1)[0]}
    const match=row.text.match(task)
    if(!match||doc.readOnly)return null
    const cut=match[0].length,at=row.from+cut,insert=done?'x':' '
    if(editor)editor.dispatch({changes:{from:at,to:at+1,insert},annotations:[quiet.of(true),isolateHistory.of('full'),Transaction.addToHistory.of(remember)]})
    else onEdit(source.slice(0,at)+insert+source.slice(at+1),false,true)
    return {line,text:row.text.slice(0,cut)+insert+row.text.slice(cut+1),done:!done}
  }
  function toggleTask(line,done){
    const reverse=setTask(line,done)
    if(!reverse)return false
    ticks.undone=[]
    if(!editor)ticks.done.push(reverse)
    return true
  }
  /** Reverses a tick made before the editor existed. An agent may have moved its line since, so look for the nearest match. */
  function reverseTick(redoing){
    const from=redoing?ticks.undone:ticks.done,to=redoing?ticks.done:ticks.undone
    const lines=doc.value.split(/\r\n?|\n/)
    for(let entry;entry=from.pop();){
      let best=-1
      lines.forEach((text,n)=>{if(text===entry.text&&(best<0||Math.abs(n-entry.line)<Math.abs(best-entry.line)))best=n})
      const reverse=best<0?null:setTask(best,entry.done,false)
      if(!reverse)continue
      to.push(reverse)
      return best
    }
    return null
  }
  /** Undoes or redoes one change, wherever it was made. Returns the changed line, or null when nothing is left. */
  function step(redoing){
    if(!doc||doc.readOnly)return null
    const inEditor=()=>editor&&(redoing?redo:undo)(editor)?changedLine:null
    return redoing?reverseTick(true)??inEditor():inEditor()??reverseTick(false)
  }
  /** Scrolls a source line into the preview when it is out of sight. */
  function showLine(line){
    index()
    const i=floorIndex(points,line,'line'),top=points[i]?.top??0
    if(top<view.scrollTop-30||top>view.scrollTop+view.clientHeight-90)move(view,Math.max(0,top-view.clientHeight/3))
    last=capture()
    syncSource()
    updateOutline()
  }
  /** Selects in the editor what was double-clicked in the preview. */
  function locate(target){
    if(!split||!editor)return
    const source=editor.state.doc,host=target.closest('[data-line]')
    let line=Number(host?.dataset.line??0)
    if(line>=source.lines)return
    const row=target.closest('.cline')
    if(row)line+=[...row.parentElement.children].indexOf(row)+(fence.test(source.line(line+1).text)?1:0)
    const start=source.line(Math.min(line+1,source.lines))
    let from=start.from,to=from
    const picked=getSelection(),word=picked.toString().trim(),scope=row||host
    if(word&&scope?.contains(picked.anchorNode)){
      const next=points.find(p=>p.line>line)?.line??source.lines
      const text=source.sliceString(start.from,row?start.to:source.line(Math.max(line+1,Math.min(next,source.lines))).to)
      // The same word can occur earlier in the paragraph.
      const before=document.createRange()
      before.setStart(scope,0);before.setEnd(picked.getRangeAt(0).startContainer,picked.getRangeAt(0).startOffset)
      let skip=before.toString().split(word).length-1,at=text.indexOf(word)
      for(let more;skip-->0&&(more=text.indexOf(word,at+word.length))>=0;)at=more
      if(at>=0){from=start.from+at;to=from+word.length}
    }
    following=true
    editor.dispatch({selection:{anchor:from,head:to},effects:EditorView.scrollIntoView(from,{y:'center'})})
    editor.focus()
  }
  /** Uses the font of Orca's own file editor. */
  function typography(f){
    if(!f)return
    const set=(name,value)=>value?source.style.setProperty(name,value):source.style.removeProperty(name)
    set('--code-font',f.cssFontFamily||f.fontFamily)
    set('--code-size',f.fontSize>0&&f.fontSize+'px')
    set('--code-weight',f.fontWeight)
    // Editors write 0 for automatic, small numbers for a ratio and larger ones for pixels.
    set('--code-leading',f.lineHeight>0&&(f.lineHeight<8?String(f.lineHeight):f.lineHeight+'px'))
    set('--code-ligatures',f.fontLigatures?'normal':'none')
    editor?.requestMeasure()
  }
  function relabel(){editor?.dispatch({effects:wording.reconfigure(wordingRules())})}
  /** Scrolls a text range into view, including inside tables, code and closed sections. */
  function reveal(range){
    const start=range.startContainer.parentElement
    for(let node=start;node&&node!==page;node=node.parentElement){
      if(node.tagName==='DETAILS'&&!start.closest('summary'))node.open=true
      if(node.classList.contains('folded'))node.querySelector('.fold').click()
    }
    index()
    for(let node=start;node&&node!==view;node=node.parentElement){
      if(!node.matches('.grid,pre,.drawing'))continue
      const box=node.getBoundingClientRect(),r=range.getBoundingClientRect()
      if(r.top<box.top+34||r.bottom>box.bottom)node.scrollTop+=r.top-box.top-node.clientHeight/3
      if(r.left<box.left||r.right>box.right)node.scrollLeft+=r.left-box.left-node.clientWidth/3
    }
    const box=view.getBoundingClientRect(),r=range.getBoundingClientRect()
    if(r.top<box.top+64||r.bottom>box.bottom-40)move(view,view.scrollTop+r.top-box.top-view.clientHeight/3)
    last=capture()
    syncSource()
    updateOutline()
  }
  function setSplit(on,focus=true){
    if(!doc||split===on)return
    keep(()=>{
      split=on
      source.hidden=divider.hidden=!on
      $('preview').setAttribute('aria-pressed',String(!on))
      $('split').setAttribute('aria-pressed',String(on))
      panes.classList.toggle('split',on)
      if(on&&!editor){
        editor=new EditorView({state:state(),parent:source})
        scroller().addEventListener('scroll',()=>scrolled(scroller()))
        toolbar.update(editor.state)
        for(const event of ['wheel','pointerdown','keydown','touchstart']){
          source.addEventListener(event,()=>{following=false},{capture:true,passive:true})
        }
      }
    })
    if(on&&focus&&doc.readOnly)notice(t('readOnly'))
    if(on&&focus){
      const line=editor.state.doc.line(clamp(last.line+1,1,editor.state.doc.lines))
      const head=editor.lineBlockAt(editor.state.selection.main.head).top
      if(head<scroller().scrollTop-1||head>scroller().scrollTop+scroller().clientHeight){
        editor.dispatch({selection:{anchor:line.from}})
      }
      editor.focus()
    }
  }
  function resize(v){
    keep(()=>config[vertical?'height':'width']=clamp(v,28,72))
  }
  divider.onpointerdown=e=>{
    drag=true;divider.setPointerCapture(e.pointerId)
    document.body.classList.add('drag')
  }
  divider.onpointermove=e=>{
    if(!drag)return
    const rect=panes.getBoundingClientRect()
    resize(100*(vertical?(e.clientY-rect.top)/rect.height:(e.clientX-rect.left)/rect.width))
  }
  divider.onlostpointercapture=()=>{drag=false;document.body.classList.remove('drag');persist('width','height')}
  divider.ondblclick=()=>{resize(50);persist('width','height')}
  divider.onkeydown=e=>{
    const delta={ArrowLeft:-3,ArrowUp:-3,ArrowDown:3,ArrowRight:3}[e.key]
    if(!delta&&e.key!=='Enter')return
    e.preventDefault()
    resize(delta?config[vertical?'height':'width']+delta:50)
    persist('width','height')
  }
  const observer=new ResizeObserver(()=>refresh(last,false))
  observer.observe(page)
  const paneObserver=new ResizeObserver(()=>refresh(last,true))
  paneObserver.observe(panes)
  page.addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS')refresh(last)},true)
  return {options,keep,refresh,load,jump,back,setSplit,toggleTask,step,showLine,locate,typography,relabel,reveal,hasSplit:()=>split,syncPreview}
}

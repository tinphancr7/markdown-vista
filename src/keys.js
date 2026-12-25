// Editor commands, shared by the keyboard and the formatting toolbar.
import {EditorSelection} from '@codemirror/state'
import {syntaxTree,ensureSyntaxTree} from '@codemirror/language'
import {indentMore,indentLess} from '@codemirror/commands'
import {t} from './i18n.js'

const nodes={'**':'StrongEmphasis','*':'Emphasis','~~':'Strikethrough','`':'InlineCode'}
/** The formatted span around a range, by its Markdown syntax. */
function spanAround(tree,name,from,to){
  for(const side of [1,-1])for(let n=tree.resolveInner(from,side);n;n=n.parent)
    if(n.name===name&&(from===to?n.from<from&&from<n.to:n.from<=from&&n.to>=to))return n
  return null
}
/** Adds or removes a marker around each selection, or around the word at the cursor. */
const toggleMark=mark=>({state,dispatch})=>{
  if(state.readOnly)return false
  const size=mark.length,main=state.selection.main
  const tree=ensureSyntaxTree(state,main.to,60)||syntaxTree(state)
  dispatch(state.update(state.changeByRange(range=>{
    const span=spanAround(tree,nodes[mark],range.from,range.to)
    if(span){
      const changes=state.changes([{from:span.from,to:span.from+size},{from:span.to-size,to:span.to}])
      return {changes,range:EditorSelection.range(changes.mapPos(range.anchor),changes.mapPos(range.head))}
    }
    const first=state.doc.lineAt(range.from),last=state.doc.lineAt(range.to)
    if(first.number<last.number){
      // Emphasis cannot cross paragraphs, so format the text of each line.
      const parts=[]
      for(let n=first.number;n<=last.number;n++){
        const line=state.doc.line(n),p=parse(line.text),text=line.to-p.rest.length
        let from=Math.max(range.from,text),to=Math.min(range.to,line.to)
        while(from<to&&/\s/.test(state.sliceDoc(from,from+1)))from++
        while(to>from&&/\s/.test(state.sliceDoc(to-1,to)))to--
        if(from<to)parts.push({from,to,on:to-from>size*2&&state.sliceDoc(from,from+size)===mark&&state.sliceDoc(to-size,to)===mark})
      }
      const off=parts.length&&parts.every(p=>p.on)
      const changes=state.changes(parts.filter(p=>off||!p.on).flatMap(({from,to})=>off?[{from,to:from+size},{from:to-size,to}]:[{from,insert:mark},{from:to,insert:mark}]))
      return {changes,range:EditorSelection.range(changes.mapPos(range.from,-1),changes.mapPos(range.to,1))}
    }
    let {from,to}=(range.empty?state.wordAt(range.head):null)||range
    while(from<to&&/\s/.test(state.sliceDoc(from,from+1)))from++
    while(to>from&&/\s/.test(state.sliceDoc(to-1,to)))to--
    const run=(pos,step)=>{let n=0;while(n<3&&state.sliceDoc(step<0?pos-n-1:pos+n,step<0?pos-n:pos+n+1)===mark[0])n++;return n}
    const around=Math.min(run(from,-1),run(to,1))
    if(mark==='*'?around===1||around===3:around>=size)return {
      changes:[{from:from-size,to:from},{from:to,to:to+size}],
      range:EditorSelection.range(range.anchor-size,range.head-size)}
    const inside=pos=>Math.min(Math.max(pos,from),to)+size
    return {changes:[{from,insert:mark},{from:to,insert:mark}],range:EditorSelection.range(inside(range.anchor),inside(range.head))}
  }),{userEvent:'input',scrollIntoView:true}))
  return true
}
/** Wraps the selection, or the word at the cursor, in a link and puts the cursor where text is missing. */
function insertLink({state,dispatch}){
  if(state.readOnly)return false
  dispatch(state.update(state.changeByRange(range=>{
    const {from,to}=range.empty?state.wordAt(range.head)||range:range
    const text=state.sliceDoc(from,to),url=/^(https?:\/\/|mailto:)\S+$/i.test(text)
    const insert=url?'[]('+text+')':'['+text+']()'
    return {changes:{from,to,insert},range:EditorSelection.cursor(from+(url||!text?1:insert.length-1))}
  }),{userEvent:'input',scrollIntoView:true}))
  return true
}

const item=/^([ \t]*)([-*+]|\d{1,9}[.)])([ \t]+|$)/
const spaces=lead=>lead.replace(/\t/g,'    ')
const depth=text=>spaces(text.match(/^[ \t]*/)[0]).length
/** Where a list item's own content starts, which is where its children must be indented to. */
const content=m=>spaces(m[1]).length+m[2].length+(m[3].length>=1&&m[3].length<=4?m[3].length:1)
/**
 * Moves the selected list items, with everything nested under them, one level in or out.
 * Children line up with their parent's text and numbers restart, as Markdown needs.
 */
function moveItems(state,first,last,out){
  const doc=state.doc,line=n=>doc.line(n).text
  const own=depth(line(first))
  while(last<doc.lines&&line(last+1).trim()&&depth(line(last+1))>own)last++
  let target=out?0:own,number=1
  for(let n=first-1;n>0;n--){
    const text=line(n),m=text.match(item)
    if(!text.trim())continue
    if(m&&(out?depth(text)<own:depth(text)<=own)){target=out?depth(text):content(m);break}
    if(!m&&!depth(text))break
  }
  if(target===own)return null
  // Continue the numbering of the list the items join.
  for(let n=first-1;n>0;n--){
    const text=line(n),m=text.match(item)
    if(!text.trim())continue
    if(depth(text)<target||(!m&&!depth(text)))break
    if(m&&depth(text)===target){number=(parseInt(m[2])||0)+1;break}
  }
  const changes=[]
  for(let n=first;n<=last;n++){
    const text=line(n),m=text.match(item)
    if(!text.trim())continue
    let old=text.match(/^[ \t]*/)[0],lead=' '.repeat(Math.max(0,depth(text)+target-own))
    if(m&&/\d/.test(m[2])&&depth(text)===own){old+=m[2];lead+=number+++m[2].at(-1)}
    if(old!==lead)changes.push({from:doc.line(n).from,to:doc.line(n).from+old.length,insert:lead})
  }
  return changes
}
const indent=out=>view=>{
  const {state}=view,{main}=state.selection
  if(state.readOnly)return false
  const first=state.doc.lineAt(main.from),last=state.doc.lineAt(main.to)
  if(state.selection.ranges.length===1&&item.test(first.text)){
    const changes=moveItems(state,first.number,Math.max(first.number,last.number-(!main.empty&&last.from===main.to&&last.number>first.number?1:0)),out)
    if(changes?.length)view.dispatch({changes,userEvent:out?'delete.dedent':'input.indent',scrollIntoView:true})
    return true
  }
  if(out)return indentLess(view)||true
  if(!main.empty)return indentMore(view)
  view.dispatch(state.update(state.replaceSelection('  '),{userEvent:'input',scrollIntoView:true}))
  return true
}
/** Splits a line into its quote marks, indentation, list marker, checkbox and text. */
function parse(text){
  const m=text.match(/^((?:[ \t]*>[ \t]?)*)([ \t]*)(.*)$/)
  let rest=m[3],marker='',box=''
  const list=rest.match(/^([-*+]|\d{1,9}[.)])(?:[ \t]+|$)/)
  if(list){
    marker=list[1];rest=rest.slice(list[0].length)
    const check=rest.match(/^(\[[ xX]\])(?:[ \t]+|$)/)
    if(check){box=check[1];rest=rest.slice(check[0].length)}
  }
  return {quote:m[1],indent:spaces(m[2]).length,marker,box,rest}
}
const listKind=p=>!p.marker?'':p.box?'task':/\d/.test(p.marker)?'number':'bullet'
function selectedLines(state){
  const {from,to,empty}=state.selection.main
  const first=state.doc.lineAt(from).number,last=state.doc.lineAt(to)
  return [first,!empty&&last.from===to&&last.number>first?last.number-1:last.number]
}
/** Replaces whole lines but reports only what differs, so the cursor and undo stay precise. */
function rewriteLines(view,first,texts){
  const {state}=view,changes=[]
  texts.forEach((text,i)=>{
    const line=state.doc.line(first+i)
    if(text===line.text)return
    let tail=0
    const size=Math.min(text.length,line.length)
    while(tail<size&&text.at(-1-tail)===line.text.at(-1-tail))tail++
    changes.push({from:line.from,to:line.to-tail,insert:text.slice(0,text.length-tail)})
  })
  if(!changes.length)return
  const set=state.changes(changes)
  view.dispatch({changes:set,selection:state.selection.map(set,1),userEvent:'input',scrollIntoView:true})
}
const setHeading=level=>view=>{
  const [first,last]=selectedLines(view.state),texts=[]
  for(let n=first;n<=last;n++){
    const text=view.state.doc.line(n).text,p=parse(text)
    texts.push(!text.trim()&&first!==last?text:p.quote+(level?'#'.repeat(level)+' ':'')+p.rest.replace(/^#{1,6}(?:\s+|$)/,''))
  }
  rewriteLines(view,first,texts)
}
/** Turns lines into a list of one kind, or back into text. Nested items keep their level. */
const setList=kind=>view=>{
  const doc=view.state.doc,[first,last]=selectedLines(view.state)
  const chosen=[]
  for(let n=first;n<=last;n++)chosen.push(doc.line(n).text)
  const wanted=chosen.filter(text=>text.trim()||chosen.length===1).map(parse)
  if(!wanted.length)return
  const off=wanted.every(p=>listKind(p)===kind)
  const above=first>1?parse(doc.line(first-1).text):null
  const texts=[],stack=[],counts=[]
  if(kind==='number'&&above&&listKind(above)==='number'&&above.indent===wanted[0].indent)counts[0]=parseInt(above.marker)
  const base=parse(doc.line(last).text)
  for(let n=first;n<=doc.lines;n++){
    const text=doc.line(n).text,p=parse(text),selected=n<=last
    // Lines nested under the last item move with it.
    if(!selected&&(!text.trim()||!base.marker||p.indent<=base.indent))break
    if(!text.trim()&&chosen.length>1){texts.push(text);continue}
    while(stack.length&&stack.at(-1).old>=p.indent)stack.pop()
    const parent=stack.at(-1),indent=parent?parent.content+(p.marker||selected?0:Math.max(0,p.indent-parent.oldContent)):p.indent
    let {marker,box,rest}=p
    if(selected){
      const level=stack.length
      counts.length=Math.min(counts.length,level+1)
      if(off)marker=box=''
      else{
        rest=rest.replace(/^#{1,6}\s+/,'')
        if(kind==='number'){counts[level]=(counts[level]||0)+1;marker=counts[level]+'.';box=''}
        else if(kind==='bullet'){marker=/^[-*+]$/.test(marker)?marker:'-';box=''}
        else{marker=marker||'-';box=box||'[ ]'}
      }
    }
    if(p.marker||marker)stack.push({old:p.indent,oldContent:p.indent+(p.marker?p.marker.length+1:0),content:indent+(marker?marker.length+1:0)})
    texts.push(p.quote+' '.repeat(indent)+(marker?marker+' ':'')+(box?box+' ':'')+rest)
  }
  rewriteLines(view,first,texts)
}
function toggleQuote(view){
  const [first,last]=selectedLines(view.state),lines=[]
  for(let n=first;n<=last;n++)lines.push(view.state.doc.line(n).text)
  const off=lines.every(text=>/^[ \t]*>/.test(text)||!text.trim()&&lines.length>1)
  rewriteLines(view,first,lines.map(text=>off?text.replace(/^[ \t]*>[ \t]?/,''):'> '+text))
}
/** Inserts a block on its own lines, with the blank lines Markdown needs, and selects part of it. */
function insertBlock(view,text,select,length=0,replace=null){
  const {doc,selection}=view.state
  const first=doc.lineAt(replace?replace.from:selection.main.to),last=replace?doc.lineAt(replace.to):first
  const over=replace||!first.text.trim()
  const from=over?first.from:first.to,to=over?last.to:first.to
  const before=over?first.number>1&&doc.line(first.number-1).text.trim()?'\n':'':'\n\n'
  const after=last.number<doc.lines&&doc.line(last.number+1).text.trim()?'\n':''
  const start=from+before.length+select
  view.dispatch({changes:{from,to,insert:before+text+after},selection:{anchor:start,head:start+length},userEvent:'input',scrollIntoView:true})
}
function codeBlock(view){
  const {state}=view,{main}=state.selection
  if(main.empty)return insertBlock(view,'```\n\n```',4)
  const [first,last]=selectedLines(state),from=state.doc.line(first).from,to=state.doc.line(last).to
  const text=state.sliceDoc(from,to)
  const fence='`'.repeat(Math.max(3,...[...text.matchAll(/`{3,}/g)].map(m=>m[0].length+1)))
  // The cursor waits after the fence for a language name.
  insertBlock(view,fence+'\n'+text+'\n'+fence,fence.length,0,{from,to})
}
function insertTable(view){
  const name=t('tableColumn'),head='| '+name+' 1 | '+name+' 2 |\n| --- | --- |\n|  |  |'
  insertBlock(view,head,2,name.length+2)
}
function insertDiagram(view){
  const text='```mermaid\nflowchart LR\n  A['+t('sampleStart')+'] --> B['+t('sampleEnd')+']\n```'
  insertBlock(view,text,text.indexOf('[')+1,t('sampleStart').length)
}
/** What the toolbar's buttons do, by their `data-cmd`. */
export const commands={
  bold:toggleMark('**'),italic:toggleMark('*'),strike:toggleMark('~~'),code:toggleMark('`'),
  bullet:setList('bullet'),number:setList('number'),task:setList('task'),quote:toggleQuote,
  link:insertLink,table:insertTable,codeBlock,diagram:insertDiagram
}
export {setHeading}
/** What the cursor is in, so the toolbar can show it. */
export function formatAt(state){
  const {main}=state.selection,tree=syntaxTree(state),text=state.doc.lineAt(main.head).text,p=parse(text)
  let inCode=false
  for(let n=tree.resolveInner(main.head,-1);n;n=n.parent)if(/^(FencedCode|CodeBlock)$/.test(n.name))inCode=true
  const active=new Set()
  if(!inCode){
    for(const [cmd,mark] of [['bold','**'],['italic','*'],['strike','~~'],['code','`']])if(spanAround(tree,nodes[mark],main.from,main.to))active.add(cmd)
    if(p.marker)active.add(listKind(p))
    if(p.quote)active.add('quote')
  }
  return {active,heading:inCode?0:p.rest.match(/^(#{1,6})(?:\s|$)/)?.[1].length||0}
}
// Pressing Escape first lets Tab leave the editor; CodeMirror handles that itself.
export const editorKeys=[
  {key:'Mod-b',run:toggleMark('**'),preventDefault:true},
  {key:'Mod-i',run:toggleMark('*'),preventDefault:true},
  {key:'Mod-k',run:insertLink,preventDefault:true},
  {key:'Tab',run:indent(false),shift:indent(true)}
]

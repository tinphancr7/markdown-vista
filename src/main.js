import {start,applyText} from '../plugin/editor/sync.ts'
import {render,diagrams,keepDrawing,forget,looseSlug} from './render.js'
import {$,notice,hideNotice,label,copy,cycleFocus} from './ui.js'
import {t,setLanguage,languages} from './i18n.js'
import {createFind} from './find.js'
import {createOutline} from './outline.js'
import {viewport} from './viewport.js'
import {showDiagram,shownDrawing} from './zoom.js'
import {prepare,titleOf,fileName,htmlFile,officeHtml,copyRich,svgFile,paint} from './share.js'
import {countWords} from './stats.js'
import {showKeys} from './shortcuts.js'
import css from './style.css'

const page=$('page'),view=$('view'),toc=$('toc'),prefs=$('prefs'),share=$('share')
const style=document.createElement('style')
style.textContent=css+'\n'+KATEX_STYLE
document.head.append(style)
const defaults={theme:'auto',font:'auto',size:14,spacing:'1.7',axis:'auto',wide:false,numbers:false,wrap:true,breaks:false,sync:true,toolbar:true,gutter:false,width:50,height:50}
const config={...defaults,lang:'auto',exportTheme:'current',split:false,toc:false,imagesNote:false}
const themes={auto:['followOrca','linear-gradient(115deg,#fff 50%,#202833 50%)'],light:['GitHub Light','#ffffff'],dark:['GitHub Dark','#0d1117'],paper:['paper','#faf4e7'],night:['One Dark','#282c34'],nord:['Nord','#2e3440'],contrast:['contrast','linear-gradient(115deg,#000 50%,#fff 50%)']}
const switches=['wide','numbers','wrap','breaks','sync','toolbar','gutter'],choices=['spacing','axis','lang','font','exportTheme']
const field=key=>$(key==='toolbar'?'toolbarOn':key)
let doc,draftTimer,drawTime=0,revision=0,prefsTimer,reading,imagesAsked=false,systemDark=document.documentElement.classList.contains('dark')
const narrow=matchMedia('(max-width: 850px)'),mobile=()=>narrow.matches
const outline=createOutline(node=>{
  if(mobile())showToc(false,false)
  vp.jump(node)
  view.focus({preventScroll:true})
})
const vp=viewport(config,target=>outline.update(true,target),edit,persist,some=>{$('back').hidden=!some})
const find=createFind(page,view,vp.reveal)
const unsaved=new Set()
/** Saves only the named settings, so tabs open at the same time do not undo each other's choices. */
function persist(...keys){
  for(const key of keys)unsaved.add(key)
  clearTimeout(prefsTimer)
  prefsTimer=setTimeout(async()=>{
    const mine=Object.fromEntries([...unsaved].map(key=>[key,config[key]]))
    unsaved.clear()
    const known=await orca.storage.get('display').catch(()=>null)
    orca.storage.set('display',{...(known||config),...mine}).catch(()=>notice(t('prefsFailed')))
  },120)
}
function edit(text,typing=true,exact=false){
  if(!doc||doc.readOnly)return
  doc.change(exact?text:applyText(text,doc.value))
  clearTimeout(draftTimer)
  if(!typing)return draw()
  $('export').disabled=true
  // Give long documents a longer pause, so rendering never competes with typing.
  draftTimer=setTimeout(()=>draw(true),Math.min(600,Math.max(140,drawTime*2)))
}
const states=new WeakMap()
const blockState=el=>states.get(el)||{}
const within=(nodes,selector)=>nodes.filter(n=>n.nodeType===1).flatMap(n=>[...(n.matches(selector)?[n]:[]),...n.querySelectorAll(selector)])
/** Rebuilt pieces keep what the reader had opened or folded. */
function carryOver(removed,added){
  const was=within(removed,'details'),now=within(added,'details')
  now.forEach((d,i)=>{if(was[i]?.querySelector('summary')?.textContent===d.querySelector('summary')?.textContent&&was[i])d.open=was[i].open})
  const before=within(removed,'.block'),after=within(added,'.block')
  after.forEach((el,i)=>{
    if(before.length===after.length&&states.has(before[i]))states.set(el,states.get(before[i]))
    paintBlock(el)
  })
  const drawn=within(removed,'.diagram'),next=within(added,'.diagram')
  if(drawn.length===next.length)next.forEach((el,i)=>keepDrawing(drawn[i],el))
}
function paintBlock(el){
  const state=blockState(el), folded=!!state.folded,wrap=state.wrap??config.wrap
  el.classList.toggle('wrapped',wrap)
  el.classList.toggle('folded',folded)
  const toggle=el.querySelector('.fold')
  toggle.setAttribute('aria-expanded',String(!folded))
  label(toggle,t(folded?'openCode':'foldCode'))
  el.querySelector('.wrap').setAttribute('aria-pressed',String(wrap))
}
async function draw(typing=false){
  const stamp=++revision
  clearTimeout(draftTimer)
  $('export').disabled=true
  try{
    const began=performance.now()
    vp.keep(()=>{
      const {items,changed,removed,added}=render(doc.value,page,config)
      carryOver(removed,added)
      if(changed)outline.build(items)
      else outline.relink(items)
    },false)
    find.refresh()
    countWords(page)
    drawTime=performance.now()-began
    offerImagesNote()
    await diagrams(page,document.body.dataset.theme,change=>vp.keep(change,false),()=>stamp===revision)
    if(stamp===revision&&typing)vp.syncPreview()
  }catch(err){
    console.error(err);notice(t('drawFailed'))
  }finally{if(stamp===revision)$('export').disabled=false}
}
/** Explains once why images are labels. */
function offerImagesNote(){
  if(imagesAsked||config.imagesNote||!page.querySelector('.imgref'))return
  imagesAsked=true
  notice(t('imagesNote'),{keep:true,action:[t('gotIt'),()=>{config.imagesNote=true;persist('imagesNote')}]})
}
/** Applies the settings and saves the ones named. */
function appearance(...changedKeys){
  const scheme=config.theme==='auto'?(systemDark?'dark':'light'):config.theme
  const changed=scheme!==document.body.dataset.theme
  vp.keep(()=>{
    document.body.dataset.theme=scheme
    document.body.dataset.font=config.font==='auto'?(scheme==='paper'?'serif':'sans'):config.font
    document.body.classList.toggle('wide',config.wide)
    document.body.classList.toggle('numbered',config.numbers)
    document.body.style.setProperty('--size',config.size+'px')
    document.body.style.setProperty('--leading',config.spacing)
    $('size').textContent=config.size+' px'
    $('minus').disabled=config.size<=12;$('plus').disabled=config.size>=24
    for(const key of switches)field(key).checked=config[key]
    for(const key of choices)$(key).value=config[key]
    for(const button of $('themes').children)button.setAttribute('aria-pressed',button.dataset.theme===config.theme)
    for(const block of page.querySelectorAll('.block'))paintBlock(block)
    vp.options()
  })
  if(changed&&doc)draw()
  if(changedKeys.length)persist(...changedKeys)
}
for(const [key,[title,color]] of Object.entries(themes)){
  const b=document.createElement('button')
  b.dataset.theme=key
  b.innerHTML='<i style="background:'+color+'"></i>'+(['auto','paper','contrast'].includes(key)?'<span data-t="'+title+'"></span>':title)
  b.onclick=()=>{config.theme=key;appearance('theme')}
  $('themes').append(b)
}
for(const [id,delta] of [['minus',-1],['plus',1]])$(id).onclick=()=>{
  config.size=Math.min(24,Math.max(12,config.size+delta));appearance('size')
}
for(const key of [...switches,...choices])field(key).onchange=()=>{
  config[key]=field(key).type==='checkbox'?field(key).checked:field(key).value
  if(key==='exportTheme'){persist(key);return prepare(page,exportScheme())}
  if(key==='wrap')for(const block of page.querySelectorAll('.block'))delete blockState(block).wrap
  if(key==='lang'){
    hideNotice()
    imagesAsked=false
    setLanguage(config.lang)
    vp.relabel()
    forget(page)
  }
  appearance(key)
  if(['lang','breaks'].includes(key)&&doc)draw()
}
$('reset').onclick=()=>{
  const before=Object.fromEntries(Object.keys(defaults).map(key=>[key,config[key]]))
  const apply=values=>{
    Object.assign(config,values)
    for(const block of page.querySelectorAll('.block'))delete blockState(block).wrap
    appearance(...Object.keys(defaults))
    draw()
  }
  apply(defaults)
  notice(t('resetDone'),{action:[t('undo'),()=>apply(before)]})
}
function toggle(panel,button,show){
  panel.hidden=!show
  $(button).setAttribute('aria-expanded',String(show))
}
function showPrefs(open,focus=true){
  toggle(prefs,'format',open)
  if(open){
    showShare(false,false)
    const target=[...prefs.querySelectorAll('#themes [aria-pressed=true],[aria-selected=true]')].findLast(el=>el.getClientRects().length)
    target?.focus({preventScroll:true})
  }
  else if(focus)$('format').focus({preventScroll:true})
}
function showShare(open,focus=true){
  if(open===!share.hidden)return
  toggle(share,'export',open)
  if(open){
    if(!prefs.hidden)showPrefs(false,false)
    prepare(page,exportScheme())
    $('saveHtml').focus({preventScroll:true})
  }else if(focus)$('export').focus({preventScroll:true})
}
// Settings are split into two tabs, for the page and for the editor.
const tabs=[$('tabPage'),$('tabEditor')]
for(const [i,tab] of tabs.entries()){
  tab.onclick=()=>{
    for(const other of tabs){
      const on=other===tab
      other.setAttribute('aria-selected',String(on));other.tabIndex=on?0:-1
      $(other.getAttribute('aria-controls')).hidden=!on
    }
  }
  tab.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    tabs[1-i].click();tabs[1-i].focus()
  }
}
function showToc(open,focus=true){
  if(open===!toc.hidden)return
  vp.keep(()=>toggle(toc,'outline',open))
  if(open){
    outline.update(true)
    countWords(page)
    if(focus)$('query').focus({preventScroll:true})
  }else{
    outline.clear()
    if(focus)$('outline').focus({preventScroll:true})
  }
}
/** Opens or closes the contents on request, and remembers it. In narrow windows it is only a temporary drawer. */
function chooseToc(open){
  showToc(open)
  if(!mobile()){config.toc=open;persist('toc')}
}
function chooseSplit(on){
  vp.setSplit(on)
  config.split=on;persist('split')
}
/** Preview, split or focused reading, by number key. */
function chooseMode(mode){
  const was=!!reading
  if(was)$('exit').click()
  if(mode===1)chooseSplit(false)
  else if(mode===2)chooseSplit(true)
  else if(!was)$('read').click()
  if(mode===1)view.focus({preventScroll:true})
}
narrow.onchange=()=>{if(!reading&&doc)showToc(!mobile()&&config.toc,false)}
$('back').onclick=()=>{vp.back();view.focus({preventScroll:true})}
$('format').onclick=()=>showPrefs(prefs.hidden)
$('prefsClose').onclick=()=>showPrefs(false)
$('export').onclick=()=>showShare(share.hidden)
$('shareClose').onclick=()=>showShare(false)
$('help').onclick=showKeys
$('prefsKeys').onclick=()=>{showPrefs(false);showKeys()}
$('outline').onclick=()=>chooseToc(toc.hidden)
$('close').onclick=()=>chooseToc(false)
$('split').onclick=()=>chooseSplit(true)
$('preview').onclick=()=>chooseSplit(false)
$('read').onclick=()=>{
  reading={toc:!toc.hidden,split:vp.hasSplit()}
  showToc(false,false)
  vp.setSplit(false)
  vp.keep(()=>{$('bar').hidden=true;$('exit').hidden=false;document.body.classList.add('reading')})
  view.focus({preventScroll:true})
}
$('search').onclick=()=>find.isOpen()?find.close():find.open()
$('exit').onclick=()=>{
  if(!reading)return
  vp.keep(()=>{$('bar').hidden=false;$('exit').hidden=true;document.body.classList.remove('reading')})
  showToc(reading.toc,false)
  vp.setSplit(reading.split,false)
  reading=null
  $('read').focus({preventScroll:true})
}
document.addEventListener('pointerdown',e=>{
  if(!prefs.hidden&&!e.target.closest('#prefs,#format'))showPrefs(false,false)
  if(!share.hidden&&!e.target.closest('#share,#export'))showShare(false,false)
  if(mobile()&&!e.target.closest('#toc,#outline'))showToc(false,false)
})
document.addEventListener('keydown',e=>{
  if($('viewer').open||$('keys').open)return
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='f'&&!e.defaultPrevented){
    e.preventDefault()
    return find.open()
  }
  const typing=e.target.closest('.cm-editor,.panel,#toc,#findbar')
  const key=e.key.toLowerCase()
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!typing&&(key==='z'||key==='y'&&!e.shiftKey)){
    e.preventDefault()
    return stepBack(key==='y'||e.shiftKey)
  }
  if(e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
    if(key==='arrowleft'&&!typing&&vp.back())return e.preventDefault()
    // The key's position, because Alt types other characters on some keyboards.
    const mode=e.code.match(/^Digit([123])$/)?.[1]
    if(mode&&doc){
      e.preventDefault()
      return chooseMode(Number(mode))
    }
  }
  if(key==='?'&&!typing&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault()
    return showKeys()
  }
  if(!prefs.hidden)cycleFocus(e,prefs)
  else if(!share.hidden)cycleFocus(e,share)
  else if(!toc.hidden&&mobile())cycleFocus(e,toc)
  if(e.key!=='Escape'||e.defaultPrevented)return
  if(!prefs.hidden)showPrefs(false)
  else if(!share.hidden)showShare(false)
  else if(find.isOpen())find.close()
  else if(reading)$('exit').click()
  else if(!toc.hidden&&(mobile()||toc.contains(e.target)))chooseToc(false)
})
/** Ctrl+Z outside the editor: undo the last change and show where it was. */
function stepBack(redoing){
  const line=vp.step(redoing)
  if(line==null)return
  draw()
  vp.showLine(line)
}
/** The element an anchor in the document points to. */
function anchorTarget(key){
  let id=key
  try{id=decodeURIComponent(key)}catch{}
  const candidate=$(id)
  const loose=looseSlug(id.replace(/^vista-/,''))
  return candidate&&page.contains(candidate)?candidate:$('vista-'+id.toLowerCase())||
    (loose&&[...page.querySelectorAll('h1,h2,h3,h4,h5,h6')].find(h=>looseSlug(h.id.slice(6))===loose))
}
function jump(key){
  const target=anchorTarget(key)
  if(target)vp.jump(target)
  else notice(t('noAnchor'))
}
async function openLink(url){
  if(url.startsWith('#'))return jump(url.slice(1))
  if(url.startsWith('//'))url='https:'+url
  if(/^(https?:\/\/|mailto:)/i.test(url)){
    try{await orca.shell.openExternal(url)}catch{notice(t('linkFailed'))}
  }else notice(t('relative',{url}),{action:[t('copyPath'),()=>copy(url,view,false)]})
}
page.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(b){
    const block=b.closest('.block')
    if(b.matches('.start'))return $('split').click()
    if(b.matches('.anchor'))return copy('#'+b.parentElement.id.slice(6),b)
    if(b.matches('.path')){
      const src=b.closest('.imgref').dataset.src
      return /^(https?:)?\/\//i.test(src)?openLink(src):copy(src,b)
    }
    if(b.matches('.copy')){
      const lines=block.querySelectorAll('.cline')
      return copy([...lines].map(el=>el.textContent).join('\n'),b)
    }
    if(b.matches('.wrap,.fold')){
      const state=blockState(block)
      if(b.matches('.wrap'))state.wrap=!(state.wrap??config.wrap)
      else state.folded=!state.folded
      states.set(block,state)
      return vp.keep(()=>paintBlock(block))
    }
  }
  const figure=e.target.closest('.diagram')
  if(figure?.querySelector('.drawing')){
    e.preventDefault()
    return showDiagram(figure,figure.querySelector('button.expand'))
  }
  const a=e.target.closest('a')
  if(a){e.preventDefault();return openLink(a.getAttribute('href')||'')}
  if(e.target.closest('.imgref')&&!getSelection().toString())notice(t('imageBlocked'))
})
page.addEventListener('dblclick',e=>{
  if(!e.target.closest('a,button,input,summary,.drawing,.imgref'))vp.locate(e.target)
})
page.addEventListener('change',e=>{
  const box=e.target
  if(!box.matches('.task-list-item-checkbox'))return
  const line=box.closest('[data-line].task-list-item')?.dataset.line
  if(line==null||!vp.toggleTask(Number(line),box.checked)){
    box.checked=!box.checked
    if(doc.readOnly)notice(t('readOnly'))
    return
  }
  page.querySelector('.task-list-item[data-line="'+line+'"] .task-list-item-checkbox')?.focus({preventScroll:true})
})
const exportScheme=()=>config.exportTheme==='current'?document.body.dataset.theme:config.exportTheme
const say=async(work,done,failed)=>{
  try{if(await work())notice(t(done))}
  catch(err){console.error(err);notice(t(failed))}
}
const save=async(name,mimeType,data)=>(await orca.files.saveAs({suggestedName:name,mimeType,data})).status==='saved'
$('saveHtml').onclick=()=>say(async()=>{
  const html=await htmlFile(page,style.textContent,exportScheme(),config,anchorTarget)
  const saved=await save(fileName(titleOf(page),'.html'),'text/html',html)
  if(saved)showShare(false)
  return saved
},'saved','saveFailed')
$('copyRich').onclick=()=>say(async()=>{
  if(!copyRich(await officeHtml(page),doc.value))throw Error('The clipboard refused the copy')
  showShare(false)
  return true
},'richCopied','copyFailed')
for(const type of ['png','svg'])$(type==='png'?'savePng':'saveSvg').onclick=()=>say(async()=>{
  const drawing=shownDrawing(),name=fileName(titleOf(page)+'-diagram','.'+type)
  if(type==='svg')return save(name,'image/svg+xml',svgFile(drawing).text)
  const {canvas}=await paint(drawing,getComputedStyle(document.body).backgroundColor)
  const blob=await new Promise(done=>canvas.toBlob(done,'image/png'))
  return save(name,'image/png',await blob.arrayBuffer())
},'imageSaved','imageFailed')
/** Follows the font of Orca's file editor, where this Orca version tells plugins about it. */
function editorFont(){
  if(!orca.host?.has('editor.readTypography'))return
  orca.on('editor.typography.changed',vp.typography)
  orca.host.call('editor.readTypography').then(vp.typography).catch(()=>{})
}
async function boot(){
  $('export').disabled=$('split').disabled=true
  const saved=await orca.storage.get('display').catch(()=>null)
  if(saved){
    if(Object.hasOwn(themes,saved.theme))config.theme=saved.theme
    if(Number.isInteger(saved.size)&&saved.size>=12&&saved.size<=24)config.size=saved.size
    for(const key of ['width','height'])if(Number.isFinite(saved[key])&&saved[key]>=28&&saved[key]<=72)config[key]=saved[key]
    for(const key of [...switches,'split','toc','imagesNote'])if(typeof saved[key]==='boolean')config[key]=saved[key]
    if(languages.includes(saved.lang))config.lang=saved.lang
    for(const key of ['axis','spacing','font','exportTheme'])if([...$(key).options].some(o=>o.value===saved[key]))config[key]=saved[key]
  }
  // Orca's language is known once the session has started.
  const initial=await start()
  setLanguage(config.lang)
  document.body.classList.remove('booting')
  systemDark=document.documentElement.classList.contains('dark')
  orca.on('theme',e=>{systemDark=e.colorScheme==='dark';appearance()})
  appearance()
  doc=initial
  document.body.classList.toggle('readonly',doc.readOnly)
  $('split').disabled=false
  editorFont()
  const load=()=>{vp.load(doc);document.body.classList.toggle('readonly',doc.readOnly);draw()}
  doc.onReplace(load)
  vp.load(doc)
  vp.options()
  if(config.split)vp.setSplit(true,false)
  if(config.toc&&!mobile())showToc(true,false)
  draw()
}
boot().catch(err=>{console.error(err);setLanguage(config.lang);document.body.classList.remove('booting');page.textContent=t('noDocument')})

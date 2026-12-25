// The keyboard shortcut sheet.
import {$} from './ui.js'
import {t,mac} from './i18n.js'
const groups=()=>[
  ['keysView',[['preview','Alt+1'],['split','Alt+2'],['read','Alt+3'],['findLabel','Ctrl+F'],['keyMatch','Enter','Shift+Enter'],['back','Alt+←'],['keyEsc','Esc'],['keys','?']]],
  ['keysEdit',[['keyUndo','Ctrl+Z'],['keyRedo',mac?'Shift+Ctrl+Z':'Ctrl+Y'],['keyBold','Ctrl+B'],['keyItalic','Ctrl+I'],['keyLink','Ctrl+K'],['keyIndent','Tab','Shift+Tab'],['keyLeave','Esc Tab']]],
  ['keysDiagram',[['keyZoom','+','−'],['keyFit','0'],['keyMove','← ↑ ↓ →']]]]
const symbols=mac?{Ctrl:'⌘',Alt:'⌥',Shift:'⇧'}:{}
function combo(text){
  const box=document.createElement('span')
  for(const key of text==='+'?['+']:text.split(/[+ ]/)){
    const kbd=document.createElement('kbd')
    kbd.textContent=symbols[key]||key
    box.append(kbd)
  }
  return box
}
export function showKeys(){
  $('keyList').replaceChildren(...groups().map(([title,rows])=>{
    const section=document.createElement('section'),heading=document.createElement('div'),list=document.createElement('dl')
    heading.className='group';heading.textContent=t(title)
    for(const [name,...keys] of rows){
      const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd')
      dt.textContent=t(name)
      dd.append(...keys.map(combo))
      row.append(dt,dd);list.append(row)
    }
    section.append(heading,list)
    return section
  }))
  $('keys').showModal()
}
$('keysClose').onclick=()=>$('keys').close()
$('keys').onclick=e=>{
  const r=$('keys').getBoundingClientRect()
  if(e.target===$('keys')&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))$('keys').close()
}

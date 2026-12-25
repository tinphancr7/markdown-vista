import {t,mac} from './i18n.js'
export const $=id=>document.getElementById(id)
const paths={
 list:'M4 4h16v16H4zM10 4v16M13 9h4m-4 4h4',
 eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
 split:'M5 4H19Q21 4 21 6V18Q21 20 19 20H5Q3 20 3 18V6Q3 4 5 4ZM12 4V20',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
 save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',close:'M6 6l12 12M6 18 18 6',
 search:'M17 10.5A6.5 6.5 0 1 1 4 10.5a6.5 6.5 0 1 1 13 0ZM15.5 15.5l5 5',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',minimize:'M9 4v5H4m11-5v5h5m0 6h-5v5M4 15h5v5',
 copy:'M9 9h11v11H9zM5 15H4V4h11v1',done:'M4 12l5 5L20 6',
 link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 1 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 1 0 7 7l2-2',
 wrap:'M3 6h18M3 12h13a3 3 0 0 1 0 6h-5l2.5-2.5M11 18l2.5 2.5M3 18h4',
 back:'M20 12H4M10 6l-6 6 6 6',
 bullet:'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01',
 number:'M10 6h11M10 12h11M10 18h11M4 5l1.5-1v5M3.6 14.6c.3-1.2 2.6-1.1 2.6.4 0 1.1-2.6 2.1-2.6 3.5h2.8',
 task:'M3 4h6v6H3zM13 7h8M3 17l2 2 4-4M13 17h8',quote:'M4 5v14M9 7h11M9 12h11M9 17h7',
 table:'M3 5h18v14H3zM3 10h18M9 5v14M15 5v14',codeBlock:'M3 4h18v16H3zM9.5 9l-3 3 3 3M14.5 9l3 3-3 3',
 diagram:'M3 4h8v6H3zM13 14h8v6h-8zM7 10v7h6',
 chevron:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 fit:'M3 5h18v14H3zM7 9h10v6H7z',code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
 image:'M3 4h18v16H3zM3 17l5-6 4 4 3-3 6 6M17 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 tip:'M9 18h6m-5 3h4M9 15c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5M12 7v.6',
 warning:'M12 3 2 20h20L12 3ZM12 10v4M12 17v.2'
}
export const icon=name=>'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
for(const el of document.querySelectorAll('[data-icon]')){
  el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon))
}
export const btn=(name,cls,label)=>'<button type="button" class="'+cls+'" title="'+label+'" aria-label="'+label+'">'+icon(name)+'</button>'
export function label(el,text){el.title=text;el.setAttribute('aria-label',text)}
let timer
const box=$('notice')
export function hideNotice(){
  clearTimeout(timer)
  if(box.contains(document.activeElement))$('view').focus({preventScroll:true})
  box.hidden=true
}
/** Shows a message long enough to read. `action` is `[label, run]`; `keep` leaves it until it is answered. */
export function notice(text,{action,keep=false}={}){
  hideNotice()
  // Messages must sit inside an open dialog to be seen above it.
  const host=document.querySelector('dialog[open]')||document.body
  if(box.parentElement!==host)host.append(box)
  const message=document.createElement('span')
  message.textContent=text
  box.replaceChildren(message)
  if(action){
    const b=document.createElement('button')
    b.type='button';b.textContent=action[0]
    b.onclick=()=>{hideNotice();action[1]()}
    box.append(b)
  }
  box.hidden=false
  const wait=keep?0:Math.max(2800,1200+text.length*60)+(action?4000:0)
  const start=()=>{clearTimeout(timer);if(wait)timer=setTimeout(hideNotice,wait)}
  // Reading or reaching for the button must not race the clock.
  box.onpointerenter=box.onfocusin=()=>clearTimeout(timer)
  box.onpointerleave=box.onfocusout=start
  start()
}
/** Copies text and confirms on `button`. Without `mark`, only a message confirms it. */
export async function copy(text,button,mark=true){
  const input=document.createElement('textarea')
  input.value=text
  input.className='clip'
  input.readOnly=true
  input.setAttribute('aria-label',t('copyText'))
  document.body.append(input)
  input.focus({preventScroll:true});input.select()
  let ok=false
  try{ok=document.execCommand('copy')}catch{}
  if(!ok){
    try{await navigator.clipboard.writeText(text);ok=true}catch{}
  }
  if(!ok){
    notice(t('copyManual',{key:mac?'⌘C':'Ctrl+C'}))
    input.onblur=()=>input.remove()
    input.oncopy=()=>setTimeout(()=>{input.remove();button.focus({preventScroll:true});notice(t('copied'))},0)
    input.onkeydown=e=>{if(e.key==='Escape')button.focus({preventScroll:true})}
    return
  }
  input.remove()
  button.focus({preventScroll:true})
  const old=button.innerHTML
  if(mark&&!button.classList.contains('copied')){
    button.classList.add('copied')
    button.innerHTML=icon('done')
    setTimeout(()=>{button.innerHTML=old;button.classList.remove('copied')},1500)
  }
  notice(t('copied'))
}
export function cycleFocus(e,area){
  if(e.key!=='Tab')return
  const els=[...area.querySelectorAll('button:not(:disabled),input,select')].filter(el=>el.getClientRects().length)
  if(e.shiftKey&&document.activeElement===els[0]){
    e.preventDefault();els.at(-1)?.focus()
  }else if(!e.shiftKey&&document.activeElement===els.at(-1)){
    e.preventDefault();els[0]?.focus()
  }
}

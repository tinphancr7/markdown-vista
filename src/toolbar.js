// The formatting toolbar above the editor.
import {$} from './ui.js'
import {commands,setHeading,formatAt} from './keys.js'

export function createToolbar(getEditor){
  const bar=$('toolbar'),level=$('level'),items=[level,...bar.querySelectorAll('button')]
  let frame,byKey=false
  const run=command=>{
    const editor=getEditor()
    if(!editor||editor.state.readOnly)return
    command(editor)
    editor.focus()
  }
  for(const button of bar.querySelectorAll('button')){
    // Keep the selection visible in the editor while the button is pressed.
    button.onpointerdown=e=>e.preventDefault()
    button.onclick=()=>run(commands[button.dataset.cmd])
  }
  level.onpointerdown=()=>{byKey=false}
  level.onchange=()=>{
    run(setHeading(Number(level.value)))
    if(byKey)level.focus()
  }
  // One Tab stop for the whole toolbar; arrows move inside it.
  const stop=target=>items.forEach(el=>{el.tabIndex=el===target?0:-1})
  stop(level)
  bar.onfocusin=e=>stop(e.target)
  bar.onkeydown=e=>{
    byKey=true
    const at=items.indexOf(document.activeElement)
    const next={ArrowRight:at+1,ArrowLeft:at-1,Home:0,End:items.length-1}[e.key]
    if(next===undefined||at<0)return
    e.preventDefault()
    items[(next+items.length)%items.length].focus()
  }
  return {
    /** Shows the formatting at the cursor. */
    update(state){
      if(bar.hidden)return
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(()=>{
        const {active,heading}=formatAt(state)
        level.value=String(heading)
        for(const button of bar.querySelectorAll('[aria-pressed]'))button.setAttribute('aria-pressed',String(active.has(button.dataset.cmd)))
      })
    }
  }
}

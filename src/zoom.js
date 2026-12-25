import {$} from './ui.js'
const dialog=$('viewer'),canvas=$('canvas')
let svg,w,h,zoom=1,x,y,drag,back
/** The drawing on show, for saving it as an image. */
export const shownDrawing=()=>svg
function paint(){
  const bound=(v,n,limit)=>n<=limit?(limit-n)/2:Math.max(limit-n,Math.min(0,v))
  x=bound(x,w*zoom,canvas.clientWidth)
  y=bound(y,h*zoom,canvas.clientHeight)
  svg.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')'
  $('scale').textContent=Math.round(zoom*100)+'%'
  $('out').disabled=zoom<=.05;$('in').disabled=zoom>=8
}
function scale(n,cx=canvas.clientWidth/2,cy=canvas.clientHeight/2){
  const z=Math.min(8,Math.max(.05,n))
  x=cx-(cx-x)*z/zoom;y=cy-(cy-y)*z/zoom;zoom=z;paint()
}
function fit(readable=false){
  const ratio=Math.min((canvas.clientWidth-32)/w,(canvas.clientHeight-32)/h,2)
  zoom=Math.max(readable?1:.01,ratio)
  x=(canvas.clientWidth-w*zoom)/2;y=(canvas.clientHeight-h*zoom)/2
  paint()
}
export function showDiagram(figure,opener){
  const original=figure.querySelector('.drawing svg')
  if(!original)return
  back=opener
  svg=original.cloneNode(true)
  w=original.viewBox.baseVal.width||original.clientWidth||640
  h=original.viewBox.baseVal.height||original.clientHeight||360
  svg.style.cssText='position:absolute;top:0;left:0;max-width:none;width:'+w+'px;height:'+h+'px;transform-origin:0 0'
  canvas.replaceChildren(svg)
  dialog.showModal()
  canvas.focus({preventScroll:true})
  fit(true)
}
$('in').onclick=()=>scale(zoom*1.25)
$('out').onclick=()=>scale(zoom/1.25)
$('fit').onclick=()=>fit()
$('scale').onclick=()=>scale(1)
$('dismiss').onclick=()=>dialog.close()
dialog.onclose=()=>{canvas.replaceChildren();svg=null;drag=null;back?.focus({preventScroll:true})}
canvas.onwheel=e=>{e.preventDefault();const b=canvas.getBoundingClientRect();scale(zoom*(e.deltaY<0?1.15:1/1.15),e.clientX-b.left,e.clientY-b.top)}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX-x,y:e.clientY-y};canvas.focus()}
canvas.onpointermove=e=>{if(drag){x=e.clientX-drag.x;y=e.clientY-drag.y;paint()}}
canvas.onlostpointercapture=()=>drag=null
canvas.ondblclick=()=>zoom<1?scale(1):fit()
dialog.onkeydown=e=>{
  switch(e.key){
    case '+':case '=':scale(zoom*1.25);break
    case '-':scale(zoom/1.25);break
    case '0':fit();break
    case 'ArrowUp':y+=60;break
    case 'ArrowDown':y-=60;break
    case 'ArrowLeft':x+=60;break
    case 'ArrowRight':x-=60;break
    default:return
  }
  e.preventDefault();paint()
}
new ResizeObserver(()=>{if(svg)paint()}).observe(canvas)

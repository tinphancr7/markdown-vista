import {chromium} from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')+'/'
export const plugin=path.resolve(root,process.env.PLUGIN_DIR||'plugin')
const dir=process.env.LOCALAPPDATA+'/ms-playwright'
const bin=fs.readdirSync(dir).find(p=>p.startsWith('chromium_headless_shell-'))
const exe=fs.readdirSync(dir+'/'+bin,{recursive:true}).find(p=>/headless[-_]shell\.exe$/.test(p))
export const launch=()=>chromium.launch({executablePath:dir+'/'+bin+'/'+exe})
export const page=pathToFileURL(plugin+'/editor/index.html').href
// Orca's content policy for isolated frames, so the tests fail where Orca would block something.
const policy="default-src 'none'; connect-src 'none'; script-src 'unsafe-inline' file:; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'"
/** Opens the built editor on `text` with a stand-in for Orca's frame API. */
export async function open(text,{width=1100,height=850,readOnly=false,locale='en',saved=null}={}){
  const browser=await launch()
  const p=await browser.newPage({viewport:{width,height}})
  p.setDefaultTimeout(6000);p.setDefaultNavigationTimeout(30000)
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await p.addInitScript(([text,readOnly,locale,saved])=>{
    let cb;window.changes=[];window.saves=[];window.copies=[];window.events={};window.opened=[]
    document.addEventListener('copy',()=>copies.push(document.activeElement.value))
    window.session={value:text,readOnly,change(n){this.value=n;changes.push(n)},onReplace(f){cb=f}}
    window.replace=t=>{session.value=t;cb(t)}
    window.orca={locale,host:{has:m=>m==='editor.readTypography',call:async()=>({fontFamily:'Consolas',cssFontFamily:'Consolas, monospace',fontSize:15,fontWeight:'400',lineHeight:0,fontLigatures:false,wordWrap:'on',minimap:false})},storage:{get:async()=>window.saved??saved,set:async(k,v)=>window.saved=v},document:{session:async()=>session},on:(n,f)=>events[n]=f,shell:{openExternal:async u=>(opened.push(u),{opened:true})},files:{saveAs:async o=>{window.html=o.data;saves.push({name:o.suggestedName,type:o.mimeType,data:o.data});return{status:'saved'}}}}
  },[text,readOnly,locale,saved])
  await p.route('**/editor/index.html',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync(plugin+'/editor/index.html','utf8').replace('<meta charset="utf-8">','$&<meta http-equiv="Content-Security-Policy" content="'+policy+'">')}))
  await p.goto(page)
  const ready=()=>p.waitForSelector('#export:enabled',{timeout:20000})
  await ready()
  const show=async t=>{await p.evaluate(t=>{replace(t);document.querySelector('#view').scrollTop=0},t);await p.waitForTimeout(50);await ready()}
  return {browser,p,errors,show,ready,value:()=>p.evaluate(()=>session.value)}
}

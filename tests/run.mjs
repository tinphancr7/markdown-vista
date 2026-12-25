// Runs every browser suite at the same time and prints each result.
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const suites=['core','render','editor','mermaid','language','comfort','tools']
const results=await Promise.all(suites.map(name=>new Promise(done=>{
  let out='';const child=spawn(process.execPath,[fileURLToPath(new URL(name+'.mjs',import.meta.url))])
  child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>out+=d)
  child.on('close',code=>{console.log((code?'FAIL ':'ok   ')+name+'\n'+out.trim().slice(0,5000)+'\n');done(code)})
})))
process.exitCode=results.some(Boolean)?1:0

import fs from 'node:fs'
import {build} from 'esbuild'
const dest = 'plugin/editor/'
const fonts=['inter','source-serif-4'].map(name=>{
  const root='node_modules/@fontsource-variable/'+name+'/'
  return fs.readFileSync(root+'index.css','utf8').match(/@font-face\s*\{[^}]+\}/g)
    .filter(rule=>/-(vietnamese|latin|latin-ext)-wght/.test(rule)).join('\n')
    .replace(/url\(\.\/(files\/[\w-]+\.woff2)\)/g,(_,file)=>
      'url(data:font/woff2;base64,'+fs.readFileSync(root+file).toString('base64')+')')
}).join('\n')
const katex = fs.readFileSync('node_modules/katex/dist/katex.min.css','utf8')
  .replace(/src:url\((fonts\/[\w-]+\.woff2)\)[^}]+/g,(_,file) =>
    'src:url(data:font/woff2;base64,'+fs.readFileSync('node_modules/katex/dist/'+file).toString('base64')+') format("woff2")')
const shared={bundle:true,minify:true,target:'chrome120',platform:'browser',metafile:true,legalComments:'none',logLevel:'warning'}
// Mermaid is bundled from source, not copied prebuilt, so it uses the patched KaTeX and every library in it is known.
const results = await Promise.all([
  build({...shared,entryPoints:['src/main.js'],outfile:dest+'app.js',loader:{'.css':'text'},
    define:{'KATEX_STYLE':JSON.stringify(katex+fonts),'process.env.NODE_ENV':'"production"'}}),
  build({...shared,entryPoints:['src/mermaid.js'],outfile:dest+'mermaid.js',define:{'process.env.NODE_ENV':'"production"'}})])

const dirs = new Set(['node_modules/katex','node_modules/@fontsource-variable/inter','node_modules/@fontsource-variable/source-serif-4'])
for (const {metafile} of results) for (const file of Object.keys(metafile.inputs)) {
  const dir = file.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1]
  if(dir) dirs.add(dir)
}
// Libraries with the same license text share one entry.
const texts=new Map()
const missing=[]
for (const dir of [...dirs].sort()){
  const pkg=JSON.parse(fs.readFileSync(dir+'/package.json','utf8'))
  const files=fs.readdirSync(dir).filter(n=>/^(licen[cs]e|copying|notice)([-.].*)?$/i.test(n)).sort()
  let text=files.map(f=>fs.readFileSync(dir+'/'+f,'utf8').replace(/\r\n/g,'\n').trim()).join('\n\n')
  if(!text){
    const readme=fs.readdirSync(dir).find(n=>/^readme(\.md)?$/i.test(n))
    text=(readme&&fs.readFileSync(dir+'/'+readme,'utf8').match(/^#+ *licen[cs]e[\s\S]*/im)?.[0].trim())||''
    missing.push(pkg.name+' '+pkg.version+' ('+(pkg.license||'?')+')'+(text?' - using README':''))
    text='License: '+(pkg.license||'see project')+'\nAuthor: '+(pkg.author?.name||pkg.author||'see project')+'\nSource: '+(pkg.repository?.url||pkg.repository||pkg.homepage||'')+(text?'\n\n'+text:'')
  }
  const names=texts.get(text)||[]
  names.push(pkg.name+' '+pkg.version+(pkg.license?' ('+pkg.license+')':''))
  texts.set(text,names)
}
fs.writeFileSync('plugin/THIRD-PARTY.txt','Markdown Vista includes the following third-party software.\n'+
  [...texts].map(([text,names])=>'\n'+'='.repeat(78)+'\n'+names.join('\n')+'\n'+'-'.repeat(78)+'\n'+text+'\n').join(''))
console.log('Libraries:',dirs.size,'| without a license file:',missing.length?missing.join('; '):'none')

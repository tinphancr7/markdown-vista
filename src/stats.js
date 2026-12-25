// Word count and reading time, shown under the contents.
import {$} from './ui.js'
import {t,current} from './i18n.js'
const skip='pre,.block,button,style,.diagram,.katex,.imgref,.properties,.index,.empty'
const word=/[\p{L}\p{N}]+(?:['’._-][\p{L}\p{N}]+)*/gu,cjk=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu
let timer
/** Counts once the page has been still for a moment, and only while it is visible. */
export function countWords(page){
  clearTimeout(timer)
  if($('toc').hidden)return
  timer=setTimeout(()=>{
    const walker=document.createTreeWalker(page,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,node=>node.nodeType===1?node.matches(skip)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_SKIP:NodeFilter.FILTER_ACCEPT)
    let words=0,signs=0
    for(let node;node=walker.nextNode();){
      // Chinese and Japanese are written without spaces, so count their characters.
      const text=node.data.replace(cjk,()=>{signs++;return ' '})
      words+=text.match(word)?.length||0
    }
    const all=words+signs
    $('stats').textContent=all===1?t('statsOne'):all?t('stats',{words:all.toLocaleString(current()),minutes:Math.max(1,Math.round(words/220+signs/400))}):''
  },250)
}

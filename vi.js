import { FS, resolvePathTokensFrom, isBinaryByExt } from './generated/filesystem.js';
import { mdToHtml, viCommand } from './fs.js';

const screen=document.getElementById('screen'),view=document.getElementById('vi-content'),status=document.getElementById('status'),form=document.getElementById('command'),cmd=document.getElementById('vi-cmd');
const params=new URLSearchParams(location.search),path=(params.get('p')||'').split('/').filter(Boolean);
const resolved=resolvePathTokensFrom([FS],path),node=resolved.ok?resolved.stack.at(-1):null;
const canonical=resolved.stack.slice(1).map(n=>n.name).join('/');
const key='vi:'+canonical;
const state={mode:'loading',content:'',saved:'',binary:false,search:'',match:-1,g:false};
function dirty(){return state.content!==state.saved;}
function message(text){status.textContent=text;}
function updateStatus(){message(state.mode==='insert'?'-- INSERT -- (Esc to return)':(dirty()?'[modified] ':'')+'NORMAL — i insert, j/k scroll, gg/G, / search, :q quit');}
function render(){
  view.replaceChildren();
  if(state.binary){
    view.append('Open link: ');
    const a=document.createElement('a');a.href=node.href;a.textContent=node.href;a.target='_blank';a.rel='noopener';view.append(a);
  }else if(/\.md$/i.test(node.name)){view.innerHTML=mdToHtml(state.content);}
  else{
    const re=/https?:\/\/[^\s<>"')]+/gi;let last=0;
    for(const m of state.content.matchAll(re)){
      view.append(state.content.slice(last,m.index));
      const a=document.createElement('a');a.href=m[0];a.textContent=m[0];a.target='_blank';a.rel='noopener noreferrer';view.append(a);
      last=m.index+m[0].length;
    }
    view.append(state.content.slice(last));
  }
}
function enterInsert(){
  if(state.mode!=='normal')return;
  if(state.binary){message('File is read-only');return;}
  state.mode='insert';view.hidden=true;
  const editor=document.createElement('textarea');editor.id='editor';editor.value=state.content;
  editor.setAttribute('aria-label','File editor');editor.spellcheck=false;
  screen.append(editor);editor.focus();editor.setSelectionRange(0,0);updateStatus();
}
function exitInsert(){
  if(state.mode!=='insert')return;
  const editor=document.getElementById('editor');state.content=editor.value;editor.remove();
  state.mode='normal';view.hidden=false;render();updateStatus();screen.focus({preventScroll:true});
}
function quit(){
  const back=new URL(document.referrer||location.href);
  if(document.referrer&&back.origin===location.origin&&(/\/(?:index\.html)?$/.test(back.pathname))){
    history.back();return;
  }
  const from=params.get('from')??path.slice(0,-1).join('/');
  location.replace('index.html#'+encodeURIComponent(from));
}
function saveBuffer(){
  try{localStorage.setItem(key,state.content);}catch{message('Could not save locally; buffer retained');return false;}
  state.saved=state.content;
  const url=URL.createObjectURL(new Blob([state.content],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=node.name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);return true;
}
function runCommand(raw){
  switch(viCommand(raw,dirty(),state.binary)){
    case 'quit':quit();return;
    case 'warn':message('No write since last change (use :q!)');return;
    case 'save':
      // Let the browser process the download before leaving the document.
      if(saveBuffer())setTimeout(quit,250);
      return;
    case 'readonly':message('File is read-only');return;
    case 'cancel':updateStatus();return;
    default:message(':'+raw+' not recognized (use :q, :q!, or :wq)');
  }
}
function openCommand(prefix){
  if(state.mode!=='normal')return;
  state.mode=prefix==='/'?'search':'command';document.getElementById('command-prefix').textContent=prefix;
  form.hidden=false;cmd.value='';cmd.focus();
}
function closeCommand(){form.hidden=true;cmd.value='';state.mode='normal';screen.focus({preventScroll:true});}
function highlightSearch(q){
  render();state.search=q;state.match=-1;
  if(!q)return;
  const walker=document.createTreeWalker(view,NodeFilter.SHOW_TEXT),nodes=[];
  while(walker.nextNode())nodes.push(walker.currentNode);
  const needle=q.toLowerCase();
  for(const n of nodes){
    const text=n.data,lower=text.toLowerCase(),frag=document.createDocumentFragment();let last=0,index;
    while((index=lower.indexOf(needle,last))!==-1){
      frag.append(text.slice(last,index));const mark=document.createElement('mark');mark.className='hl';mark.textContent=text.slice(index,index+q.length);frag.append(mark);last=index+q.length;
    }
    if(last){frag.append(text.slice(last));n.replaceWith(frag);}
  }
  nextMatch(1);
}
function nextMatch(step){
  const matches=view.querySelectorAll('.hl');
  if(!matches.length){message('Pattern not found: '+state.search);return;}
  state.match=state.match<0?(step>0?0:matches.length-1):(state.match+step+matches.length)%matches.length;
  matches[state.match].scrollIntoView({block:'center'});message('/'+state.search+' '+(state.match+1)+'/'+matches.length);
}
function normalKey(k){
  if(k!=='g')state.g=false;
  switch(k){
    case 'i':enterInsert();break;
    case ':':case '/':openCommand(k);break;
    case 'j':case 'ArrowDown':screen.scrollTop+=24;break;
    case 'k':case 'ArrowUp':screen.scrollTop-=24;break;
    case 'PageDown':screen.scrollTop+=screen.clientHeight*.9;break;
    case 'PageUp':screen.scrollTop-=screen.clientHeight*.9;break;
    case 'g':if(state.g){screen.scrollTop=0;state.g=false;}else state.g=true;break;
    case 'gg':case 'Home':screen.scrollTop=0;break;
    case 'G':case 'End':screen.scrollTop=screen.scrollHeight;break;
    case 'n':nextMatch(1);break;
    case 'N':nextMatch(-1);break;
  }
}
form.addEventListener('submit',e=>{
  e.preventDefault();const mode=state.mode,raw=cmd.value.trim();closeCommand();
  if(mode==='search'){if(raw)highlightSearch(raw);else updateStatus();}
  else runCommand(raw);
});
document.addEventListener('keydown',e=>{
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
  if(state.mode==='insert'){
    if(e.key==='Escape'){e.preventDefault();exitInsert();}
    return;
  }
  if(state.mode==='command'||state.mode==='search'){
    if(e.key==='Escape'){e.preventDefault();closeCommand();updateStatus();}
    return;
  }
  if(state.mode!=='normal')return;
  if(['i',':','/','j','k','g','G','n','N','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key)){
    e.preventDefault();normalKey(e.key);
  }
});
document.querySelector('.keys').addEventListener('click',e=>{
  const k=e.target.closest('button')?.dataset.key;if(!k)return;
  if(state.mode==='insert'){if(k==='Escape')exitInsert();return;}
  if(state.mode==='command'||state.mode==='search'){if(k==='Escape'){closeCommand();updateStatus();}return;}
  if(state.mode!=='normal')return;
  if(k.startsWith(':'))runCommand(k.slice(1));else normalKey(k);
});
(async function boot(){
  if(!node||node.type!=='file'){message('No such file');const a=document.createElement('a');a.href='index.html';a.textContent='Return to terminal';view.append(a);return;}
  document.getElementById('filename').textContent='vi — '+node.name;
  state.binary=isBinaryByExt(node.name);
  if(!state.binary){
    let local=null;try{local=localStorage.getItem(key);}catch{}
    try{
      if(local!==null)state.content=local;
      else if(node.href){const r=await fetch(node.href);if(!r.ok)throw Error('HTTP '+r.status);state.content=await r.text();}
      else state.content=node.content||'';
    }catch(e){message('Failed to load '+node.name+': '+e.message);const a=document.createElement('a');a.href='index.html';a.textContent='Return to terminal';view.append(a);return;}
  }
  state.saved=state.content;state.mode='normal';render();updateStatus();screen.scrollTop=0;
})();

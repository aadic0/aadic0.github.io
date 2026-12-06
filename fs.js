export function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function inlineMarkdown(line){
  const tokens=/(\x60[^\x60]+\x60|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>"')]+|\*\*[^*]+\*\*|\*[^*]+\*)/gi;
  let out='',last=0;
  for(const m of line.matchAll(tokens)){
    out+=escapeHtml(line.slice(last,m.index));
    const t=m[0];
    if(t.startsWith('\x60'))out+='<code>'+escapeHtml(t.slice(1,-1))+'</code>';
    else if(t.startsWith('[')){
      const a=t.match(/^\[([^\]]+)\]\((.+)\)$/);
      out+='<a href="'+escapeHtml(a[2])+'" target="_blank" rel="noopener noreferrer">'+escapeHtml(a[1])+'</a>';
    }else if(/^https?:\/\//i.test(t))out+='<a href="'+escapeHtml(t)+'" target="_blank" rel="noopener noreferrer">'+escapeHtml(t)+'</a>';
    else if(t.startsWith('**'))out+='<strong>'+escapeHtml(t.slice(2,-2))+'</strong>';
    else out+='<em>'+escapeHtml(t.slice(1,-1))+'</em>';
    last=m.index+t.length;
  }
  return out+escapeHtml(line.slice(last));
}
export function mdToHtml(md){
  const out=[];let fence=false,list=false,code=[];
  const closeList=()=>{if(list){out.push('</ul>');list=false;}};
  for(const line of md.replace(/\r\n/g,'\n').split('\n')){
    if(line.startsWith('\x60\x60\x60')){
      closeList();if(fence){out.push('<pre><code>'+escapeHtml(code.join('\n'))+'</code></pre>');code=[];}
      fence=!fence;continue;
    }
    if(fence){code.push(line);continue;}
    const heading=line.match(/^(#{1,6})\s+(.+)$/),item=line.match(/^\s*[-*]\s+(.+)$/);
    if(item){if(!list){out.push('<ul>');list=true;}out.push('<li>'+inlineMarkdown(item[1])+'</li>');continue;}
    closeList();
    if(heading){const n=heading[1].length;out.push('<h'+n+'>'+inlineMarkdown(heading[2])+'</h'+n+'>');}
    else if(line.trim())out.push('<p>'+inlineMarkdown(line)+'</p>');
  }
  closeList();if(fence)out.push('<pre><code>'+escapeHtml(code.join('\n'))+'</code></pre>');
  return out.join('\n');
}
export function viCommand(command,dirty,binary){
  if(command==='q!')return 'quit';
  if(command==='q')return dirty?'warn':'quit';
  if(command==='wq')return binary?'readonly':'save';
  return command===''?'cancel':'unknown';
}

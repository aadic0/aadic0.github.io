const FS = {
    name: '/', type: 'dir', children: [
      { name: 'Home', type: 'dir', children: [
        { name: 'welcome.txt', type: 'file', href: 'posts/welcome.txt' }
      ]},
      { name: 'About', type: 'dir', children: [
        { name: 'about.txt', type: 'file', content: `I'm a software developer focused on low-level systems, DB engine internals, and XR.\n- IBM Db2 intern (C++)\n- UCalgary Mixed Reality — VP, software\n- Interests: OS, embedded, HPC\nLinks: https://github.com/aadic0  https://www.linkedin.com/in/aadichauhan/` },
        { name: 'skills.txt', type: 'file', content: `C, C++, Python, JS; PIC24F; Unity (Quest 3); Docker, Jenkins; SQL.` }
      ]},
      { name: 'Projects', type: 'dir', children: [
        { name: 'Custom_kernel', type: 'file', content: `Custom kernel playground\nWhat: Hobby kernel experiments (paging, syscalls, scheduler).\nRepo: https://github.com/REPO_PLACEHOLDER` },
        { name: 'AR_headset', type: 'file', content: `AR Headset\nLattePanda + Leap Motion; world-locked windows.\nRepo: https://github.com/REPO_PLACEHOLDER` }
      ]},
      { name: 'Blog', type: 'dir', children: [
        { name: 'hello-terminal.md', type: 'file', href: 'posts/hello-terminal.md' },
        { name: 'perf-notes.md', type: 'file', href: 'posts/perf-notes.md' }
      ]},
      { name: 'Resume.pdf', type: 'file', href: 'resume.pdf', content: 'Open resume link: ./resume.pdf' },
      { name: 'Contact', type: 'dir', children: [
        { name: 'email.txt', type: 'file', content: `Email: aadityasinh.chauhan@ucalgary.ca` },
        { name: 'Github.txt', type: 'file', content: `GitHub: https://github.com/aadic0` },
        { name: 'Linkedin.txt', type: 'file', content: `LinkedIn: https://www.linkedin.com/in/aadi-chauhan/` }
      ]}
    ]
  };

function findChild(dir,name){return (dir.children||[]).find(c=>c.name.toLowerCase()===name.toLowerCase());}
function resolvePathTokensFrom(startStack,tokens){
  const stack=[...startStack];
  for(const tok of tokens){
    if(!tok||tok==='.')continue;
    if(stack.at(-1).type!=='dir')return {ok:false,stack,missing:tok};
    if(tok==='..'){if(stack.length>1)stack.pop();continue;}
    const child=findChild(stack.at(-1),tok);
    if(!child)return {ok:false,stack,missing:tok};
    stack.push(child);
  }
  return {ok:true,stack};
}
function isBinaryByExt(name){return /\.(pdf|png|jpe?g|gif|webp|zip)$/i.test(name);}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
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
function mdToHtml(md){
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
function viCommand(command,dirty,binary){
  if(command==='q!')return 'quit';
  if(command==='q')return dirty?'warn':'quit';
  if(command==='wq')return binary?'readonly':'save';
  return command===''?'cancel':'unknown';
}

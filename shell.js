import { FS, findChild, resolvePathTokensFrom, isBinaryByExt } from './generated/filesystem.js';
import { escapeHtml, mdToHtml, viCommand } from './fs.js';

const screen = document.getElementById('screen');
  const state = {
    cwd: [FS], history: [], histIdx: -1,
    mode: 'shell', historyDraft: ''
  };
  const username='guest', hostname='aadi';
  window.addEventListener('focus',()=>focusLatestInput());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)focusLatestInput();});
  screen.addEventListener('click',(e)=>{if(!e.target.closest('a')&&!window.getSelection()?.toString())focusLatestInput();});
  window.addEventListener('pageshow',()=>{
    if(!document.getElementById('input'))newInputLine();
    else focusLatestInput();
  });

  // Utilities; i dont care that making all my helper functions one line is a bad development choice, this shit looks cool as hell
  function prompt(){ return `<span class="prompt">${username}@${hostname}</span>:<span class="path">${getCwdPath()}</span>$`; }
  function getCwdPath(){ const names = state.cwd.map(n=>n.name).filter((_,i)=>i>0); return `~/${names.join('/')}`.replace(/\/+$/, ''); }
  function list(dir){ return (dir.children||[]).map(c=> c.type==='dir'?`<span class="dir">${c.name}</span>`:`<span class="file">${c.name}</span>`).join('  '); }
  function printLine(html){ const el=document.createElement('div'); el.className='line'; el.innerHTML=html; screen.appendChild(el); screen.scrollTop=screen.scrollHeight; }
  function printBlock(text){ text.split('\n').forEach(l=>printLine(l)); }
  function newInputLine(){ finalizeCurrentInput(); const row=document.createElement('div'); row.className='line'; row.innerHTML=`${prompt()} <span id="input" contenteditable="plaintext-only" spellcheck="false" inputmode="text" autocapitalize="none" autocorrect="off" aria-label="terminal input"></span><span class="caret" aria-hidden="true"></span>`; screen.appendChild(row); placeCaretAtEnd(document.getElementById('input')); screen.scrollTop=screen.scrollHeight; }
  function finalizeCurrentInput(){ const prev = document.getElementById('input'); if(prev){ prev.removeAttribute('id'); prev.setAttribute('contenteditable','false'); const caret = prev.nextElementSibling; if(caret && caret.classList.contains('caret')) caret.remove();}}
  function placeCaretAtEnd(el){ el?.focus(); const r=document.createRange(); r.selectNodeContents(el); r.collapse(false); const s=window.getSelection(); s.removeAllRanges(); s.addRange(r); }
  function extractFirstUrl(text){ const re = /https?:\/\/[^\s)"'>]+/; const m = re.exec(text||''); return m?m[0]:null; }
  function isPrintableKey(e){ return e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey; }
  function focusLatestInput(insertChar){const el=document.getElementById('input');if(!el)return false;if(document.activeElement!==el)placeCaretAtEnd(el);if(insertChar){el.textContent+=insertChar;placeCaretAtEnd(el);}return true;}


  // Tab-local session state. Store plain text only, never executable markup.
  const sessionKey = 'terminal-session-v1';
  function saveSession(){
    try {
      const lines = Array.from(screen.querySelectorAll('.line'))
        .filter(row => !row.querySelector('#input'))
        .slice(-200).map(row => row.textContent.slice(0, 4000));
      sessionStorage.setItem(sessionKey, JSON.stringify({
        history: state.history.slice(-100), lines
      }));
    } catch {}
  }
  function restoreSession(){
    try {
      const saved = JSON.parse(sessionStorage.getItem(sessionKey));
      if (!saved || !Array.isArray(saved.history) || !Array.isArray(saved.lines)) return false;
      state.history = saved.history.filter(value => typeof value === 'string').slice(-100);
      state.histIdx = state.history.length;
      for (const line of saved.lines.slice(-200)) {
        if (typeof line === 'string') printLine(escapeHtml(line.slice(0, 4000)));
      }
      return screen.childElementCount > 0;
    } catch { return false; }
  }
  window.addEventListener('pagehide', saveSession);

  // Shell
  function handleShell(cmd){
    const [base, ...restRaw] = cmd.trim().split(/\s+/); const rest = restRaw.join(' ');
    if(!base){ newInputLine(); return; }
    switch(base){
      case 'help':printBlock(`Available commands:\n  ls                List items\n  cd &lt;dir&gt;          Change directory (.. & absolute names supported)\n  vi &lt;file&gt;         View file content (Markdown supported)\n  clear             Clear the screen\n  open &lt;file|url&gt;   Open first URL in the file or a given URL\n  pwd               Print working directory\n  test              Run built-in checks`);break;
      case 'ls': printLine(list(state.cwd.at(-1))); break;
      case 'pwd': printLine(getCwdPath()); break;
      case 'clear': screen.innerHTML=''; break;
      case 'cd': {
        if(!rest){ state.cwd=[FS]; location.hash=''; break; }
        const parts=rest.split('/').filter(Boolean);
        const start=(state.cwd.length===1||/^[A-Za-z]/.test(parts[0]))?[FS]:[...state.cwd];
        const resolved=resolvePathTokensFrom(start,parts);
        if(!resolved.ok||resolved.stack.at(-1).type!=='dir'){ printLine(`<span class="error">cd: no such directory: ${escapeHtml(rest)}</span>`);} else { state.cwd=resolved.stack; location.hash="#"+encodeURIComponent(state.cwd.map(n=>n.name).slice(1).join('/')); }
        break; }
      case 'vi': return openVi(rest);

      case 'open': {
        if(!rest){ printLine(`<span class="error">open: path or url required</span>`); break; }

        // Absolute only for ~/ or / ; otherwise relative to CWD
        let startStack = [...state.cwd];
        let pathArg = rest.trim();
        if (pathArg.startsWith('~/') || pathArg.startsWith('/')) {
            startStack = [FS];
            pathArg = pathArg.replace(/^~?\//,'');
        }

        // If it looks like a URL, open directly
        if (/^https?:\/\//i.test(pathArg)) { window.open(pathArg,'_blank','noopener'); break; }

        const parts = pathArg.split('/').filter(Boolean);
        const resolved = resolvePathTokensFrom(startStack, parts);
        const node = resolved.ok ? resolved.stack.at(-1) : null;

        if(node?.type==='file'){
            const url = node.url || node.href || extractFirstUrl(node.content);
            if(url){ window.open(url,'_blank','noopener'); printLine(`Opened: ${escapeHtml(url)}`); }
            else { printLine(`<span class="error">open: no URL in file</span>`); }
        } else {
            printLine(`<span class="error">open: not a file or URL</span>`);
        }
        break; }

      case 'test': runTests(); break;
      default: printLine(`<span class="error">Command not found:</span> ${escapeHtml(base)}. Type <span class="file">help</span>.`);
    }
    newInputLine();
  }

  // Open the separate vi page
  async function openVi(arg){
    if(!arg){ printLine(`<span class="error">vi: file name required</span>`); newInputLine(); return; }

    // Resolve path: relative by default; absolute only for ~/ or /
    let startStack = [...state.cwd];
    let pathArg = arg.trim();
    if (pathArg.startsWith('~/') || pathArg.startsWith('/')) {
      startStack = [FS];
      pathArg = pathArg.replace(/^~?\//,'');
    }

    const parts = pathArg.split('/').filter(Boolean);
    const resolved = resolvePathTokensFrom(startStack, parts);
    const node = resolved.ok ? resolved.stack.at(-1) : null;

    if(!node){ printLine(`<span class="error">vi: ${escapeHtml(arg)}: No such file</span>`); newInputLine(); return; }
    if(node.type==='dir'){ printLine(`<span class="error">vi: ${escapeHtml(arg)}: Is a directory</span>`); newInputLine(); return; }

    // Compute an absolute, ~-less path for the viewer page
    const abs = resolved.stack.map(n => n.name).slice(1).join('/'); // e.g., "Home/welcome.txt"
    location.href = `vi.html?p=${encodeURIComponent(abs)}&from=${encodeURIComponent(state.cwd.slice(1).map(n=>n.name).join('/'))}`;
  }

  const shellCommands = ['help','ls','cd','vi','clear','open','pwd','test'];
  function completionCandidates(raw){
    if (!/\s/.test(raw)) return shellCommands.filter(name=>name.startsWith(raw));
    const match = raw.match(/^\s*(cd|vi|open)\s+(\S*)$/);
    if (!match) return [];
    const [,command,path] = match;
    const slash = path.lastIndexOf('/');
    const prefix = path.slice(0,slash+1);
    const fragment = path.slice(slash+1).toLowerCase();
    const absolute = prefix.startsWith('/') || prefix.startsWith('~/');
    const start = absolute || (command==='cd' && !prefix.startsWith('.')) ? [FS] : state.cwd;
    const parent = resolvePathTokensFrom(start,prefix.replace(/^~?\//,'').split('/'));
    if (!parent.ok) return [];
    return (parent.stack.at(-1).children || [])
      .filter(node=>node.name.toLowerCase().startsWith(fragment) && (command!=='cd' || node.type==='dir'))
      .map(node=>command+' '+prefix+node.name+(node.type==='dir' && command!=='cd' ? '/' : ''));
  }

  // Input & keybinds
  document.addEventListener('keydown',(e)=>{
    const input=document.getElementById('input');
    if (document.activeElement?.closest('.quick-links') || (e.key === 'Tab' && e.shiftKey)) return;
    // If we lost focus (active element isn't the input), refocus and don't lose the first char
    if(state.mode==='shell' && input && document.activeElement !== input){
      if(isPrintableKey(e)){
        e.preventDefault();           // stop the event from going nowhere
        focusLatestInput(e.key);      // refocus and insert the char
        return;                       // we're done handling this keystroke
      } else {
        // for arrows/tab/backspace/etc.: just refocus so the next key works
        focusLatestInput();
        // don't return; let normal handling continue
      }
    }

    // normal shell input
    if(!input) return;
    if(e.key==='ArrowUp'){ e.preventDefault(); if(state.history.length){ if(state.histIdx===state.history.length)state.historyDraft=input.textContent; state.histIdx=Math.max(0,state.histIdx-1); input.textContent=state.history[state.histIdx]; placeCaretAtEnd(input);} return; }
    if(e.key==='ArrowDown'){ e.preventDefault(); if(state.history.length){ state.histIdx=Math.min(state.history.length,state.histIdx+1); input.textContent= state.histIdx===state.history.length?state.historyDraft:state.history[state.histIdx]; placeCaretAtEnd(input);} return; }
    if(e.key==='Tab'){
      if (!input.textContent.trim()) return;
      const matches = completionCandidates(input.textContent);
      if (!matches.length) return;
      e.preventDefault();
      if (matches.length===1) {
        input.textContent=matches[0];
        placeCaretAtEnd(input);
      } else {
        const row=document.createElement('div');
        row.className='line';
        row.textContent=matches.join('  ');
        screen.insertBefore(row,input.parentElement);
        screen.scrollTop=screen.scrollHeight;
      }
      return;
    }
    if(e.key==='Enter'){
    e.preventDefault();
    const raw = input.textContent.trim();
    finalizeCurrentInput();
    if(raw){ state.history.push(raw); state.history = state.history.slice(-100); state.histIdx = state.history.length; }
    state.historyDraft='';
    handleShell(raw);
    saveSession();
    }

  });

  // Basic runtime tests to catch regex/behavior regressions
  function runTests(){
    const results = [];
    const pass = (name, ok, detail='')=> results.push({name, ok, detail});

    // 1) URL extraction
    pass('URL regex http', extractFirstUrl('see http://example.com/x')==='http://example.com/x');
    pass('URL regex https with )', extractFirstUrl('link (https://example.com/x)')==='https://example.com/x');

    // 2) whitespace split
    const parts = 'vi   Blog/hello-terminal.md'.trim().split(/\s+/);
    pass('split \\s+ works', parts.length===2 && parts[0]==='vi' && parts[1]==='Blog/hello-terminal.md');

    // 3) absolute URL open test
    pass('absolute URL detect', /^https?:\/\//i.test('HTTPS://EXAMPLE.com/abc'));

    // 4) cwd path cleanup
    const fake = ['/', {name:'Blog'},{name:''}];
    const old = state.cwd; state.cwd=[{name:'/'},{name:'Blog'}];
    pass('cwd render', getCwdPath()==='~/Blog');
    state.cwd = old;

    // 5) markdown renders heading + link
    const html = mdToHtml('# T\nSee [x](https://a.com)');
    pass('md heading', /<h1>/.test(html));
    pass('md link', /<a href="https:\/\/a\.com"/.test(html));

    // 6) binary checker
    pass('binary detect', isBinaryByExt('Resume.pdf') === true);

    // 7) focus checkers
    pass('isPrintableKey true', isPrintableKey({key:'a', ctrlKey:false, metaKey:false, altKey:false}) === true);
    pass('isPrintableKey false', isPrintableKey({key:'ArrowLeft', ctrlKey:false, metaKey:false, altKey:false}) === false);


    pass('relative file path',resolvePathTokensFrom([FS,findChild(FS,'Home')],['welcome.txt']).ok);
    pass('file cannot be directory',!resolvePathTokensFrom([FS],['Resume.pdf','..']).ok);
    pass('dirty quit warns',viCommand('q',true,false)==='warn');
    pass('force quit',viCommand('q!',true,false)==='quit');
    pass('safe HTML',escapeHtml('<img>')==='&lt;img&gt;');
    // Printing
    printLine('<strong>Running tests…</strong>');
    results.forEach((r,i)=> printLine(`${r.ok? '✅':'❌'} Test ${i+1}: ${r.name}${r.detail? ' — '+r.detail:''}`));
    const oks = results.filter(r=>r.ok).length;
    printLine(`<strong>${oks}/${results.length} passed</strong>`);

  }

  // boot
  function boot(){
    if (!restoreSession()) {
      printLine(`Aadi Terminal Web Portfolio v0.2`);
      printLine(`Type 'help' to get started.`);
    }
    let hash=''; try{hash=decodeURIComponent(location.hash.slice(1));}catch{}
    if(hash){ const parts=hash.split('/').filter(Boolean); const resolved=resolvePathTokensFrom([FS],parts); if(resolved.ok && resolved.stack.at(-1).type==='dir'){ state.cwd=resolved.stack; } }
    newInputLine();
  }
  boot();

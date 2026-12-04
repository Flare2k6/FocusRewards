/* One-click launcher. Starts only a local server; no schedules or system settings. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{spawn}=require('node:child_process');
const base='http://127.0.0.1:4173';
function check(){return new Promise(resolve=>{const q=http.get(base+'/pages/parents.html',r=>{let body='';r.on('data',x=>body+=x);r.on('end',()=>resolve(r.statusCode===200&&body.includes('FocusRewards for Parents')));});q.on('error',()=>resolve(false));q.setTimeout(1000,()=>{q.destroy();resolve(false);});});}
(async()=>{
  if(!await check()) {
    const child=spawn(process.execPath,[path.join(__dirname,'serve.cjs')],{cwd:path.join(__dirname,'..'),detached:true,windowsHide:true,stdio:'ignore'});child.unref();
    for(let i=0;i<20&&!await check();i++)await new Promise(r=>setTimeout(r,250));
    if(!await check())throw new Error('Could not start FocusRewards. Port 4173 may be in use.');
  }
  const candidates=[path.join(process.env.ProgramFiles||'C:/Program Files','Google/Chrome/Application/chrome.exe'),path.join(process.env['ProgramFiles(x86)']||'C:/Program Files (x86)','Google/Chrome/Application/chrome.exe'),path.join(process.env.LOCALAPPDATA||'','Google/Chrome/Application/chrome.exe')];
  const chrome=candidates.find(p=>fs.existsSync(p));
  if(!chrome)throw new Error('Chrome was not found. Open '+base+'/pages/parents.html in Chrome.');
  const child=spawn(chrome,[base+'/#parent',base+'/pages/parents.html',base+'/pages/demo.html'],{detached:true,windowsHide:true,stdio:'ignore'});child.unref();
  console.log('FocusRewards is ready in Chrome: '+base);
})().catch(e=>{console.error(e.message);process.exitCode=1;});

import {spawn} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {mkdir, writeFile} from 'node:fs/promises';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'evidence');
await mkdir(out, {recursive: true});
const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const url = pathToFileURL(join(root, 'dist', 'index.html')).href;
const port = 9337;
const child = spawn(chrome, ['--headless=new','--disable-gpu',`--remote-debugging-port=${port}`,'--remote-allow-origins=*','--no-first-run','about:blank'], {windowsHide:true, stdio:'ignore'});

async function targets() {
  for (let i=0;i<40;i++) { try { const r=await fetch(`http://127.0.0.1:${port}/json`); if(r.ok)return r.json(); } catch {} await new Promise(r=>setTimeout(r,100)); }
  throw new Error('Chrome DevTools endpoint did not start');
}
function session(wsUrl) {
  const ws = new WebSocket(wsUrl); let id=0; const waiting=new Map();
  ws.onmessage = ({data}) => { const m=JSON.parse(data); if(m.id&&waiting.has(m.id)){const {resolve,reject}=waiting.get(m.id);waiting.delete(m.id);m.error?reject(new Error(m.error.message)):resolve(m.result);} };
  const open = new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  return {async send(method,params={}){await open;const call=++id;ws.send(JSON.stringify({id:call,method,params}));return new Promise((resolve,reject)=>waiting.set(call,{resolve,reject}));},close(){ws.close();}};
}
async function capture(name,width,height,mobile=false){const list=await targets();const page=list.find(t=>t.type==='page');const c=session(page.webSocketDebuggerUrl);await c.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});await c.send('Page.navigate',{url});await new Promise(r=>setTimeout(r,1200));const shot=await c.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(join(out,name),Buffer.from(shot.data,'base64'));c.close();}
try { await capture('desktop-1440x900.png',1440,900); await capture('mobile-390x844.png',390,844,true); console.log(`Visual captures: ${out}`); } finally { child.kill(); }

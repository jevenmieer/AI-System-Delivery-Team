import {spawn} from 'node:child_process';

const APP_URL = process.env.LINK_MATCH_URL || 'http://127.0.0.1:4173/';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9351;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const child = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--no-first-run',
  '--disable-background-networking',
  `--remote-debugging-port=${PORT}`,
  '--remote-allow-origins=*',
  'about:blank'
], {windowsHide: true, stdio: 'ignore'});

async function targets() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/json`);
      if (response.ok) return response.json();
    } catch {}
    await sleep(100);
  }
  throw new Error('Chrome DevTools endpoint did not start');
}

function session(webSocketUrl) {
  const socket = new WebSocket(webSocketUrl);
  let nextId = 0;
  const pending = new Map();
  const opened = new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  socket.onmessage = ({data}) => {
    const message = JSON.parse(data);
    if (!message.id || !pending.has(message.id)) return;
    const {resolve, reject} = pending.get(message.id);
    pending.delete(message.id);
    message.error ? reject(new Error(message.error.message)) : resolve(message.result);
  };
  return {
    async send(method, params = {}) {
      await opened;
      const id = ++nextId;
      socket.send(JSON.stringify({id, method, params}));
      return new Promise((resolve, reject) => pending.set(id, {resolve, reject}));
    },
    close() { socket.close(); }
  };
}

let client;
async function evaluate(expression) {
  const response = await client.send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.text || 'Runtime evaluation failed');
  return response.result.value;
}

async function waitFor(expression) {
  for (let attempt = 0; attempt < 200; attempt++) {
    try { if (await evaluate(expression)) return; } catch {}
    await sleep(25);
  }
  throw new Error(`Timed out waiting for ${expression}`);
}

async function sample({width, height, mobile, cpuRate}) {
  await client.send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile});
  await client.send('Emulation.setCPUThrottlingRate', {rate: cpuRate});
  await client.send('Page.navigate', {url: `${APP_URL}?performance=${Date.now()}-${Math.random()}`});
  await waitFor('Boolean(window.__LINK_MATCH_TEST_API__ && document.querySelectorAll(".tile").length)');
  await waitFor('[...document.images].every((image) => image.complete)');
  await evaluate(`(() => {
    const api=window.__LINK_MATCH_TEST_API__,board=Array.from({length:10},()=>Array(8).fill(null));
    [{row:1,col:1,kindId:1},{row:1,col:2,kindId:1},{row:2,col:1,kindId:2},{row:2,col:2,kindId:2},{row:3,col:1,kindId:3},{row:3,col:2,kindId:3}]
      .forEach((entry,index)=>board[entry.row-1][entry.col-1]={kindId:entry.kindId,tileId:'perf-'+index});
    return api.command({type:'RestartConfirmed',board}).snapshot;
  })()`);
  await waitFor('[...document.images].every((image) => image.complete)');
  const core = await evaluate(`(() => {const api=window.__LINK_MATCH_TEST_API__,first=performance.now();api.engine.dispatch({type:'SelectCell',cell:{row:1,col:1}},performance.now());const firstMs=performance.now()-first,second=performance.now();api.engine.dispatch({type:'SelectCell',cell:{row:1,col:2}},performance.now());return {firstMs,secondMs:performance.now()-second}})()`);
  await evaluate(`(() => {
    const api=window.__LINK_MATCH_TEST_API__,board=Array.from({length:10},()=>Array(8).fill(null));
    [{row:1,col:1,kindId:1},{row:1,col:2,kindId:1},{row:2,col:1,kindId:2},{row:2,col:2,kindId:2},{row:3,col:1,kindId:3},{row:3,col:2,kindId:3}]
      .forEach((entry,index)=>board[entry.row-1][entry.col-1]={kindId:entry.kindId,tileId:'perf-'+index});
    return api.command({type:'RestartConfirmed',board}).snapshot;
  })()`);
  await sleep(150);
  await evaluate(`(() => {
    const state=window.__DEV_PERF__={timestamps:[],longTasks:[],started:performance.now(),observer:null};
    state.observer=new PerformanceObserver((list)=>state.longTasks.push(...list.getEntries().map((entry)=>entry.duration)));
    try{state.observer.observe({type:'longtask'})}catch{}
    function frame(now){state.timestamps.push(now);if(now-state.started<1300)requestAnimationFrame(frame)}
    requestAnimationFrame(frame); return true;
  })()`);
  const firstClickMs = await evaluate(`(() => {const started=performance.now();document.querySelector('[data-cell="1,1"]').click();return performance.now()-started})()`);
  const secondClickMs = await evaluate(`(() => {const started=performance.now();document.querySelector('[data-cell="1,2"]').click();return performance.now()-started})()`);
  await sleep(1350);
  const observed = await evaluate(`(() => {const state=window.__DEV_PERF__;state.observer?.disconnect();return {timestamps:state.timestamps,longTasks:state.longTasks}})()`);
  const rafIntervals = observed.timestamps.slice(1).map((time, index) => time - observed.timestamps[index]);
  return {firstClickMs,secondClickMs,rafIntervals,longTasks:observed.longTasks,core};
}

const percentile95 = (values) => [...values].sort((a, b) => a - b)[Math.max(0, Math.ceil(values.length * .95) - 1)];

try {
  const page = (await targets()).find((target) => target.type === 'page');
  client = session(page.webSocketDebuggerUrl);
  await client.send('Page.enable');
  await client.send('Runtime.enable');
  let failed = false;
  for (const conditions of [
    {label:'desktop',width:1440,height:900,mobile:false,cpuRate:1},
    {label:'mobile',width:390,height:844,mobile:true,cpuRate:4}
  ]) {
    for (let index = 0; index < 5; index++) await sample(conditions);
    const samples = [];
    for (let index = 0; index < 30; index++) samples.push(await sample(conditions));
    const eventTasks = samples.flatMap(({firstClickMs,secondClickMs}) => [firstClickMs,secondClickMs]);
    const rafIntervals = samples.flatMap((result) => result.rafIntervals);
    const longTasks = samples.flatMap((result) => result.longTasks);
    const summary = {
      label:conditions.label,
      measuredEliminations:samples.length,
      separateClickTasks:true,
      eventTask:{raw:eventTasks,p95:percentile95(eventTasks),max:Math.max(...eventTasks)},
      cadence:{raw:rafIntervals,p95:percentile95(rafIntervals),max:Math.max(...rafIntervals)},
      longTasks:{raw:longTasks,over50:longTasks.filter((duration)=>duration>50).length}
    };
    failed ||= summary.eventTask.max > 50 || summary.longTasks.over50 > 0;
    console.log(JSON.stringify(summary, null, 2));
  }
  if (failed) process.exitCode = 1;
} finally {
  client?.close();
  child.kill();
}

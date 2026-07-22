import {GameEngine, seededRandom, ROWS, COLS} from './core.js';
import {effectPolicy, safeConsumeEffects} from './effects-policy.js';
import {trappedFocusIndex} from './dialog-focus.js';
import {focusAfterBoardRender} from './focus-policy.js';
import {escapeRoute, shouldRenderBoard} from './ui-policy.js';
import {addParticle, advanceParticles, clearParticles, createParticlePool} from './particle-pool.js';
import {createAudioController, timerAudioEvents} from './audio.js';

const iconNames = ['gem','star','moon','sun','cloud-lightning','snowflake','flame','leaf','flower-2','shell','fish','bird','cat','rabbit','crown','rocket','telescope','orbit','atom','sparkles'];
const boardEl = document.querySelector('#board');
const frame = document.querySelector('#board-frame');
const pathCanvas = document.querySelector('#path-canvas');
const particleCanvas = document.querySelector('#particle-canvas');
const ctx = pathCanvas.getContext('2d');
const particleCtx = particleCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fxPolicy = effectPolicy(reducedMotion);
const engine = new GameEngine({rng: seededRandom(Date.now())});
const audio = createAudioController();
let latest = engine.snapshot(), raf = 0, warningSpoken = new Set(), terminalAudioKey = null, hintTimer = 0, rejectTimer = 0, pathTimer = 0, canvasGeometry = null;
const particlePool = createParticlePool(fxPolicy.maxParticles);
let dialogPrimaryAction = null, dialogSecondaryAction = null, dialogEscapeAction = null, dialogReturnFocus = null;
let resultDialogData = null;
const $ = (s) => document.querySelector(s);
const cellKey = (p) => `${p.row},${p.col}`;

function format(ms) { const seconds = Math.ceil(ms / 1000); return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`; }
function say(text) { $('#announcer').textContent = text; }
function renderAudioControls() { const enabled=audio.enabled, percent=Math.round(audio.volume*100), label=enabled?'声音开':'声音关', action=enabled?'关闭声音':'开启声音', icon=enabled?'assets/ui/volume-2.svg':'assets/ui/volume-x.svg'; for(const ids of [['audio-toggle','audio-label','audio-icon'],['dialog-audio-toggle','dialog-audio-label','dialog-audio-icon']]) { $(`#${ids[0]}`).setAttribute('aria-pressed',String(enabled)); $(`#${ids[0]}`).setAttribute('aria-label',action); $(`#${ids[1]}`).textContent=label; $(`#${ids[2]}`).src=icon; } for(const ids of [['volume-slider','volume-output'],['dialog-volume-slider','dialog-volume-output']]) { $(`#${ids[0]}`).value=String(percent); $(`#${ids[1]}`).value=`${percent}%`; $(`#${ids[1]}`).textContent=`${percent}%`; } }
function toggleAudio() { audio.setEnabled(!audio.enabled); renderAudioControls(); say(audio.enabled?'声音已开启':'声音已关闭'); }
function changeVolume(event) { audio.setVolume(Number(event.currentTarget.value)/100); renderAudioControls(); }
function announceVolume() { say(`音效音量 ${Math.round(audio.volume*100)}%`); }
function showToast(text) { const t = $('#toast'), sessionId = latest.sessionId; t.textContent = text; t.classList.add('show'); clearTimeout(t._timer); t._timer = setTimeout(() => { if (latest.sessionId === sessionId) t.classList.remove('show'); }, 1500); }
function sizeCanvases() { const r = frame.getBoundingClientRect(), b = boardEl.getBoundingClientRect(), style = getComputedStyle(document.documentElement), size = parseFloat(style.getPropertyValue('--tile-size')), gap = parseFloat(style.getPropertyValue('--gap')), dpr = devicePixelRatio || 1, width = Math.round(r.width * dpr), height = Math.round(r.height * dpr); canvasGeometry = {frameLeft:r.left,frameTop:r.top,boardLeft:b.left,boardTop:b.top,boardRight:b.right,boardBottom:b.bottom,size,gap}; let resized = false; for (const c of [pathCanvas, particleCanvas]) { if (c.width === width && c.height === height) continue; c.width = width; c.height = height; c.style.width = `${r.width}px`; c.style.height = `${r.height}px`; resized = true; } if (resized) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); particleCtx.setTransform(dpr, 0, 0, dpr, 0, 0); } }
function tileCenter(p) { if (!canvasGeometry) sizeCanvases(); const g = canvasGeometry; const x = p.col === 0 ? g.boardLeft - g.frameLeft + 1 : p.col === COLS + 1 ? g.boardRight - g.frameLeft - 1 : g.boardLeft - g.frameLeft + (p.col - 1) * (g.size + g.gap) + g.size / 2; const y = p.row === 0 ? g.boardTop - g.frameTop + 1 : p.row === ROWS + 1 ? g.boardBottom - g.frameTop - 1 : g.boardTop - g.frameTop + (p.row - 1) * (g.size + g.gap) + g.size / 2; return {x,y}; }
function drawPath(path) { if (!path?.found) return; const points = path.polylinePoints.map(tileCenter); ctx.clearRect(0, 0, frame.clientWidth, frame.clientHeight); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#eaffff'; ctx.shadowColor = '#37e8ff'; ctx.shadowBlur = 8; ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); clearTimeout(pathTimer); pathTimer = setTimeout(() => ctx.clearRect(0, 0, frame.clientWidth, frame.clientHeight), fxPolicy.pathMs); }
function burst(cells) { if (!fxPolicy.particlesPerTile) return; const remainingCapacity = Math.max(0, fxPolicy.maxParticles - particlePool.count); let budget = Math.min(remainingCapacity, cells.length * fxPolicy.particlesPerTile); for (const cell of cells) { const p = tileCenter(cell); for (let i = 0; i < fxPolicy.particlesPerTile && budget > 0; i++, budget--) addParticle(particlePool,p.x,p.y,(Math.random()-.5)*4,(Math.random()-.5)*4-1,i % 2 ? '#37e8ff' : '#ffc857'); } if (!raf && particlePool.count) renderParticles(); }
function renderParticles() { raf = requestAnimationFrame(renderParticles); particleCtx.clearRect(0, 0, frame.clientWidth, frame.clientHeight); advanceParticles(particlePool); for (const color of ['#37e8ff','#ffc857']) { particleCtx.beginPath(); for (let i = 0; i < particlePool.count; i++) { const p=particlePool.items[i]; if(p.color === color) particleCtx.rect(p.x,p.y,3,3); } particleCtx.fillStyle=color; particleCtx.fill(); } if (!particlePool.count) { cancelAnimationFrame(raf); raf = 0; } }
function stopTransientEffects() { clearTimeout(pathTimer); pathTimer = 0; clearTimeout(hintTimer); hintTimer = 0; clearTimeout(rejectTimer); rejectTimer = 0; if (raf) cancelAnimationFrame(raf); raf = 0; clearParticles(particlePool); document.querySelectorAll('.hinted,.rejected').forEach((tile)=>tile.classList.remove('hinted','rejected')); $('#combo-burst').classList.remove('show'); ctx.clearRect(0,0,frame.clientWidth,frame.clientHeight); particleCtx.clearRect(0,0,frame.clientWidth,frame.clientHeight); }
function clearPresentation({newSession = false} = {}) { stopTransientEffects(); const toast=$('#toast'); clearTimeout(toast._timer); toast._timer=0; toast.classList.remove('show'); toast.textContent=''; if(newSession){warningSpoken.clear();terminalAudioKey=null;} }
function renderBoard(snapshot) {
  boardEl.innerHTML = '';
  for (let r = 1; r <= ROWS; r++) for (let c = 1; c <= COLS; c++) {
    const tile = snapshot.board[r - 1][c - 1];
    if (!tile) { const empty = document.createElement('span'); empty.className = 'empty'; empty.setAttribute('aria-hidden', 'true'); boardEl.append(empty); continue; }
    const button = document.createElement('button'); button.className = 'tile'; button.type = 'button'; button.dataset.cell = `${r},${c}`; button.dataset.kind = tile.kindId; button.style.setProperty('--hue', (tile.kindId * 37) % 360); button.setAttribute('role', 'gridcell'); button.setAttribute('aria-label', `${iconNames[tile.kindId - 1]}，第 ${r} 行第 ${c} 列${snapshot.selected && snapshot.selected.row === r && snapshot.selected.col === c ? '，已选中' : ''}`); button.innerHTML = `<img src="assets/tiles/${iconNames[tile.kindId - 1]}.svg" alt="">`; if (snapshot.selected?.row === r && snapshot.selected?.col === c) button.classList.add('selected'); button.addEventListener('click', () => command({type:'SelectCell', cell:{row:r,col:c}})); button.addEventListener('keydown', arrowNav); boardEl.append(button);
  }
}
function updateBoard(snapshot) {
  for (let r = 1; r <= ROWS; r++) for (let c = 1; c <= COLS; c++) {
    const index = (r - 1) * COLS + c - 1, tile = snapshot.board[r - 1][c - 1], element = boardEl.children[index];
    if (!tile) {
      if (!element.classList.contains('empty')) { const empty = document.createElement('span'); empty.className = 'empty'; empty.setAttribute('aria-hidden', 'true'); element.replaceWith(empty); }
      continue;
    }
    const selected = snapshot.selected?.row === r && snapshot.selected?.col === c;
    element.classList.toggle('selected', selected);
    element.setAttribute('aria-label', `${iconNames[tile.kindId - 1]}，第 ${r} 行第 ${c} 列${selected ? '，已选中' : ''}`);
  }
}
function renderStatus(snapshot) {
  latest = snapshot; $('#timer strong').textContent = format(snapshot.remainingMs); $('#remaining').textContent = snapshot.remainingTiles; $('#combo').textContent = `x${snapshot.comboCount || 1}`; $('#hint-count').textContent = snapshot.hints; $('#shuffle-count').textContent = snapshot.shuffles;
  $('#hint').disabled = !['ready','active'].includes(snapshot.phase) || !snapshot.hints; $('#shuffle').disabled = !['ready','active'].includes(snapshot.phase) || !snapshot.shuffles;
  const terminal = snapshot.phase === 'won' || snapshot.phase === 'lost'; boardEl.querySelectorAll('.tile').forEach((tile)=>tile.disabled=terminal); $('#pause').disabled=terminal;
  $('#pause-label').textContent = snapshot.phase === 'paused' ? '继续' : '暂停'; $('#pause-icon').src = snapshot.phase === 'paused' ? 'assets/ui/play.svg' : 'assets/ui/pause.svg';
  const timer = $('#timer'); timer.classList.toggle('warning', snapshot.remainingMs <= 30000 && snapshot.remainingMs > 10000); timer.classList.toggle('critical', snapshot.remainingMs <= 10000); $('#timer-alert').hidden = snapshot.remainingMs > 10000 || terminal; for (const warning of timerAudioEvents(snapshot, warningSpoken)) { audio.play(warning); say(warning === 'Warning10' ? '剩余十秒，告急' : '剩余三十秒'); }
}
function render(snapshot = latest) { renderBoard(snapshot); renderStatus(snapshot); }
function arrowNav(event) { const arrows = {ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}; const dir = arrows[event.key]; if (!dir) { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); togglePause(); } return; } event.preventDefault(); const [r,c] = event.currentTarget.dataset.cell.split(',').map(Number); for (let i=1;i<=10;i++) { const target = boardEl.querySelector(`[data-cell="${r+dir[0]*i},${c+dir[1]*i}"]`); if (target) return target.focus(); } }
function consumeEffect(event) {
  if (['TileSelected','PairRemoved','PairRejected','HintIssued','BoardReshuffled','GamePaused','GameResumed','GameWon','GameLost'].includes(event.type)) { const key=['GameWon','GameLost'].includes(event.type)?`${latest.sessionId}:${event.type}`:null; if(!key||key!==terminalAudioKey){if(key)terminalAudioKey=key;audio.play(event.type,event);} }
  if (event.type === 'PairRemoved') { drawPath(event.path); burst([event.from,event.to]); const combo = $('#combo-burst'); if (event.combo > 1) { combo.textContent = `连击 x${event.combo}`; combo.classList.remove('show'); void combo.offsetWidth; combo.classList.add('show'); } say(`配对成功，连击 ${event.combo}`); }
  if (event.type === 'PairRejected') { clearTimeout(rejectTimer); [event.from,event.to].forEach((p) => boardEl.querySelector(`[data-cell="${cellKey(p)}"]`)?.classList.add('rejected')); rejectTimer=setTimeout(()=>document.querySelectorAll('.rejected').forEach(e=>e.classList.remove('rejected')),fxPolicy.rejectMs); showToast('路径超过两次转弯'); say('不能连接这两个星印'); }
  if (event.type === 'HintIssued') { clearTimeout(hintTimer); [event.from,event.to].forEach((p)=>boardEl.querySelector(`[data-cell="${cellKey(p)}"]`)?.classList.add('hinted')); hintTimer=setTimeout(()=>document.querySelectorAll('.hinted').forEach(e=>e.classList.remove('hinted')),fxPolicy.hintMs); showToast('已标记一组可连接星印'); }
  if (event.type === 'BoardReshuffled') showToast(event.cost ? '星图已重新排列' : '无解，已免费重排');
  if (event.type === 'GamePaused') stopTransientEffects();
  if (event.type === 'GameWon') showResult('won');
  if (event.type === 'GameLost') showResult('lost');
}
function effects(events) { safeConsumeEffects(events, latest, consumeEffect, () => showToast('视觉效果已降级，游戏状态不受影响')); }
function command(input) { if(input.type==='RestartConfirmed'){clearPresentation({newSession:true});resultDialogData=null;$('#return-result').hidden=true;} const preferred = input.cell || (() => { const value=document.activeElement?.dataset?.cell; if(!value)return null; const [row,col]=value.split(',').map(Number); return {row,col}; })(); const result = engine.dispatch(input, performance.now()); const rebuild=shouldRenderBoard(input.type,result.events); if (rebuild) render(result.snapshot); else { if(input.type==='SelectCell')updateBoard(result.snapshot); renderStatus(result.snapshot); } const removed=result.events.some((event)=>event.type==='PairRemoved'); if (preferred && (rebuild || removed)) { const target=focusAfterBoardRender(result.snapshot.board,preferred,removed); if(target) boardEl.querySelector(`[data-cell="${cellKey(target)}"]`)?.focus(); } effects(result.events); const terminalEvent=result.events.some((event)=>event.type==='GameWon'||event.type==='GameLost'); if (!result.accepted && result.code !== 'PAIR_REJECTED' && !terminalEvent) showToast({HINTS_EXHAUSTED:'提示已用完',SHUFFLES_EXHAUSTED:'洗牌已用完',INVALID_PHASE:'当前状态不可操作',TIME_EXPIRED:'时间已到'}[result.code] || '操作未执行'); return result; }
function openDialog(title, copy, primary, secondary = null, primaryAction = null, secondaryAction = null, escapeAction = null) { if ($('#scrim').hidden) dialogReturnFocus = document.activeElement; dialogPrimaryAction = primaryAction; dialogSecondaryAction = secondaryAction; dialogEscapeAction = escapeAction; $('.game-shell').inert = true; $('.game-shell').setAttribute('aria-hidden','true'); $('#dialog-title').textContent = title; $('#dialog-copy').textContent = copy; $('#dialog-primary').textContent = primary; $('#dialog-secondary').textContent = secondary || ''; $('#dialog-secondary').hidden = !secondary; $('#scrim').hidden = false; $('#dialog-primary').focus(); }
function closeDialog({restoreFocus = true} = {}) { $('#scrim').hidden = true; $('.game-shell').inert = false; $('.game-shell').removeAttribute('aria-hidden'); dialogPrimaryAction = null; dialogSecondaryAction = null; dialogEscapeAction = null; const target = dialogReturnFocus; dialogReturnFocus = null; if (restoreFocus && target?.isConnected) target.focus(); }
function resumeFromPause() { closeDialog(); command({type:'Resume'}); }
function showPauseDialog() { openDialog('星图已暂停','计时、连击窗口与棋盘操作均已冻结。','继续游戏','重新开始',resumeFromPause,()=>showRestartDialog(true),resumeFromPause); }
function showRestartDialog(fromPause = false) { const cancel = fromPause ? showPauseDialog : () => closeDialog(); openDialog('重新校准星图？','当前这一局会结束，并立即生成新的可玩星图。','确认重开',fromPause ? '返回暂停' : '继续本局',()=>{closeDialog();command({type:'RestartConfirmed'});},cancel,cancel); }
function showResult(phase) { clearPresentation(); resultDialogData={phase,snapshot:latest}; openResultDialog(); }
function openResultDialog() { if(!resultDialogData)return; $('#return-result').hidden=true; const s=resultDialogData.snapshot, won=resultDialogData.phase==='won'; const title=won?'星图完成':'时间耗尽'; const copy=won?`用时 ${format(s.activeElapsedMs)} · 最高连击 x${s.maxCombo} · 剩余时间 ${format(s.remainingMs)}`:`已消除 ${s.pairsCleared} 对 · 最高连击 x${s.maxCombo}`; openDialog(title,copy,'再玩一局','查看棋盘',()=>{closeDialog();command({type:'RestartConfirmed'});},()=>{closeDialog({restoreFocus:false});$('#return-result').hidden=false;$('#return-result').focus();}); }
function togglePause() { if (latest.phase === 'paused') resumeFromPause(); else { command({type:'Pause'}); if (latest.phase === 'paused') showPauseDialog(); } }
$('#hint').onclick = () => command({type:'RequestHint'}); $('#shuffle').onclick = () => command({type:'RequestShuffle'}); $('#pause').onclick = togglePause; $('#restart').onclick = () => showRestartDialog(false); $('#audio-toggle').onclick=toggleAudio; $('#dialog-audio-toggle').onclick=toggleAudio; for(const slider of [$('#volume-slider'),$('#dialog-volume-slider')]){slider.oninput=changeVolume;slider.onchange=announceVolume;} $('#return-result').onclick=openResultDialog; $('#dialog-primary').onclick = () => dialogPrimaryAction?.(); $('#dialog-secondary').onclick = () => dialogSecondaryAction?.();
window.addEventListener('resize', () => { sizeCanvases(); }); document.addEventListener('keydown', (event) => { const route=escapeRoute({modalOpen:!$('#scrim').hidden,phase:latest.phase}); if (event.key === 'Escape') { if(route==='none')return; event.preventDefault(); if(route==='dialog')dialogEscapeAction?.(); else togglePause(); return; } if(route!=='dialog')return; const focusable = [$('#dialog-primary'), $('#dialog-secondary'), $('#dialog-audio-toggle'), $('#dialog-volume-slider')].filter((control) => !control.hidden && !control.disabled); const targetIndex = trappedFocusIndex(event.key, event.shiftKey, focusable.indexOf(document.activeElement), focusable.length); if (targetIndex !== null) { event.preventDefault(); focusable[targetIndex].focus(); } });
setInterval(() => { if (latest.phase === 'active') command({type:'Tick'}); }, 250);
const backgroundProbe = new Image(); backgroundProbe.onerror = () => { document.body.style.backgroundImage = 'none'; showToast('星云背景不可用，已切换为深空模式'); }; backgroundProbe.src = 'assets/ngc-602-public-domain.jpg';
render(latest); renderAudioControls(); sizeCanvases();
window.__LINK_MATCH_TEST_API__ = {engine, command, snapshot: () => engine.snapshot(), path: (board, from, to) => engine.pathService.findPath(0, board, from, to), render, effects, audio};

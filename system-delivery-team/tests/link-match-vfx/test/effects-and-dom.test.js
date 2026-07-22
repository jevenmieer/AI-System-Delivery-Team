import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {effectPolicy, safeConsumeEffects, EFFECT_LIMITS} from '../src/effects-policy.js';
import {trappedFocusIndex} from '../src/dialog-focus.js';
import {boardFocusTarget, focusAfterBoardRender} from '../src/focus-policy.js';
import {escapeRoute, shouldRenderBoard} from '../src/ui-policy.js';
import {addParticle, advanceParticles, clearParticles, createParticlePool} from '../src/particle-pool.js';

test('特效异常被隔离，后续事件继续消费且快照不变', () => {
  const snapshot={phase:'active',revision:4,board:[[1]]}; const before=JSON.stringify(snapshot); const consumed=[]; const errors=[];
  safeConsumeEffects([{type:'PairRemoved'},{type:'BoardReshuffled'}],snapshot,(event)=>{consumed.push(event.type);if(event.type==='PairRemoved')throw new Error('canvas unavailable');},(error,event)=>errors.push([error.message,event.type]));
  assert.deepEqual(consumed,['PairRemoved','BoardReshuffled']); assert.deepEqual(errors,[['canvas unavailable','PairRemoved']]); assert.equal(JSON.stringify(snapshot),before);
});

test('减少动态关闭粒子且普通粒子预算不超过九十六', () => {
  assert.equal(effectPolicy(true).particlesPerTile,0); assert.equal(effectPolicy(true).pathMs,80); assert.equal(effectPolicy(false).particlesPerTile,12); assert.equal(effectPolicy(false).maxParticles,EFFECT_LIMITS.maxParticles); assert.equal(EFFECT_LIMITS.maxParticles,96); assert.equal(effectPolicy(false).hintMs,1200); assert.equal(effectPolicy(false).rejectMs,180);
});

test('固定粒子池限制九十六并原地复用对象', () => {
  const pool=createParticlePool(96), objects=[...pool.items];
  for(let index=0;index<96;index++) assert.equal(addParticle(pool,index,index,1,-1,index%2?'cyan':'gold'),true);
  assert.equal(addParticle(pool,0,0,0,0,'cyan'),false); assert.equal(pool.count,96);
  for(let frame=0;frame<16;frame++) advanceParticles(pool);
  assert.equal(pool.count,96); advanceParticles(pool); assert.equal(pool.count,0);
  clearParticles(pool); assert.equal(addParticle(pool,1,2,3,4,'cyan'),true); assert.ok(objects.includes(pool.items[0])); assert.equal(pool.items.length,96);
});

test('普通选择增量更新，只有洗牌、重开和自动重排才重建棋盘', () => {
  for(const command of ['Tick','RequestHint','Pause','Resume','SelectCell'])assert.equal(shouldRenderBoard(command),false);
  for(const command of ['RequestShuffle','RestartConfirmed'])assert.equal(shouldRenderBoard(command),true);
  assert.equal(shouldRenderBoard('SelectCell',[{type:'PairRemoved'}]),false);
  assert.equal(shouldRenderBoard('SelectCell',[{type:'PairRemoved'},{type:'BoardReshuffled'}]),true);
});

test('Escape 在全局、模态和终局按状态路由', () => {
  assert.equal(escapeRoute({modalOpen:false,phase:'ready'}),'pause'); assert.equal(escapeRoute({modalOpen:false,phase:'active'}),'pause'); assert.equal(escapeRoute({modalOpen:false,phase:'paused'}),'resume'); assert.equal(escapeRoute({modalOpen:true,phase:'paused'}),'dialog'); assert.equal(escapeRoute({modalOpen:false,phase:'won'}),'none'); assert.equal(escapeRoute({modalOpen:false,phase:'lost'}),'none');
});

test('模态焦点圈闭支持正向、反向和单按钮', () => {
  assert.equal(trappedFocusIndex('Tab',false,1,2),0); assert.equal(trappedFocusIndex('Tab',true,0,2),1); assert.equal(trappedFocusIndex('Tab',false,0,1),0); assert.equal(trappedFocusIndex('Escape',false,0,2),null);
});

test('消除后焦点优先同排最近图块，再按行序回退', () => {
  const board=[[null,null,{kindId:1},null,{kindId:2}],[null,null,null,null,null],[{kindId:3},null,null,null,null]];
  assert.deepEqual(boardFocusTarget(board,{row:1,col:4}),{row:1,col:3});
  assert.deepEqual(boardFocusTarget(board,{row:2,col:2}),{row:3,col:1});
  assert.equal(boardFocusTarget([[null]],{row:1,col:1}),null);
});

test('棋盘重建后首次选择保留原格，移除或目标缺失使用合法回退', () => {
  const board=[[{kindId:1},null,{kindId:2}],[null,null,null],[{kindId:3},null,null]];
  assert.deepEqual(focusAfterBoardRender(board,{row:1,col:1},false),{row:1,col:1});
  assert.deepEqual(focusAfterBoardRender(board,{row:1,col:2},false),{row:1,col:1});
  assert.deepEqual(focusAfterBoardRender([[null,null,{kindId:2}],[null,null,null],[{kindId:3},null,null]],{row:1,col:1},true),{row:1,col:3});
  assert.equal(focusAfterBoardRender([[null]],{row:1,col:1},true),null);
});

test('静态 DOM 合同使用本地 Lucide、ARIA 模态和稳定测试接口', async () => {
  const [html,app,styles]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../src/app.js',import.meta.url),'utf8'),readFile(new URL('../src/styles.css',import.meta.url),'utf8')]);
  for(const icon of ['lightbulb','shuffle','pause','rotate-ccw','sparkles','volume-2']) assert.match(html,new RegExp(`assets/ui/${icon}\\.svg`));
  assert.match(app,/assets\/ui\/play\.svg/); assert.match(html,/role="dialog" aria-modal="true"/); assert.match(html,/role="grid"/); assert.match(html,/rel="icon"[^>]+assets\/ui\/sparkles\.svg/); assert.match(html,/id="timer-alert" hidden>告急/); assert.match(html,/id="return-result"[^>]*>[\s\S]*返回结算/); assert.match(styles,/\.tool\[hidden\]\{display:none\}/); assert.match(app,/星图完成/); assert.match(app,/时间耗尽/); assert.match(app,/查看棋盘/); assert.match(app,/pairsCleared/); assert.match(app,/maxCombo/); assert.match(app,/clearPresentation/); assert.match(app,/trappedFocusIndex/); assert.match(app,/focusAfterBoardRender/); assert.match(app,/shouldRenderBoard/); assert.match(app,/updateBoard/); assert.match(app,/c\.width === width && c\.height === height/); assert.match(app,/canvasGeometry = \{/); assert.match(app,/window\.addEventListener\('resize', \(\) => \{ sizeCanvases\(\)/); assert.match(app,/renderStatus/); assert.match(app,/\.inert = true/); assert.match(app,/dialogReturnFocus/); assert.match(app,/showRestartDialog\(true\)/); assert.match(app,/querySelectorAll\('\.hinted,\.rejected'\)/); assert.match(app,/stopTransientEffects/); assert.match(app,/__LINK_MATCH_TEST_API__/); assert.doesNotMatch(html,/https?:\/\//);
  assert.match(app,/createParticlePool\(fxPolicy\.maxParticles\)/); assert.doesNotMatch(app,/particles\s*=\s*particles\.filter/); assert.doesNotMatch(app,/particles\s*=\s*\[\]/);
  assert.match(html,/id="audio-toggle"[^>]+aria-pressed="true"[^>]+aria-label="关闭声音"/); assert.match(html,/id="audio-label">声音开/); assert.match(app,/createAudioController/); assert.match(app,/timerAudioEvents/); assert.match(app,/assets\/ui\/volume-x\.svg/); assert.match(app,/aria-pressed/); assert.match(styles,/#audio-toggle\{grid-column:span 2\}/);
  assert.match(html,/id="dialog-audio-toggle"[^>]+aria-pressed="true"[^>]+aria-label="关闭声音"/); assert.match(app,/dialog-audio-toggle/); assert.match(styles,/\.dialog \.dialog-audio\{/);
  assert.match(html,/id="volume-slider"[^>]+type="range"[^>]+min="0"[^>]+max="100"[^>]+step="5"[^>]+value="100"/); assert.match(html,/id="dialog-volume-slider"[^>]+type="range"/); assert.match(html,/id="volume-output"[^>]*>100%/); assert.match(app,/setVolume/); assert.match(app,/dialog-volume-slider/); assert.match(styles,/\.volume-control\{/); assert.match(styles,/\.dialog-volume\{/);
  assert.match(app,/terminalAudioKey/); assert.match(app,/latest\.sessionId/);
});

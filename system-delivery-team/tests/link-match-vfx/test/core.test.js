import test from 'node:test';
import assert from 'node:assert/strict';
import {GameEngine, PathService, boardFromEntries, createBoard, seededRandom, rearrange, ROWS, COLS} from '../src/core.js';

const ps = new PathService();
const path = (entries, a, b) => ps.findPath(1, boardFromEntries(entries), a, b);
const countKinds = (board) => board.flat().filter(Boolean).map(t => t.kindId).sort((a,b)=>a-b);

test('路径服务覆盖直连、一转、两转、外围和阻断', () => {
  const direct = path([{row:2,col:2,kindId:1},{row:2,col:5,kindId:1}],{row:2,col:2},{row:2,col:5});
  assert.equal(direct.turns, 0); assert.deepEqual(direct.fullCells,[{row:2,col:2},{row:2,col:3},{row:2,col:4},{row:2,col:5}]); assert.deepEqual(direct.polylinePoints,[{row:2,col:2},{row:2,col:5}]); assert.equal(direct.boardRevision,1);
  assert.equal(path([{row:2,col:2,kindId:1},{row:5,col:5,kindId:1}],{row:2,col:2},{row:5,col:5}).turns, 1);
  const two = path([{row:2,col:2,kindId:1},{row:5,col:5,kindId:1},{row:2,col:5,kindId:9},{row:5,col:2,kindId:9}],{row:2,col:2},{row:5,col:5});
  assert.equal(two.found, true); assert.equal(two.turns, 2);
  const outside = path([{row:1,col:2,kindId:1},{row:1,col:5,kindId:1},{row:1,col:3,kindId:9},{row:1,col:4,kindId:9},{row:2,col:2,kindId:9},{row:2,col:5,kindId:9}],{row:1,col:2},{row:1,col:5});
  assert.equal(outside.found, true); assert.ok(outside.fullCells.some(p => p.row === 0 || p.col === 0));
  const blocked = path([{row:2,col:2,kindId:1},{row:3,col:3,kindId:1},{row:2,col:3,kindId:9},{row:3,col:2,kindId:9},{row:1,col:2,kindId:9},{row:2,col:1,kindId:9},{row:4,col:3,kindId:9},{row:3,col:4,kindId:9}],{row:2,col:2},{row:3,col:3});
  assert.equal(blocked.found, false);
});

test('首个合法移动优先返回相邻同图案且不构建路径图', () => {
  const service = new PathService(); let graphQueries = 0;
  service.findPath = () => { graphQueries++; return {found:false}; };
  const move = service.findFirstLegalMove(7,boardFromEntries([{row:4,col:4,kindId:3},{row:4,col:5,kindId:3}]));
  assert.equal(graphQueries,0); assert.deepEqual(move,{found:true,from:{row:4,col:4},to:{row:4,col:5},path:{found:true,fullCells:[{row:4,col:4},{row:4,col:5}],polylinePoints:[{row:4,col:4},{row:4,col:5}],turns:0,boardRevision:7}});
});

test('新局严格为二十种各四个且可继续', () => {
  for (let seed=1; seed<=1000; seed++) { const board = createBoard(seededRandom(seed)); const kinds = countKinds(board); assert.equal(kinds.length, 80); for (let k=1;k<=20;k++) assert.equal(kinds.filter(x=>x===k).length,4); assert.equal(ps.findFirstLegalMove(0, board).found, true); }
});

test('提示和洗牌在成功时才原子扣次数并保持多重集', () => {
  const game = new GameEngine({rng: seededRandom(7)}); const before = game.snapshot(); const hint = game.dispatch({type:'RequestHint'},0); assert.equal(hint.accepted,true); assert.equal(hint.snapshot.hints,2);
  const beforeShuffleKinds = countKinds(hint.snapshot.board); const shuffled = game.dispatch({type:'RequestShuffle'},1); assert.equal(shuffled.accepted,true); assert.equal(shuffled.snapshot.shuffles,1); assert.deepEqual(countKinds(shuffled.snapshot.board), beforeShuffleKinds);
  game.state.shuffles=0; const frozen=JSON.stringify(game.snapshot().board); const failed=game.dispatch({type:'RequestShuffle'},2); assert.equal(failed.code,'SHUFFLES_EXHAUSTED'); assert.equal(JSON.stringify(game.snapshot().board),frozen); assert.equal(before.hints,3);
});

test('首次选择开始计时，暂停冻结计时且连击严格截止', () => {
  const board=boardFromEntries([{row:1,col:1,kindId:1},{row:1,col:2,kindId:1},{row:2,col:1,kindId:2},{row:2,col:2,kindId:2}]); const game=new GameEngine({board,rng:seededRandom(2)});
  game.dispatch({type:'SelectCell',cell:{row:1,col:1}},100); assert.equal(game.snapshot().phase,'active'); game.dispatch({type:'SelectCell',cell:{row:1,col:2}},101); assert.equal(game.snapshot().comboCount,1);
  game.dispatch({type:'Pause'},1000); const paused=game.snapshot().activeElapsedMs; game.dispatch({type:'Tick'},100000); assert.equal(game.snapshot().activeElapsedMs,paused); game.dispatch({type:'Resume'},100000);
  game.dispatch({type:'SelectCell',cell:{row:2,col:1}},2299); game.dispatch({type:'SelectCell',cell:{row:2,col:2}},2300); assert.equal(game.snapshot().comboCount,2);
  const game2=new GameEngine({board:boardFromEntries([{row:1,col:1,kindId:1},{row:1,col:2,kindId:1},{row:2,col:1,kindId:2},{row:2,col:2,kindId:2}])}); game2.dispatch({type:'SelectCell',cell:{row:1,col:1}},0); game2.dispatch({type:'SelectCell',cell:{row:1,col:2}},1); game2.dispatch({type:'SelectCell',cell:{row:2,col:1}},2200); game2.dispatch({type:'SelectCell',cell:{row:2,col:2}},2201); assert.equal(game2.snapshot().comboCount,1);
});

test('revision 每次状态提交最多增加一次，空 Tick 和重开等待不计时', () => {
  const board=boardFromEntries([{row:1,col:1,kindId:1},{row:1,col:2,kindId:1},{row:2,col:1,kindId:2},{row:2,col:2,kindId:2}]);
  const game=new GameEngine({board});
  const initial=game.snapshot(); const idle=game.dispatch({type:'Tick'},5000); assert.equal(idle.accepted,false); assert.equal(idle.snapshot.revision,initial.revision); assert.equal(idle.snapshot.activeElapsedMs,0);
  const first=game.dispatch({type:'SelectCell',cell:{row:1,col:1}},10000); assert.equal(first.snapshot.revision,initial.revision+1); assert.equal(first.snapshot.activeElapsedMs,0);
  const pair=game.dispatch({type:'SelectCell',cell:{row:1,col:2}},10001); assert.equal(pair.snapshot.revision,first.snapshot.revision+1);
  const hint=game.dispatch({type:'RequestHint'},10002); assert.equal(hint.snapshot.revision,pair.snapshot.revision+1);
  const restarted=game.dispatch({type:'RestartConfirmed',board},20000); assert.equal(restarted.snapshot.revision,0); assert.equal(restarted.snapshot.activeElapsedMs,0); assert.equal(restarted.snapshot.lastNowMs,null);
  const afterWait=game.dispatch({type:'SelectCell',cell:{row:1,col:1}},90000); assert.equal(afterWait.snapshot.activeElapsedMs,0);
});

test('内部路径或重排异常返回稳定错误并完整回滚命令前状态', () => {
  const board=boardFromEntries([{row:1,col:1,kindId:1},{row:1,col:2,kindId:1},{row:2,col:1,kindId:2},{row:2,col:2,kindId:2}]);
  const game=new GameEngine({board,rng:seededRandom(9)}); game.dispatch({type:'SelectCell',cell:{row:1,col:1}},0); const beforePath=game.snapshot(); game.pathService.findPath=()=>{throw new Error('injected path failure');};
  const pathFailure=game.dispatch({type:'SelectCell',cell:{row:1,col:2}},10); assert.equal(pathFailure.code,'INTERNAL_INVARIANT_VIOLATION'); assert.equal(pathFailure.accepted,false); assert.deepEqual(pathFailure.snapshot,beforePath);
  const shuffleGame=new GameEngine({board:createBoard(seededRandom(4)),rng:()=>{throw new Error('injected shuffle failure');}}); const beforeShuffle=shuffleGame.snapshot(); const shuffleFailure=shuffleGame.dispatch({type:'RequestShuffle'},50); assert.equal(shuffleFailure.code,'INTERNAL_INVARIANT_VIOLATION'); assert.deepEqual(shuffleFailure.snapshot,beforeShuffle);
});

test('权威统计字段覆盖时长、配对、最高连击、洗牌和重开语义', () => {
  const board=boardFromEntries([{row:1,col:1,kindId:1},{row:1,col:2,kindId:1},{row:2,col:1,kindId:2},{row:2,col:2,kindId:2},{row:3,col:1,kindId:3},{row:3,col:2,kindId:3},{row:4,col:1,kindId:4},{row:4,col:2,kindId:4}]); const game=new GameEngine({board,durationMs:5000,rng:seededRandom(2)}); let s=game.snapshot(); assert.equal(s.durationMs,5000); assert.equal(s.pairsCleared,0); assert.equal(s.maxCombo,0); assert.equal(s.lastMutationReason,'new_game');
  game.dispatch({type:'SelectCell',cell:{row:1,col:1}},0); s=game.dispatch({type:'SelectCell',cell:{row:1,col:2}},1).snapshot; assert.equal(s.pairsCleared,1); assert.equal(s.maxCombo,1); assert.equal(s.lastMutationReason,'pair_removed');
  s=game.dispatch({type:'RequestShuffle'},2).snapshot; assert.equal(s.lastMutationReason,'manual_shuffle'); assert.equal(s.pairsCleared,1);
  s=game.dispatch({type:'RestartConfirmed',board},3).snapshot; assert.equal(s.lastMutationReason,'restart'); assert.equal(s.pairsCleared,0); assert.equal(s.maxCombo,0); assert.equal(s.durationMs,5000);
});

test('终局互斥，截止前最后一对可胜利，截止后不可提交', () => {
  const board=boardFromEntries([{row:1,col:1,kindId:1},{row:1,col:2,kindId:1}]); const game=new GameEngine({board,durationMs:100}); game.dispatch({type:'SelectCell',cell:{row:1,col:1}},0); game.dispatch({type:'SelectCell',cell:{row:1,col:2}},99); assert.equal(game.snapshot().phase,'won');
  const late=new GameEngine({board,durationMs:100}); late.dispatch({type:'SelectCell',cell:{row:1,col:1}},0); const r=late.dispatch({type:'SelectCell',cell:{row:1,col:2}},100); assert.equal(r.code,'TIME_EXPIRED'); assert.equal(late.snapshot().phase,'lost');
});

test('无解布局可免费重排，保持图块多重集并恢复合法移动', () => {
  const entries=[]; for(let r=1;r<=ROWS;r++)for(let c=1;c<=COLS;c++)entries.push({row:r,col:c,kindId:100+r*COLS+c}); entries[1*COLS+1].kindId=1; entries[8*COLS+6].kindId=1;
  const board=boardFromEntries(entries); assert.equal(ps.findFirstLegalMove(0,board).found,false); const restored=rearrange(board,seededRandom(44),ps,0); assert.equal(restored.ok,true); assert.deepEqual(countKinds(restored.board),countKinds(board)); assert.equal(ps.findFirstLegalMove(1,restored.board).found,true);
});

test('消除后自动重排保留权威统计并记录变更原因', () => {
  const entries=[]; for(let r=1;r<=ROWS;r++)for(let c=1;c<=COLS;c++)entries.push({row:r,col:c,kindId:100+r*COLS+c});
  entries[0].kindId=1; entries[1].kindId=1; entries[1*COLS+1].kindId=2; entries[8*COLS+6].kindId=2;
  const board=boardFromEntries(entries); const afterPair=boardFromEntries(entries.filter(({row,col})=>!(row===1&&(col===1||col===2)))); assert.equal(ps.findFirstLegalMove(0,afterPair).found,false);
  const game=new GameEngine({board,rng:seededRandom(44)}); game.dispatch({type:'SelectCell',cell:{row:1,col:1}},0); const result=game.dispatch({type:'SelectCell',cell:{row:1,col:2}},1);
  assert.equal(result.accepted,true); assert.equal(result.snapshot.pairsCleared,1); assert.equal(result.snapshot.maxCombo,1); assert.equal(result.snapshot.lastMutationReason,'auto_reshuffle'); assert.ok(result.events.some(event=>event.type==='BoardReshuffled'&&event.cost===0)); assert.equal(ps.findFirstLegalMove(result.snapshot.revision,result.snapshot.board).found,true);
});

test('性质：路径返回的每一步都只经过空格或外围，转弯不超过二', () => {
  for(let seed=1;seed<=40;seed++){const board=createBoard(seededRandom(seed));const move=ps.findFirstLegalMove(seed,board);assert.equal(move.found,true);const full=move.path.fullCells;for(let i=1;i<full.length;i++){assert.equal(Math.abs(full[i].row-full[i-1].row)+Math.abs(full[i].col-full[i-1].col),1);const mid=full[i];if(i<full.length-1&&mid.row>=1&&mid.row<=ROWS&&mid.col>=1&&mid.col<=COLS)assert.equal(board[mid.row-1][mid.col-1],null);}assert.ok(move.path.turns<=2);}
});

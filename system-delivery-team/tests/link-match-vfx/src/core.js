import {DirectedGraph} from 'graphology';
import {dijkstra} from 'graphology-shortest-path';

export const ROWS = 10;
export const COLS = 8;
export const DURATION_MS = 180000;
export const COMBO_MS = 2200;
const DIRS = [
  ['N', -1, 0], ['E', 0, 1], ['S', 1, 0], ['W', 0, -1]
];
const key = (p) => `${p.row},${p.col}`;
const cellId = (r, c) => `r${String(r).padStart(2, '0')}c${String(c).padStart(2, '0')}`;
const inside = (r, c) => r >= 0 && r <= ROWS + 1 && c >= 0 && c <= COLS + 1;
const playable = (r, c) => r >= 1 && r <= ROWS && c >= 1 && c <= COLS;
const stateId = (r, c, d, t) => `${r},${c}|${d}|${t}`;
const cloneBoard = (board) => board.map((row) => row.map((tile) => tile ? {...tile} : null));
const clone = (value) => structuredClone(value);

export function seededRandom(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function boardFromEntries(entries = []) {
  const board = Array.from({length: ROWS}, () => Array(COLS).fill(null));
  entries.forEach(({row, col, kindId, tileId = `${kindId}-${row}-${col}`}) => {
    board[row - 1][col - 1] = {kindId, tileId};
  });
  return board;
}

export class PathService {
  findPath(boardRevision, board, from, to) {
    if (!from || !to || key(from) === key(to)) return {found: false, fullCells: [], polylinePoints: [], turns: 0, boardRevision};
    const a = board[from.row - 1]?.[from.col - 1];
    const b = board[to.row - 1]?.[to.col - 1];
    if (!a || !b || a.kindId !== b.kindId) return {found: false, fullCells: [], polylinePoints: [], turns: 0, boardRevision};
    if (from.row === to.row || from.col === to.col) {
      const dr = Math.sign(to.row - from.row), dc = Math.sign(to.col - from.col), fullCells = [{...from}];
      let row = from.row + dr, col = from.col + dc, clear = true;
      while (row !== to.row || col !== to.col) {
        if (board[row - 1][col - 1]) { clear = false; break; }
        fullCells.push({row, col}); row += dr; col += dc;
      }
      if (clear) {
        fullCells.push({...to});
        return {found:true,fullCells,polylinePoints:[{...from},{...to}],turns:0,boardRevision};
      }
    }
    const passable = (r, c) => inside(r, c) && (!playable(r, c) || !board[r - 1][c - 1] || (r === from.row && c === from.col) || (r === to.row && c === to.col));
    const graph = new DirectedGraph({allowSelfLoops: false, multi: false});
    graph.addNode('SOURCE');
    graph.addNode('TARGET');
    const queue = [];
    for (const [dir, dr, dc] of DIRS) {
      const r = from.row + dr, c = from.col + dc;
      if (!passable(r, c)) continue;
      const id = stateId(r, c, dir, 0);
      if (!graph.hasNode(id)) graph.addNode(id, {row: r, col: c, dir, turns: 0});
      graph.addDirectedEdge('SOURCE', id, {weight: 1});
      queue.push(id);
    }
    const seen = new Set(queue);
    while (queue.length) {
      const id = queue.shift();
      const s = graph.getNodeAttributes(id);
      if (s.row === to.row && s.col === to.col) {
        if (!graph.hasDirectedEdge(id, 'TARGET')) graph.addDirectedEdge(id, 'TARGET', {weight: 0});
        continue;
      }
      for (const [dir, dr, dc] of DIRS) {
        const r = s.row + dr, c = s.col + dc;
        if (!passable(r, c) || (r === from.row && c === from.col)) continue;
        const turns = s.turns + (dir === s.dir ? 0 : 1);
        if (turns > 2) continue;
        const next = stateId(r, c, dir, turns);
        if (!graph.hasNode(next)) graph.addNode(next, {row: r, col: c, dir, turns});
        if (!graph.hasDirectedEdge(id, next)) graph.addDirectedEdge(id, next, {weight: 1 + (dir === s.dir ? 0 : 121)});
        if (!seen.has(next)) { seen.add(next); queue.push(next); }
      }
    }
    const nodePath = dijkstra.bidirectional(graph, 'SOURCE', 'TARGET', 'weight');
    if (!nodePath) return {found: false, fullCells: [], polylinePoints: [], turns: 0, boardRevision};
    const fullCells = [{...from}, ...nodePath.slice(1, -1).map((id) => {
      const {row, col} = graph.getNodeAttributes(id); return {row, col};
    })];
    const compressed = [fullCells[0]];
    for (let i = 1; i < fullCells.length - 1; i++) {
      const p = fullCells[i - 1], q = fullCells[i], n = fullCells[i + 1];
      if ((q.row - p.row) !== (n.row - q.row) || (q.col - p.col) !== (n.col - q.col)) compressed.push(q);
    }
    compressed.push(fullCells.at(-1));
    return {found: true, fullCells, polylinePoints: compressed, turns: compressed.length - 2, boardRevision};
  }

  findFirstLegalMove(boardRevision, board) {
    const groups = new Map();
    for (let r = 1; r <= ROWS; r++) for (let c = 1; c <= COLS; c++) {
      const tile = board[r - 1][c - 1];
      if (!tile) continue;
      const from = {row: r, col: c};
      for (const to of [{row:r,col:c + 1},{row:r + 1,col:c}]) {
        if (board[to.row - 1]?.[to.col - 1]?.kindId !== tile.kindId) continue;
        const path = {found:true,fullCells:[from,to],polylinePoints:[from,to],turns:0,boardRevision};
        return {found:true,from,to,path};
      }
      groups.set(tile.kindId, [...(groups.get(tile.kindId) || []), from]);
    }
    for (const cells of groups.values()) for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) {
      const path = this.findPath(boardRevision, board, cells[i], cells[j]);
      if (path.found) return {found: true, from: cells[i], to: cells[j], path};
    }
    return {found: false};
  }
}

function shuffle(values, rng) {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

function tilesOf(board) { return board.flat().filter(Boolean); }
function positionsOf(board) {
  const out = [];
  for (let r = 1; r <= ROWS; r++) for (let c = 1; c <= COLS; c++) if (board[r - 1][c - 1]) out.push({row: r, col: c});
  return out;
}

export function createBoard(rng = Math.random) {
  const tiles = [];
  for (let kind = 1; kind <= 20; kind++) for (let copy = 1; copy <= 4; copy++) tiles.push({kindId: kind, tileId: `k${kind}-${copy}`});
  return fillBoard(shuffle(tiles, rng));
}
function fillBoard(tiles) {
  const board = Array.from({length: ROWS}, () => Array(COLS).fill(null));
  tiles.forEach((tile, i) => board[Math.floor(i / COLS)][i % COLS] = tile);
  return board;
}

export function rearrange(board, rng, pathService, revision) {
  const positions = positionsOf(board), before = positions.map((p) => board[p.row - 1][p.col - 1]), original = before.map((t) => t.kindId).join(',');
  if (before.length < 4) return {ok: false, code: 'SHUFFLE_NO_EFFECT'};
  for (let attempt = 0; attempt < 40; attempt++) {
    const candidateTiles = shuffle(before, rng);
    if (candidateTiles.map((t) => t.kindId).join(',') === original) continue;
    const candidate = cloneBoard(board);
    positions.forEach((p, i) => candidate[p.row - 1][p.col - 1] = candidateTiles[i]);
    if (pathService.findFirstLegalMove(revision + 1, candidate).found) return {ok: true, board: candidate};
  }
  const candidate = cloneBoard(board);
  const grouped = [...before].sort((a, b) => a.kindId - b.kindId || a.tileId.localeCompare(b.tileId));
  positions.forEach((p, i) => candidate[p.row - 1][p.col - 1] = grouped[i]);
  if (grouped.map((t) => t.kindId).join(',') !== original && pathService.findFirstLegalMove(revision + 1, candidate).found) return {ok: true, board: candidate};
  return {ok: false, code: 'SHUFFLE_NO_EFFECT'};
}

export class GameEngine {
  constructor({rng = Math.random, board = null, durationMs = DURATION_MS} = {}) {
    this.rng = rng; this.pathService = new PathService(); this.durationMs = durationMs; this.sessionCounter = 0;
    this.reset(board);
  }
  reset(board = null, reason = 'new_game') {
    let created = board ? cloneBoard(board) : createBoard(this.rng);
    if (tilesOf(created).length && !this.pathService.findFirstLegalMove(0, created).found) created = rearrange(created, this.rng, this.pathService, 0).board || created;
    this.state = {sessionId: `session-${++this.sessionCounter}`, revision: 0, phase: 'ready', resumePhase: null, board: created, selected: null, hints: 3, shuffles: 2, durationMs: this.durationMs, activeElapsedMs: 0, lastNowMs: null, comboCount: 0, comboDeadlineActiveMs: null, pairsCleared: 0, maxCombo: 0, lastMutationReason: reason};
  }
  snapshot() { return clone({...this.state, remainingMs: Math.max(0, this.durationMs - this.state.activeElapsedMs), remainingTiles: tilesOf(this.state.board).length}); }
  advance(now) {
    if (this.state.phase === 'active') {
      if (this.state.lastNowMs !== null) this.state.activeElapsedMs += Math.max(0, now - this.state.lastNowMs);
      this.state.lastNowMs = now;
    }
    if (this.state.phase === 'active' && this.state.activeElapsedMs >= this.durationMs && tilesOf(this.state.board).length) { this.state.phase = 'lost'; this.state.lastMutationReason = 'game_lost'; }
  }
  dispatch(command, now = 0) {
    const before = clone(this.state); const events = [];
    try {
    const finish = (accepted, code, resultEvents = events) => {
      if (this.state.sessionId === before.sessionId) {
        const previous = JSON.stringify({...before, revision: 0});
        const current = JSON.stringify({...this.state, revision: 0});
        this.state.revision = previous === current ? before.revision : before.revision + 1;
      }
      return {accepted, code, snapshot: this.snapshot(), events: resultEvents};
    };
    if (command.sessionId && command.sessionId !== this.state.sessionId) return {accepted: false, code: 'STALE_SESSION', snapshot: this.snapshot(), events};
    if (command.expectedRevision !== undefined && command.expectedRevision !== this.state.revision) return {accepted: false, code: 'STALE_REVISION', snapshot: this.snapshot(), events};
    if (command.type !== 'RestartConfirmed') this.advance(now);
    if (this.state.phase === 'lost' && command.type !== 'RestartConfirmed') return finish(false, 'TIME_EXPIRED', [{type: 'GameLost'}]);
    let code = 'OK', accepted = true;
    const active = ['ready', 'active'].includes(this.state.phase);
    if (command.type === 'SelectCell') {
      if (!active) { accepted = false; code = 'INVALID_PHASE'; }
      else {
        const {row, col} = command.cell, tile = this.state.board[row - 1]?.[col - 1];
        if (!tile) { accepted = false; code = 'CELL_EMPTY'; }
        else {
          if (this.state.phase === 'ready') this.state.phase = 'active';
          if (this.state.lastNowMs === null) this.state.lastNowMs = now;
          if (!this.state.selected) { this.state.selected = {row, col}; this.state.lastMutationReason = 'selection_changed'; events.push({type: 'TileSelected', cell: {row, col}}); }
          else if (key(this.state.selected) === key({row, col})) { this.state.selected = null; this.state.lastMutationReason = 'selection_cleared'; events.push({type: 'SelectionCleared'}); }
          else {
            const from = this.state.selected, path = this.pathService.findPath(this.state.revision, this.state.board, from, {row, col});
            this.state.selected = null;
            if (!path.found) { code = 'PAIR_REJECTED'; this.state.lastMutationReason = 'pair_rejected'; events.push({type: 'PairRejected', from, to: {row, col}}); }
            else {
              this.state.board[from.row - 1][from.col - 1] = null; this.state.board[row - 1][col - 1] = null;
              const elapsed = this.state.activeElapsedMs;
              this.state.comboCount = this.state.comboDeadlineActiveMs !== null && elapsed < this.state.comboDeadlineActiveMs ? this.state.comboCount + 1 : 1;
              this.state.comboDeadlineActiveMs = elapsed + COMBO_MS;
              this.state.pairsCleared++; this.state.maxCombo = Math.max(this.state.maxCombo, this.state.comboCount); this.state.lastMutationReason = 'pair_removed';
              events.push({type: 'PairRemoved', from, to: {row, col}, path, combo: this.state.comboCount});
              if (!tilesOf(this.state.board).length) { this.state.phase = 'won'; this.state.lastMutationReason = 'game_won'; events.push({type: 'GameWon'}); }
              else if (!this.pathService.findFirstLegalMove(this.state.revision, this.state.board).found) {
                const restored = rearrange(this.state.board, this.rng, this.pathService, this.state.revision + 1);
                if (!restored.ok) { this.state = before; return {accepted: false, code: 'INTERNAL_INVARIANT_VIOLATION', snapshot: this.snapshot(), events: []}; }
                this.state.board = restored.board; this.state.comboCount = 0; this.state.comboDeadlineActiveMs = null; this.state.lastMutationReason = 'auto_reshuffle';
                events.push({type: 'BoardReshuffled', reason: 'no_legal_move', cost: 0});
              }
            }
          }
        }
      }
    } else if (command.type === 'RequestHint') {
      if (!active) { accepted = false; code = 'INVALID_PHASE'; }
      else if (!this.state.hints) { accepted = false; code = 'HINTS_EXHAUSTED'; }
      else { const move = this.pathService.findFirstLegalMove(this.state.revision, this.state.board); if (!move.found) { accepted = false; code = 'INTERNAL_INVARIANT_VIOLATION'; } else { this.state.hints--; this.state.lastMutationReason = 'hint_issued'; events.push({type: 'HintIssued', from: move.from, to: move.to, displayActiveMs: 1200}); } }
    } else if (command.type === 'RequestShuffle') {
      if (!active) { accepted = false; code = 'INVALID_PHASE'; }
      else if (!this.state.shuffles) { accepted = false; code = 'SHUFFLES_EXHAUSTED'; }
      else { const result = rearrange(this.state.board, this.rng, this.pathService, this.state.revision + 1); if (!result.ok) { accepted = false; code = result.code; } else { this.state.board = result.board; this.state.shuffles--; this.state.selected = null; this.state.comboCount = 0; this.state.comboDeadlineActiveMs = null; this.state.lastMutationReason = 'manual_shuffle'; events.push({type: 'BoardReshuffled', reason: 'manual', cost: 1}); } }
    } else if (command.type === 'Pause') {
      if (!active) { accepted = false; code = 'INVALID_PHASE'; } else { this.state.resumePhase = this.state.phase; this.state.phase = 'paused'; this.state.lastMutationReason = 'paused'; events.push({type: 'GamePaused'}); }
    } else if (command.type === 'Resume') {
      if (this.state.phase !== 'paused') { accepted = false; code = 'INVALID_PHASE'; } else { this.state.phase = this.state.resumePhase; this.state.resumePhase = null; this.state.lastNowMs = now; this.state.lastMutationReason = 'resumed'; events.push({type: 'GameResumed'}); }
    } else if (command.type === 'Tick') {
      if (this.state.phase !== 'active') { accepted = false; code = 'INVALID_PHASE'; }
    } else if (command.type === 'RestartConfirmed') { this.reset(command.board || null, 'restart'); events.push({type: 'GameRestarted'}); }
    else { accepted = false; code = 'UNKNOWN_COMMAND'; }
    return finish(accepted, code);
    } catch {
      this.state = before;
      return {accepted: false, code: 'INTERNAL_INVARIANT_VIOLATION', snapshot: this.snapshot(), events: []};
    }
  }
}

export const internals = {cellId, cloneBoard, tilesOf, positionsOf};

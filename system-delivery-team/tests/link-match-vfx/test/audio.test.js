import test from 'node:test';
import assert from 'node:assert/strict';
import {audioLimits, createAudioController, timerAudioEvents} from '../src/audio.js';

class FakeParam {
  constructor() { this.values=[]; }
  setValueAtTime(value,time) { this.values.push(['set',value,time]); }
  linearRampToValueAtTime(value,time) { this.values.push(['linear',value,time]); }
  exponentialRampToValueAtTime(value,time) { this.values.push(['exponential',value,time]); }
}

class FakeNode {
  constructor() { this.connected=[]; this.disconnected=false; }
  connect(node) { this.connected.push(node); return node; }
  disconnect() { this.disconnected=true; }
}

class FakeOscillator extends FakeNode {
  constructor() { super(); this.frequency=new FakeParam(); this.started=[]; this.stopped=[]; this.onended=null; }
  start(time) { this.started.push(time); }
  stop(time) { this.stopped.push(time); }
}

class FakeGain extends FakeNode {
  constructor() { super(); this.gain=new FakeParam(); }
}

function fakeAudioContextClass({throwOnStart=false}={}) {
  return class FakeAudioContext {
    static instances=[];
    constructor() { this.currentTime=1; this.state='running'; this.destination={}; this.oscillators=[]; this.gains=[]; this.constructor.instances.push(this); }
    createOscillator() { const node=new FakeOscillator(); if(throwOnStart)node.start=()=>{throw new Error('blocked');}; this.oscillators.push(node); return node; }
    createGain() { const node=new FakeGain(); this.gains.push(node); return node; }
  };
}

test('AudioContext 延迟到首次可播放事件才创建', () => {
  const AudioContextCtor=fakeAudioContextClass(); const audio=createAudioController({AudioContextCtor});
  assert.deepEqual(audio.getState(),{enabled:true,volume:1,initialized:false,failed:false,activeVoices:0});
  audio.setEnabled(false); assert.equal(audio.play('TileSelected'),false); assert.equal(AudioContextCtor.instances.length,0);
  audio.setEnabled(true); assert.equal(audio.play('TileSelected'),true); assert.equal(AudioContextCtor.instances.length,1); assert.equal(audio.getState().initialized,true);
});

test('配对连击使用有界上行双音且不会提高响度', () => {
  const AudioContextCtor=fakeAudioContextClass(); const audio=createAudioController({AudioContextCtor});
  assert.equal(audio.play('PairRemoved',{combo:9}),true);
  const {oscillators,gains}=AudioContextCtor.instances[0];
  assert.equal(oscillators.length,2); assert.deepEqual(oscillators.map(node=>node.frequency.values[0][1]),[780,930]);
  assert.ok(oscillators.every(node=>node.stopped[0]-1<=.5));
  assert.deepEqual(gains.slice(1).map(node=>node.gain.values[1][1]),[.035,.032]);
});

test('全部批准事件都能映射为短音且未知事件被忽略', () => {
  for(const event of ['TileSelected','PairRemoved','PairRejected','HintIssued','BoardReshuffled','Warning30','Warning10','GamePaused','GameResumed','GameWon','GameLost']) {
    const AudioContextCtor=fakeAudioContextClass(); const audio=createAudioController({AudioContextCtor}); assert.equal(audio.play(event),true,event);
  }
  const AudioContextCtor=fakeAudioContextClass(); const audio=createAudioController({AudioContextCtor}); assert.equal(audio.play('Unknown'),false); assert.equal(AudioContextCtor.instances.length,0);
  assert.deepEqual(audioLimits,{maxVoices:8,maxDurationMs:430});
});

test('静音立即抑制新节点并可恢复', () => {
  const AudioContextCtor=fakeAudioContextClass(); const audio=createAudioController({AudioContextCtor});
  audio.play('TileSelected'); const context=AudioContextCtor.instances[0], before=context.oscillators.length;
  audio.setVolume(.35); audio.setEnabled(false); assert.equal(audio.play('PairRejected'),false); assert.equal(context.oscillators.length,before); assert.equal(context.gains[0].gain.values.at(-1)[1],0);
  audio.setEnabled(true); assert.equal(context.gains[0].gain.values.at(-1)[1],.35); assert.equal(audio.play('PairRejected'),true); assert.equal(context.oscillators.length,before+1);
});

test('总音量延迟应用、钳制并只使用一个主增益', () => {
  const AudioContextCtor=fakeAudioContextClass(); const audio=createAudioController({AudioContextCtor});
  assert.equal(audio.setVolume(.35),.35); assert.equal(AudioContextCtor.instances.length,0); assert.equal(audio.volume,.35);
  assert.equal(audio.play('PairRemoved'),true); const context=AudioContextCtor.instances[0], master=context.gains[0];
  assert.equal(master.gain.values[0][1],.35); assert.equal(context.gains.length,3); assert.ok(context.gains.slice(1).every((voice)=>voice.connected[0]===master)); assert.equal(master.connected[0],context.destination);
  assert.equal(audio.setVolume(2),1); assert.equal(master.gain.values.at(-1)[1],1); assert.equal(audio.setVolume(-1),0); assert.equal(master.gain.values.at(-1)[1],0); assert.equal(audio.setVolume(Number.NaN),0);
});

test('缺少或故障 Web Audio 时静默降级', () => {
  assert.equal(createAudioController({AudioContextCtor:null}).play('TileSelected'),false);
  class BrokenContext { constructor(){throw new Error('unavailable');} }
  const broken=createAudioController({AudioContextCtor:BrokenContext}); assert.doesNotThrow(()=>broken.play('TileSelected')); assert.equal(broken.getState().failed,true);
  const StartFailure=fakeAudioContextClass({throwOnStart:true}); const startFailure=createAudioController({AudioContextCtor:StartFailure}); assert.equal(startFailure.play('TileSelected'),false); assert.equal(startFailure.getState().failed,true);
  assert.equal(startFailure.getState().activeVoices,0);
});

test('三十秒和十秒警告在同一局各一次，暂停不补播，重开可复位', () => {
  const issued=new Set();
  assert.deepEqual(timerAudioEvents({phase:'active',remainingMs:30000},issued),['Warning30']);
  assert.deepEqual(timerAudioEvents({phase:'active',remainingMs:25000},issued),[]);
  assert.deepEqual(timerAudioEvents({phase:'paused',remainingMs:9000},issued),[]);
  assert.deepEqual(timerAudioEvents({phase:'active',remainingMs:9000},issued),['Warning10']);
  assert.deepEqual(timerAudioEvents({phase:'active',remainingMs:8000},issued),[]);
  issued.clear(); assert.deepEqual(timerAudioEvents({phase:'active',remainingMs:9000},issued),['Warning30','Warning10']);
});

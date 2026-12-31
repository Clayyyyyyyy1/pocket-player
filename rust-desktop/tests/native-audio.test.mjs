import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../native-audio.js',import.meta.url),'utf8');
test('native audio selection, play, pause, seek and browser fallback',async()=>{
  class Fake extends EventTarget{volume=.7;paused=true;ended=false;currentTime=0;duration=20;src='';pause(){this.paused=true;}load(){}removeAttribute(){this.src='';}async play(){this.paused=false;}}
  const calls=[],id='b'.repeat(32);let state={position:0,duration:30,paused:true,ended:false};
  const send=async(action,track,value)=>{calls.push([action,track,value]);if(action==='load')state={position:0,duration:30,paused:true,ended:false};if(action==='play')state.paused=false;if(action==='pause')state.paused=true;if(action==='seek')state.position=value;return {...state};};
  const window={};vm.runInNewContext(source,{window,EventTarget,Event,setInterval:()=>0});
  const el=new Fake(),audio=window.createDesktopAudio(el,send);
  audio.src='pocket-media://localhost/'+id;await audio.play();
  assert.equal(audio.paused,false);assert.equal(audio.duration,30);assert.equal(el.src,'');assert.ok(calls.some(c=>c[0]==='load'&&c[1]===id));
  audio.currentTime=5;audio.pause();await new Promise(r=>setImmediate(r));
  assert.equal(audio.currentTime,5);assert.equal(audio.paused,true);
  audio.removeAttribute('src');audio.src='blob:test';await audio.play();
  assert.equal(el.src,'blob:test');assert.equal(el.paused,false);
});

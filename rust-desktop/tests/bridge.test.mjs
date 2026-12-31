import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const bridge=readFileSync(new URL('../bridge.js',import.meta.url),'utf8');
test('desktop bridge exposes only intended folder commands and raw byte reads',async()=>{
  const calls=[],id='a'.repeat(32);
  const window={__TAURI__:{core:{invoke:async(name,args)=>{calls.push([name,args]);return name==='read_music_bytes'?Uint8Array.from([2,3,4]).buffer:null;},convertFileSrc:(path,scheme)=>scheme+'://localhost/'+path}}};
  vm.runInNewContext(bridge,{window,ArrayBuffer,Uint8Array});
  await window.pocketFolder.choose();
  await window.pocketFolder.restore();
  assert.deepEqual(Array.from(await window.pocketFolder.read(id,2,3)),[2,3,4]);
  assert.equal(calls[2][0],'read_music_bytes');
  assert.equal(calls[2][1].id,id);
  assert.equal(calls[2][1].length,3);
  assert.equal(window.pocketFolder.mediaURL(id),'pocket-media://localhost/'+id);
  assert.throws(()=>window.pocketFolder.mediaURL('../secret'));
  assert.deepEqual(Object.keys(window.pocketFolder),['choose','restore','read','tags','artwork','audio','mediaURL']);
});

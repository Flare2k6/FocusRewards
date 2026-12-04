/* Behavioral tests for media privacy, motion preferences and playback lifecycle. */
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../parent-support.js'),'utf8');
function setup({reduced=false}={}) {
  const handlers={};let component,observer;
  const video={muted:false,hidden:true,paused:true,src:'',loads:0,plays:0,attrs:{},addEventListener:(t,f)=>handlers[t]=f,removeEventListener:(t)=>delete handlers[t],hasAttribute(k){return !!this.attrs[k];},removeAttribute(k){delete this.attrs[k];this.src='';},load(){this.loads++;},play(){this.plays++;this.paused=false;return Promise.resolve();},pause(){this.paused=true;}};
  Object.defineProperty(video,'src',{get(){return this.attrs.src||'';},set(v){this.attrs.src=v;}});
  const button={hidden:true,textContent:'',addEventListener(t,f){this.click=f;},removeEventListener(){}};
  const status={textContent:''};
  const motion={matches:reduced,addEventListener(t,f){this.change=f;},removeEventListener(){}};
  const doc={hidden:false,currentScript:{src:'http://localhost/parent-support.js'},addEventListener(t,f){this.visibility=f;},removeEventListener(){}};
  class Element{constructor(){this.isConnected=true;}querySelector(q){return q==='video'?video:button;}closest(){return{querySelector:()=>status};}}
  class Observer{constructor(cb){observer=cb;}observe(){}disconnect(){this.disconnected=true;}}
  const registry={get(){return false;},define(n,C){component=new C();}};
  vm.runInNewContext(code,{URL,HTMLElement:Element,document:doc,matchMedia:()=>motion,IntersectionObserver:Observer,window:{IntersectionObserver:Observer},customElements:registry});
  component.connectedCallback();
  return{component,video,button,status,motion,doc,handlers,enter:()=>observer([{isIntersecting:true}]),leave:()=>observer([{isIntersecting:false}])};
}
test('offscreen story makes no video request; entry loads and plays once',async()=>{const x=setup();assert.equal(x.video.src,'');x.enter();await Promise.resolve();assert.match(x.video.src,/parent-support.mp4$/);assert.equal(x.video.loads,1);assert.equal(x.video.paused,false);x.leave();assert.equal(x.video.paused,true);x.enter();assert.equal(x.video.loads,1);});
test('reduced motion keeps the static image and avoids downloading video',()=>{const x=setup({reduced:true});x.enter();assert.equal(x.video.src,'');assert.equal(x.video.paused,true);assert.equal(x.video.hidden,true);assert.equal(x.button.textContent,'Play animation');});
test('reduced motion playback is opt-in and can return to its still image',async()=>{const x=setup({reduced:true});x.enter();x.button.click();await Promise.resolve();assert.equal(x.video.paused,false);x.handlers.playing();assert.equal(x.video.hidden,false);x.button.click();assert.equal(x.video.paused,true);assert.equal(x.video.hidden,true);});
test('manual pause persists across scrolling and tab visibility changes',()=>{const x=setup();x.enter();x.button.click();x.leave();x.enter();x.doc.hidden=true;x.doc.visibility();x.doc.hidden=false;x.doc.visibility();assert.equal(x.video.paused,true);assert.equal(x.button.textContent,'Resume animation');});
test('changing motion preference removes the source and restores the poster',()=>{const x=setup();x.enter();x.handlers.playing();x.motion.matches=true;x.motion.change();assert.equal(x.video.src,'');assert.equal(x.video.hidden,true);assert.equal(x.video.paused,true);});
test('a failed movie keeps the image and offers a working retry',async()=>{const x=setup();x.enter();x.handlers.error();assert.equal(x.video.hidden,true);assert.match(x.status.textContent,/could not load/);assert.equal(x.button.textContent,'Retry animation');x.button.click();await Promise.resolve();assert.equal(x.video.paused,false);assert.equal(x.status.textContent,'');});
test('poster stays visible until playback starts; removing the component pauses it',()=>{const x=setup();x.enter();x.handlers.loadeddata();assert.equal(x.video.hidden,true);x.handlers.playing();assert.equal(x.video.hidden,false);x.component.disconnectedCallback();assert.equal(x.video.paused,true);});

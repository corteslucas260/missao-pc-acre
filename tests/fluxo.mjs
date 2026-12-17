// Testes de integração em memória. O DOM e o áudio são simulados. Execute em um processo Node separado.
import assert from 'node:assert/strict';
import {byId} from '../core.mjs';
import {guia,textoFalado} from '../narracao.mjs';
import {readFileSync} from 'node:fs';
const shell=readFileSync(new URL('../index.html', import.meta.url),'utf8');
let version=0;
async function app(initial={},start='inicio',blocked=false){
 const store=new Map([['pcac-s02-2026-v1',JSON.stringify(initial)]]);
 const state=()=>JSON.parse(store.get('pcac-s02-2026-v1'));
 const log=[],plans=[],sources=[],spoken=[],timers=new Set();
 let worker,handling=false;
 class E {
  constructor(tag='',attrs=''){
   this.tag=tag;this.attr={};this.dataset={};this.nodes=[];this.value='';
   for(const [,k,v] of attrs.matchAll(/\s+([\w-]+)(?:="([^"]*)")?/g)){
    this.attr[k]=v??true;
    if(k.startsWith('data-'))this.dataset[k.slice(5)]=v;
   }
   for(const k of ['id','checked','disabled','open','hidden'])this[k]=this.attr[k]??false;
   let classes=new Set((this.attr.class||'').split(' '));
   this.classList={add:x=>classes.add(x),remove:x=>classes.delete(x),toggle:(x,on)=>on?classes.add(x):classes.delete(x),contains:x=>classes.has(x)};
   this.events={};
  }
  set innerHTML(html){
   this.nodes=Array.from(html.matchAll(/<([a-z0-9]+)\b([^>]*)>/gi),([_,tag,a])=>new E(tag,a));
  }
  all(){return this.nodes.flatMap(el=>[el,...el.all()])}
  matches(s){
   if(s.startsWith('#'))return s.slice(1)===this.id;
   if(s.startsWith('.'))return this.classList.contains(s.slice(1));
   const [,t,k,v]=s.match(/^(\w*)\[([\w-]+)(?:="([^"]*)")?\]$/)||[];
   return k?(!t||t===this.tag)&&(v===undefined?k in this.attr:this.attr[k]===v):s===this.tag;
  }
  closest(s){return this.matches(s)?this:null}
  querySelectorAll(s){return this.all().filter(x=>x.matches(s))}
  querySelector(s){return this.querySelectorAll(s)[0]??null}
  addEventListener(type,cb){(this.events[type]??=[]).push(cb)}
  async fire(type,target=this){
   const evt={target};
   await this['on'+type]?.(evt);
   for(const cb of this.events[type]??[])await cb(evt);
  }
  setAttribute(k,v){this.attr[k]=v}
  focus(){} scrollIntoView(){} scrollTo(){} showModal(){this.open=true} close(){this.open=false}
 }
 const document=new E(),window=new E(),location={hash:'#'+start};
 document.documentElement=new E();document.innerHTML=shell;
 function node(){return {connect:x=>x,...Object.fromEntries('gain frequency Q threshold knee ratio attack release'.split(' ').map(k=>[k,{}]))}}
 window.AudioContext=class{
  state='suspended';currentTime=0;
  createBiquadFilter=node;createDynamicsCompressor=node;createGain=node;
  createBuffer(){return {duration:1,copyToChannel(){}}}
  createBufferSource(){
   const source={...node(),start(){log.push('start')},stop(){this.stopped=true;log.push('stop')}};
   sources.push(source);return source;
  }
  async resume(){
   log.push(handling?'resume-touch':'resume-other');
   if(blocked&&!handling)return new Promise(()=>{});
   this.state='running'
  }
  async suspend(){this.state='suspended'}
 };
 window.speechSynthesis={getVoices:()=>[],cancel(){log.push('cancel')},speak(u){spoken.push(u);u.onstart?.()}};
 window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};
 Object.assign(globalThis,{document,window,location,SpeechSynthesisUtterance:window.SpeechSynthesisUtterance,
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
  setTimeout:cb=>{timers.add(cb);return cb},clearTimeout:cb=>timers.delete(cb),
  setInterval:()=>0,clearInterval:()=>{},
  Worker:class{
   constructor(){worker=this}
   postMessage(d){if(d.parts){plans.push(d);log.push('plan')}else log.push('abort')}
   terminate(){}
  }
 });
 const $=s=>document.querySelector(s);
 async function navigate(hash){location.hash='#'+hash.replace(/^#/,'');await window.fire('hashchange')}
 async function dispatch(type,target){
  assert(target,'Elemento ausente');assert(!target.disabled,'Elemento desabilitado');
  const before=location.hash;
  handling=true;
  await target.fire(type);await document.fire(type,target);
  handling=false;
  if(before!==location.hash)await navigate(location.hash);
 }
 const click=(action,val)=>dispatch('click',document.querySelectorAll('[data-act="'+action+'"]').find(x=>val===undefined||x.dataset.val===String(val)));
 async function toggle(on){
  const box=$('#autoQuiz');assert(box,'#autoQuiz ausente');
  assert.equal(box.attr.type,'checkbox');assert.equal(box.checked,!on);
  box.checked=on;await dispatch('change',box);
  assert.equal($('#autoQuiz').checked,on);assert.equal(state().autoQuiz,on);
 }
 const q=()=>byId[$('.paper').dataset.qid];
 const expected=(prof=true)=>[q().p,...(prof?[guia(q())]:[])];
 const verify=(n,prof=true)=>{
  assert.equal(plans.length,n,'quantidade de leituras');
  assert.deepEqual(plans.at(-1).parts.map(p=>p.text),expected(prof));
 };
 const chunk=plan=>worker.onmessage({data:{id:plan.id,zone:'stem',delay:.1,samples:[0],final:false}});
 await import('../app.mjs?test='+ ++version);
 return {$,log,plans,spoken,timers,sources,click,toggle,verify,chunk,state,expected,navigate};
}
for(const [label,run] of Object.entries({
 async treino(){
  const t=await app({auto:false,saved:{'0q9':1},draft:{'1':'texto anterior'}});
  await t.click('quick');t.verify(1);
  assert(t.$('#autoQuiz').checked);
  assert(t.log.includes('resume-touch'),'contexto de áudio reativado fora do clique inicial');
  t.chunk(t.plans[0]);
  const checkpoint=t.log.length;
  await t.click('answer',2);await t.click('answer',0);
  assert.equal(t.log.length,checkpoint,'seleção reiniciou ou parou voz');
  await t.click('confirm');assert.equal(t.plans.length,1,'leitura de gabarito');
  await t.click('next');t.verify(2);
  assert(t.sources[0].stopped,'voz antiga ainda toca');
  assert(t.log.lastIndexOf('stop')<t.log.lastIndexOf('plan'));
  t.chunk(t.plans[0]);assert.equal(t.sources.length,1,'aceitou resposta atrasada');
  assert.deepEqual(t.state().saved,{'0q9':1});assert.equal(t.state().draft[1],'texto anterior');
  await t.click('answer',1);await t.click('confirm');assert.equal(t.plans.length,2);
 },
 async preferencias(){
  let t=await app();await t.click('quick');t.verify(1);
  t.chunk(t.plans[0]);await t.toggle(false);assert(t.sources[0].stopped);
  await t.click('answer',3);await t.click('confirm');await t.click('next');assert.equal(t.plans.length,1);
  t=await app(t.state(),'treino');assert.equal(t.plans.length,0);assert(!t.$('#autoQuiz').checked);
  await t.toggle(true);t.verify(1);
  t=await app(t.state(),'treino');t.verify(1);assert(t.$('#autoQuiz').checked);
 },
 async simulado(){
  const t=await app({},'simulado');await t.click('startExam');t.verify(1,false);
  t.chunk(t.plans[0]);
  await t.click('answer',1);assert(!t.sources[0].stopped);t.verify(1,false);
  await t.click('next');t.verify(2,false);assert(t.sources[0].stopped);
  await t.click('previous');t.verify(3,false);assert.deepEqual(t.state().hist,{});
  await t.click('finish');await t.click('submit');
  assert(!t.$('[href="#redacao"]'));assert(t.state().prova.complete);
 },
 async navegacao(){
  const t=await app();
  assert(!t.$('[href="#redacao"]'));
  for(const page of ['inicio','simulado','revisao'])assert(t.$('nav').querySelector('[href="#'+page+'"]'),page);
  await t.navigate('redacao/1');assert(!t.$('#draft'));
  await t.navigate('revisao');assert(t.$('[data-act="revtab"]'));
  await t.navigate('simulado');assert(t.$('[data-act="startExam"]'));
  await t.navigate('inicio');assert(t.$('[data-act="quick"]'));
 },
 async aparelho(){
  const t=await app({auto:false,voice:'device'});await t.click('quick');
  assert(t.spoken.length>0);
  for(let i=0;i<t.spoken.length&&i<100;i++){
   t.spoken[i].onend();for(const cb of [...t.timers]){t.timers.delete(cb);cb()}
  }
  assert.equal(t.spoken.map(u=>u.text).join(' '),t.expected().map(textoFalado).join(' '));
  await t.click('answer',4);const n=t.spoken.length;await t.click('confirm');assert.equal(t.spoken.length,n);
 },
 async interrupcao(){
  const t=await app({voice:'device',auto:true},'simulado');
  await t.click('startExam');const old=t.spoken[0];assert(old);
  await t.click('next');assert.equal(t.spoken.length,2);
  const next=t.spoken.at(-1);assert(textoFalado(t.expected(false)[0]).startsWith(next.text));
  old.onend();assert.equal(t.timers.size,0,'Trecho anterior prosseguiu após troca');
  next.onend();assert(t.timers.size>0);
  await t.navigate('inicio');assert.equal(t.timers.size,0,'Fila de voz persiste fora da questão');
 },
 async semProfessor(){
  const t=await app({professor:false});await t.click('quick');t.verify(1,false);
 },
 async desbloqueio(){
  const previous=await app();await previous.click('quick');
  const t=await app(previous.state(),'treino',true);
  assert.equal(t.plans.length,0);assert.equal(t.timers.size,1);
  for(const cb of [...t.timers]){t.timers.delete(cb);cb()}
  assert.match(t.$('#toast').textContent,/Ouvir/);
  await t.click('hear','quiz');t.verify(1);
 },
 async manual(){
  const t=await app({autoQuiz:false,auto:true});await t.click('quick');
  assert.equal(t.plans.length,0);await t.click('hear','quiz');t.verify(1);
  await t.click('answer',0);await t.click('confirm');assert.equal(t.plans.length,1);
  await t.click('hear','feedback');assert.equal(t.plans.length,2);
  assert(t.plans[1].parts.some(p=>p.text.includes('resposta certa')));
  await t.click('next');assert.equal(t.plans.length,2);
 }
})){
 try{await run();console.log('OK',label)}catch(e){process.exitCode=1;console.error('FALHOU',label,e.stack)}
}

import assert from 'node:assert/strict';
import {Q,M,select,fontes,items,bySubject,score,newRun,examQuestions,byId,flat,search,getItem,getGroup} from '../core.mjs';
assert.equal(flat.length,259);
assert.equal(M.length,14);assert(Q.length>=3000);
assert.equal(new Set(Q.map(q=>q.id)).size,Q.length);
assert.equal(new Set(flat.map(t=>t.key)).size,259);
assert(flat.every(t=>t.tip.length>48&&t.title.length>1));
for(const q of Q){
 assert(getGroup(q)&&getItem(q));
 assert.equal(new Set(q.a).size,5);
 assert(!q.a.some(a=>!a.trim()));
}
for(let k=0;k<300;k++){
 const qs=examQuestions();
 assert.equal(qs.length,100);assert.equal(new Set(qs.map(q=>q.id)).size,100);
 let sim=newRun(qs,'prova','Simulado','simulado');
 assert(sim.order.every(a=>a.length===5&&new Set(a).size===5));
 let result=score(sim);assert.deepEqual(result.n,[6,6,8,4,3,3,6,4,10,10,10,10,10,10]);
 assert.equal(result.unanswered,100);assert.equal(result.pass,false);
 qs.forEach(q=>sim.answers[q.id]=0);assert.equal(score(sim).points,160);assert.equal(score(sim).pass,true);
 qs.filter(q=>q.m===3).forEach(q=>sim.answers[q.id]=1);assert.equal(score(sim).pass,false);
 qs.forEach(q=>sim.answers[q.id]=1);
 for(let i=0;i<8;i++)sim.answers[qs.find(q=>q.m===i).id]=0;
 qs.slice(40,76).forEach(q=>sim.answers[q.id]=0); assert.equal(score(sim).points,80);assert.equal(score(sim).pass,true);
 sim.answers[qs[75].id]=3;assert.equal(score(sim).points,78);assert.equal(score(sim).pass,false)
}
for(const t of ['crase','cadeia de custódia','probabilidade condicional','regressão linear','administração','Gmail','129/2004','PIX','juros compostos','percentis']) assert(search(t).length,t);
console.log('OK 14 matérias / 259 itens / ' + Q.length + ' questões / 300 simulados / mínimos / pesquisa');

import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const falas=JSON.parse(gunzipSync(readFileSync(new URL('../voz/falas.bin',import.meta.url))));
assert.equal(new Set(Q.map(q=>q.p)).size,Q.length);
assert(flat.every(t=>Q.some(q=>q.item===t.key)&&falas[t.title]&&falas[t.tip]));
for(const q of Q){
 assert.equal(q.a.length,5);assert(q.x.trim().length>10);
 assert([q.p,q.x].every(t=>falas[t]?.length));
 if(q.ref)assert(fontes[q.ref]?.url.startsWith('https://www.qconcursos.com/questoes-'));
}
const seen=Q.filter((_,i)=>i%2);
const state=Object.fromEntries(seen.map(q=>[q.id,{n:1}]));
const drawn=select(Q,100,state,true);
assert(drawn.every(q=>!state[q.id]));assert.equal(new Set(drawn.map(q=>q.f||q.id)).size,100);
const all=select(Q,Q.length,state);
assert.equal(new Set(all.map(q=>q.id)).size,Q.length);
console.log('OK fontes, alternativas, cobertura integral, falas e treinos sem repetição');

import {orientacoes} from '../guias.mjs';
import {leitura,guia,textoFalado,exemplo} from '../narracao.mjs';
const used=new Set();
for(const q of Q){
 const got=guia(q);
 assert.equal(typeof got,'string',q.id);
 assert(got.length>44&&!got.includes('undefined')&&got!==q.x&&got!==q.p,q.id);
 used.add(got);
 const plan=leitura(q);
 assert.deepEqual(plan.map(t=>t.text),[q.p,got]);
 assert.deepEqual(plan.map(t=>t.zone),['stem','guide']);
 assert.deepEqual(leitura(q,'treino',true,'guide').map(t=>t.text),[got]);
 for(const [mode,prof] of [['prova',true],['prova',false],['treino',false]]){
  assert.deepEqual(leitura(q,mode,prof),[plan[0]]);
  assert.deepEqual(leitura(q,mode,prof,'guide'),[]);
 }
 for(const t of plan){
  assert(falas[t.text]?.every(code=>Buffer.from(code,'base64').length>3),q.id+' '+t.text);
  assert(t.gap>0 && t.gap<2 && textoFalado(t.text).trim().length,q.id)
 }
}
const allowed=new Set(['Você acertou.','Bizu de prova.',...Array.from('ABCDE',c=>'A resposta certa é a letra '+c+'.'),
 ...Q.flatMap(q=>[q.p,guia(q),q.x]),...flat.flatMap(t=>[t.title,t.tip])]);
assert.deepEqual(new Set(Object.keys(falas)),allowed);
assert.equal(used.size,Object.keys(orientacoes).length);
assert.equal(exemplo(byId['0q9'])[1].text,guia(byId['0q9']));
assert(textoFalado('LC 129/2004').includes('Lei Complementar 129 de 2004'));
assert(textoFalado('inciso III do art. 5º').includes('inciso três do artigo'));
assert(textoFalado('R$ 90 mil').includes('90 mil reais'));
assert(textoFalado('1/5').includes('1 sobre 5'));
assert(textoFalado('5%').includes('5 por cento'));
assert(textoFalado('Lucas, confira os dados do relatório.').includes('vírgula'));
assert(textoFalado('Viajou à pé.').includes('Acento grave antes de pé.'));
assert(textoFalado('en_ame').includes('lacuna'));
assert(textoFalado('Associe as duas descrições, na ordem. I. Um. II. Dois.').includes('Segunda descrição.'));
console.log('OK modos professor, direto e simulado, sem narração das alternativas em '+Q.length+' questões, com '+used.size+' orientações distintas.');


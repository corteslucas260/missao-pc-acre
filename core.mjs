import {subjects as M,questions as initial} from './programa.mjs';
import {extra,fontes} from './banco.mjs';
const Q=initial.concat(extra);
export {M,Q,fontes};
export const byId=Object.fromEntries(Q.map(q=>[q.id,q]));
export const blocks=[
 {name:'Específicos',label:'Específicas',ids:[8,9,10,11,12,13],qty:60,weight:2},
 {name:'Básicos',label:'Básicas',ids:[0,1,2,3],qty:24,weight:1},
 {name:'Jurídicos',label:'Jurídicas',ids:[4,5,6,7],qty:16,weight:1}
];
export const cats=M.map(m=>blocks.findIndex(b=>b.ids.includes(m.id)));
export const items=M.map(m=>m.groups.flatMap(g=>g.items));
export const flat=items.flat();
export const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export const bySubject=M.map(m=>Q.filter(q=>q.m===m.id));
export const getItem=q=>items[q.m].find(t=>t.key===q.item);
export const getGroup=q=>M[q.m].groups.find(g=>g.key===q.g);
export function shuffle(list){
 const ar=[...list]; for(let i=ar.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ar[j],ar[i]]=[ar[i],ar[j]]} return ar
}
export function select(pool,n,hist={},distinct=false){
 // Primeiro os itens menos respondidos. Distribua as variantes por rodadas.
 const ordered=shuffle(pool).sort((a,b)=>(hist[a.id]?.n||0)-(hist[b.id]?.n||0));
 const result=[],used=new Set(),levels=new Map();
 for(const q of ordered){
  const rank=hist[q.id]?.n||0;
  if(!levels.has(rank))levels.set(rank,new Map());
  const groups=levels.get(rank),k=q.f||q.id;
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(q)
 }
 for(const groups of levels.values()){
  while(groups.size){
   for(const [k,list] of groups){
    if(!distinct||!used.has(k)){result.push(list.pop());used.add(k)}
    if(!list.length||distinct)groups.delete(k);
    if(result.length===n)return result
   }
  }
 }
 return result
}
export function examQuestions(hist={}){
 return [...M.slice(0,8).flatMap(m=>select(bySubject[m.id],m.qty,hist)),...shuffle(M.slice(8).flatMap(m=>select(bySubject[m.id],10,hist)))];
}

export function newRun(qs,mode,label,back){
 return {mode,label,back,qs:qs.map(q=>q.id),pos:0,order:qs.map(()=>shuffle([0,1,2,3,4])),answers:{},start:Date.now(),complete:false};
}
export function score(run){
 let correct=0,points=0,hit=M.map(()=>0),n=M.map(()=>0),unanswered=0;
 run.qs.forEach(id=>{const q=byId[id];n[q.m]++; if(run.answers[id]===undefined)unanswered++;
 if(run.answers[id]===0){correct++;hit[q.m]++;points+=q.m<8?1:2}});
 const missing=M.slice(0,8).filter(m=>!hit[m.id]).map(m=>m.name);
 const specific=hit.slice(8).reduce((a,b)=>a+b,0);
 if(!specific)missing.push('Conhecimentos Específicos');
 return {correct,points,unanswered,hit,n,missing,pass:!missing.length&&points>=80};
}
export function search(q){
 const terms=clean(q).split(' ').filter(Boolean);
 if(!terms.length)return [];
 return M.flatMap(m=>m.groups.filter(g=>{
 const text=clean([m.name,m.full,g.label,...g.items.flatMap(t=>[t.n,t.title])].join(' '));
 return terms.every(term=>text.includes(term))
 }).map(g=>({m,g})));
}

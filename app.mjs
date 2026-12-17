import {guia,leitura,trecho,exemplo,textoFalado} from './narracao.mjs';
import {M,Q,fontes,select,blocks,items,byId,bySubject,cats,flat,examQuestions,newRun,score,shuffle,search,clean,getItem,getGroup} from './core.mjs';
import {icon} from './icons.mjs';
import {paths,prompts} from './extras.mjs';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const main=$('main'),dlg=$('dialog'), LS='pcac-s02-2026-v1';
const h=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const I=(key,sz=20,fill=false)=>paths[key]?`<svg aria-hidden="true" width="${sz}" height="${sz}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="${fill?'currentColor':'none'}"><path d="${paths[key]}"/></svg>`:icon(key,sz,fill);
const art=['BookOpen','calc','pc','map','justice','brief','Scale','LibraryBig','calc','chart','archive','shield','graph','brief'];
const colors=['pine','blue','grape','orange','blue','pine','orange','grape','pine','blue','orange','grape','cyan','rose'];
const nav=[['inicio','BookOpen','Matérias'],['simulado','ListChecks','Simulado'],['redacao','Pencil','Redação'],['revisao','BookMarked','Revisão']];
const letters='ABCDE', fmt=n=>n.toLocaleString('pt-BR'), pct=(x,n)=>n?Math.round(100*x/n):0;
let S={read:{},hist:{},saved:{},draft:{},ticks:{},cat:0,rate:1,voice:'cadu',professor:true,big:false,auto:false,lastItem:'',treino:null,prova:null,latest:null},mem=true;
try{Object.assign(S,JSON.parse(localStorage.getItem(LS)||'{}'))}catch{mem=false}
let timeout,clockId,route='',params=[],speechKey='',serial=0,reviewTab='errors',run=null,selected=null;
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(S))}catch{mem=false;toast('O navegador bloqueou o salvamento. O progresso fica só nesta sessão.')}};
const toast=msg=>{const el=$('#toast');el.hidden=false;el.textContent=msg;clearTimeout(timeout);timeout=setTimeout(()=>el.hidden=true,3600)}
const go=s=>{if(location.hash==='#'+s)render();else location.hash=s};
const close=()=>{if(dlg.open)dlg.close()};
function modal(title,html){$('#inner').innerHTML=`<div class="modalhead row between"><h2 id="dlgTitle">${title}</h2><button data-act="close" class="round" aria-label="Fechar">${I('X')}</button></div>${html}`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function btn(act,label,ic='',cl='primary',val='',disabled=false){return `<button class="btn ${cl}" data-act="${act}" data-val="${h(val)}" ${disabled?'disabled':''}>${ic?I(ic,18,ic==='Play'):''}${label}</button>`}
const back=(to='inicio',label='Matérias')=>`<a class="back" href="#${to}">${I('ChevronLeft',18)}${h(label)}</a>`;
const mark=(i,sz=25)=>`<span class="badge ${colors[i]}">${I(art[i],sz)}</span>`;
const bar=(a,b)=>`<div class="bar"><i style="width:${100*a/b}%"></i></div>`;
const readNum=arr=>arr.filter(i=>S.read[i.key]).length;
const header=(pre,title,lead='')=>`<div class="heading"><div class="over">${pre}</div><h1>${title}</h1>${lead?`<p>${lead}</p>`:''}</div>`;
const count=(n,s,pl=s+'s')=>n+' '+(n===1?s:pl);
const qcount=n=>count(n,'questão','questões');
function tabs(){
 const active=route==='redacao'?'redacao':route==='simulado'||route==='prova'||route==='resultado'&&params[0]==='prova'?'simulado':route==='revisao'?'revisao':'inicio';
 $('nav').innerHTML=nav.map(([key,i,title])=>`<a href="#${key}"${active===key?' aria-current="page"':''}>${I(i)}${title}</a>`).join('');
 $('#settings').innerHTML=I('Settings2',22);
}
function home(){
 const n=solved(Q),resume=S.treino&&!S.treino.complete;
 main.innerHTML=`<section class="hero"><div class="wrap">
 <div class="sky"></div><div class="intro">
 <div class="over"><span class="acreflag"></span> Polícia Civil do Acre <b>·</b> IDECAN</div>
 <h1>Oficial Investigador <span>de Polícia</span></h1>
 <div class="facts">${I('doc',17)} Edital 001/2026 <i></i> ${fmt(Q.length)} questões de treino</div>
 <div class="row heroactions">${btn(resume?'resume':'quick',resume?'Continuar treino':'Treinar agora','Play','gold','treino')}<button class="lightlink" data-act="bank">${I('Settings2',17)} Montar treino</button></div>
 </div></div></section>
 <div class="wrap board">
 <div class="row between headrow"><h2>Matérias do edital</h2><label class="search">${I('search',19)}<input id="search" type="search" placeholder="Buscar matéria ou assunto" aria-label="Buscar matéria ou assunto" autocomplete="off"></label></div>
 <div class="row between switchrow"><div class="switch" id="cats"></div><div class="total">${I('CircleCheck',17)} ${fmt(n)} de ${fmt(Q.length)} resolvidas</div></div>
 <div id="results"></div><div class="belowlinks"><button class="textBtn row" data-act="rules">${I("Info",17)} Sobre a prova</button><button data-act="settings" class="textBtn row">${I("Volume2",18)} Voz e leitura</button></div></div>`;
 $('#search').addEventListener('input',catalog);catalog()
}
function catalog(){
 const query=$('#search').value.trim();
 $('#cats').innerHTML=blocks.map((b,i)=>`<button data-act="cat" data-val="${i}" aria-pressed="${!query&&S.cat===i}">${b.label}</button>`).join('');
 if(query){
 const list=search(query).map(({g,m})=>{
  const sub=m.id<8?null:g.items.find(t=>clean(query).split(' ').every(w=>clean(t.title).includes(w)));
  return {g,m,sub}
 });
 $('#results').innerHTML=`<div class="subline" role="status">${count(list.length,'tópico encontrado','tópicos encontrados')} nas 14 matérias</div><div class="panel list">${list.map(({g,m,sub})=>`<a class="result row" href="#materia/${m.id}/${g.key}${sub?'/'+sub.key:''}">${mark(m.id,21)}<div class="grow"><small>${m.name}${sub?' · '+g.label:''}</small><b>${sub?sub.n+' '+h(sub.title):(g.n?g.n+'. ':'')+g.label}</b></div>${I('ChevronRight')}</a>`).join('')||'<p class="pad">Tente outra palavra do edital ou procure pelo nome da matéria.</p>'}</div>`;return}
 const b=blocks[S.cat];
 $('#results').innerHTML=`<div class="subline"><strong>${b.qty} na prova</strong> <i></i> Peso ${b.weight} <i></i> ${b.qty*b.weight} pontos ${S.cat===0?'<span class="tag">75% da objetiva</span>':''}<button class="sourceBtn" data-act="originals">${I('LibraryBig',17)} Provas anteriores</button></div>
 <div class="grid">${b.ids.map(i=>{const m=M[i],n=solved(bySubject[i]),total=bySubject[i].length;return `<a class="card" href="#materia/${i}"><div class="row">${mark(i)}<h3 class="grow">${m.name}</h3>${I('ChevronRight',18)}</div><div class="row between caption"><span>${fmt(n)} resolvidas</span><span>${fmt(total)} questões</span></div>${bar(n,total)}</a>`}).join('')}</div>
 <div class="footnote">${I('Info',16)}${S.cat===0?'As 60 questões são do bloco todo. O edital não fixa a quantidade por matéria.':'É preciso acertar ao menos uma questão de cada matéria deste bloco.'}</div>`
}

const hear=(key,label='Ouvir')=>`<button class="hear row" data-act="hear" data-val="${key}" data-label="${label}" title="${label}">${I('Volume2',18)} ${label}</button>`;
function subject(){
 const i=Number(params[0]),m=M[i]; if(!m)return go('inicio');
 S.cat=cats[i];save();
 const n=readNum(items[i]),total=items[i].length,qs=bySubject[i];
 main.innerHTML=`<div class="wrap narrow page">${back()}<div class="panel summary">
 <div class="row">${mark(i)}<div><div class="over">${blocks[cats[i]].label} · Peso ${i>7?2:1}</div><h1>${m.full}</h1></div></div>
 <p>${m.qty?qcount(m.qty)+' na prova':'Parte das 60 questões específicas'} · Anexo III, p. ${m.p}</p>
 <div class="row between caption"><span id="doneCount">${n} de ${total} itens estudados</span><span id="donePct">${pct(n,total)}%</span></div>${bar(n,total)}
 <div class="row buttons">${btn('subjectQuiz','Treinar matéria','Play','primary',i)}<span class="muted">${qcount(qs.length)} de treino</span></div></div>
 <div class="row between topicHead"><h2>Bizus de prova</h2><button class="textBtn" data-act="expand">Abrir todos</button></div>
 <div class="topics">${m.groups.map(g=>{
 const done=readNum(g.items),open=(params[1]?g.key===params[1]:false),num=g.n?`<span class="num">${g.n}</span>`:'';
 const k=qs.filter(q=>q.g===g.key).length;
 return `<details class="panel topic" id="topic-${g.key}" ${open?'open':''}>
 <summary class="row">${num}<b class="grow">${g.label}</b><span class="fraction ${done===g.items.length?'all':''}" id="frac-${g.key}">${done}/${g.items.length}</span>${I('ChevronDown',19)}</summary>
 <div class="inside">${g.items.map(t=>`<article class="entry ${t.key===params[2]?'highlight':''}" id="it-${t.key}">
 <div class="row itemtitle"><h3>${i>=8?`<b>${t.n}</b> `:''}${h(t.title)}</h3></div>
 <p>${h(t.tip)}</p>
 ${i>=8?`<button class="textBtn row trainitem" data-act="itemQuiz" data-val="${t.key}">${I('Play',15)} Resolver deste item (${Math.min(10,qs.filter(q=>q.item===t.key).length)})</button>`:''}
 <div class="row between"><label class="check"><input type="checkbox" data-key="${t.key}" ${S.read[t.key]?'checked':''}>Estudado</label>${hear(t.key,'Ouvir bizu')}</div></article>`).join('')}
 <div class="minirow">${btn('groupQuiz',k===1?'Resolver questão':'Treinar tópico ('+Math.min(10,k)+')','ListChecks','soft',g.key)}</div></div></details>`
 }).join('')}</div>
 <p class="footnote">${I('Info',17)}Os títulos agrupam os itens do edital. Use os bizus para revisar e treine direto pelo tópico.</p></div>`;
 if(params[1])requestAnimationFrame(()=>document.getElementById(params[2]?'it-'+params[2]:'topic-'+params[1])?.scrollIntoView({block:'start'}))
}
function markRead(el){
 const i=Number(params[0]),key=el.dataset.key;
 if(el.checked)S.read[key]=1;else delete S.read[key];save();
 const n=readNum(items[i]),l=items[i].length;
 $('#doneCount').textContent=`${n} de ${l} itens estudados`;$('#donePct').textContent=pct(n,l)+'%';$('.summary .bar i').style.width=100*n/l+'%';
 const g=M[i].groups.find(g=>g.items.some(t=>t.key===key));const f=$('#frac-'+g.key),r=readNum(g.items);f.textContent=r+'/'+g.items.length;f.classList.toggle('all',r===g.items.length)
}
const base='https://sead.ac.gov.br/wp-content/uploads/2026/11/Edital-no-001-PCAC-Edital-de-abertura-05-11-2026.pdf';
const link=(url,title)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${title}</a>`;
function rules(){
 modal('Sobre a prova',`<div class="prose"><p><strong>Polícia Civil do Acre · S02</strong><br>Oficial Investigador de Polícia · IDECAN</p>
 <table><thead><tr><th>Bloco</th><th>Questões</th><th>Peso</th><th>Pontos</th></tr></thead><tbody>
 ${[1,2,0].map(x=>{const b=blocks[x];return `<tr><td>${b.name}</td><td>${b.qty}</td><td>${b.weight}</td><td>${b.qty*b.weight}</td></tr>`}).join('')}
 <tr><th>Total</th><th>100</th><th>—</th><th>160</th></tr></tbody></table>
 <h3>Mínimos da objetiva</h3><p>É preciso somar 80 pontos ou mais, acertar ao menos uma questão de cada disciplina básica e jurídica e obter pelo menos 2 pontos no bloco específico como um todo.</p>
 <p>A correção da redação depende também da classificação por lista e localidade, conforme o item 11.2. Atingir o mínimo da objetiva, por si só, não garante a correção.</p>
 <h3>Redação e duração</h3><p>O tempo de 5 horas inclui a objetiva, a redação e o preenchimento das folhas definitivas. A redação tem de 20 a 30 linhas e vale 40 pontos. O mínimo é 20.</p>
 <h3>Conteúdo e referências</h3><p>O programa de S02 está no Anexo III, páginas 47 a 51. As 14 matérias e os 259 itens são a organização deste caderno. O banco tem ${fmt(Q.length)} exercícios autorais, com variações de dados e de situações. Desses, ${fmt(linked.length)} usam como referência ${references.length} questões anteriores. O link na correção leva ao texto original no Qconcursos. A adaptação tem gabarito próprio.</p><p>${btn('originals','Consultar provas anteriores','LibraryBig','soft')}</p>
 <p>Considere o recorte de legislação e jurisprudência dos itens 11.5.4 a 11.5.6. A retificação de 10/12/2026 trata do cronograma e das isenções. Conferência em 15/12/2026.</p>
 <div class="links">${link(base+'#page=47','Conteúdo programático · Anexo III')}${link(base+'#page=22','Distribuição e mínimos · itens 10 e 11')}${link('https://sead.ac.gov.br/editais-pcac-policia-civil-2026/','Editais e retificações · SEAD/AC')}${link('https://legis.ac.gov.br/detalhar_constituicao','Constituição do Estado do Acre')}${link('https://legis.ac.gov.br/detalhar/674','LC 129/2004 · Polícia Civil')}${link('https://legis.ac.gov.br/detalhar/417','Lei 2.250/2009 · Carreira')}${link('https://legis.ac.gov.br/detalhar/110','LC 39/1993 · Servidores')}${link('https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14735.htm','Lei 14.735/2023 · Polícias Civis')}${link('https://www.planalto.gov.br/ccivil_03/constituicao/constituicaocompilado.htm','Constituição Federal')}${link('https://www.planalto.gov.br/ccivil_03/decreto-lei/del2848compilado.htm','Código Penal')}${link('https://www.planalto.gov.br/ccivil_03/decreto-lei/del3689compilado.htm','Código de Processo Penal')}${link('https://www.ibge.gov.br/cidades-e-estados/ac/.html','Acre · IBGE')}${link('https://estado.ac.gov.br/acre/','Acre · Governo estadual')}</div></div>`)
}
function simulation(){
 const current=S.prova&&!S.prova.complete;
 main.innerHTML=`<div class="wrap narrow page">${header('PC Acre · IDECAN','Simulado','100 questões de cinco alternativas. A correção aparece no fim.')}
 <div class="panel summary"><div class="row between"><h2>${current?'Prova em andamento':'Prova objetiva'}</h2><span class="tag">160 pontos</span></div>
 ${current?`<p>${Object.keys(S.prova.answers).length} de 100 respondidas</p>${bar(Object.keys(S.prova.answers).length,100)}`:''}
 <div class="breakdown">${[1,2,0].map(o=>{let b=blocks[o];return `<div class="row between"><b>${b.name}</b><span>${b.qty} × ${b.weight} = ${b.qty*b.weight} pontos</span></div>`}).join('')}</div>
 <p>Neste treino, as 60 específicas se dividem em 10 por matéria. O edital fixa apenas o total do bloco.</p>
 <p>Na prova real, as 5 horas incluem a redação. Aqui, o cronômetro mostra o tempo decorrido desde o início da objetiva, inclusive se sair da tela. A redação tem espaço próprio.</p>
 <div class="row buttons">${btn(current?'resume':'startExam',current?'Continuar simulado':'Iniciar simulado','Play','primary','prova')}${btn('rules','Ver critérios','Info','soft')}</div></div>
 ${S.prova?.complete?`<a class="panel row result" href="#resultado/prova"><div class="grow"><small>Último simulado</small><b>${score(S.prova).points} de 160 pontos · Ver correção</b></div>${I('ChevronRight')}</a>`:''}</div>`
}
function start(qs,label,backRoute,mode='treino'){
 if(!qs.length)return toast('Nenhuma questão selecionada.');
 const launch=()=>{stopAudio();close();S[mode]=newRun(qs,mode,label,backRoute);save();go(mode)};
 if(mode==='treino'&&S.treino&&!S.treino.complete){
 modal('Treino em andamento',`<p>Você já começou “${h(S.treino.label)}”. Se iniciar outro treino, os acertos e erros já registrados continuarão na revisão.</p><div class="buttons row">${btn('resume','Continuar anterior','Play','primary','treino')}<button class="btn soft" id="replace">Iniciar novo treino</button></div>`);
 $('#replace').onclick=launch
 }else launch()
}
const references=Object.entries(fontes),linked=Q.filter(q=>q.ref);
const bankName=r=>r.b.replace('CESPE / CEBRASPE','Cebraspe');
const org=r=>r.org.replace('Polícia Federal','PF');
const describe=r=>[org(r),bankName(r),r.y].join(' · ');
function refLine(q){
 if(!q.ref)return '';
 const ref=fontes[q.ref];
 return `<div class="source"><small>Treino autoral com base em ${h(describe(ref))}</small>${link(ref.url,'Questão original · Q'+q.ref+' ↗')}</div>`
}
const solved=list=>list.reduce((n,q)=>n+Number(!!S.hist[q.id]),0);
const makeOpts=(rows,active)=>rows.map(([id,label])=>`<option value="${h(id)}" ${String(active)===String(id)?'selected':''}>${h(label)}</option>`).join('');
function setup(pool=Q,title='Montar treino',backRoute='inicio',source='',subject='all'){
 const full=pool===Q;
 modal(title,`<div class="settings form">
 ${full?`<label for="scope">Matéria ou bloco</label><select id="scope">${makeOpts([['all','Todas as matérias'],...blocks.map((b,i)=>['b'+i,b.name+' · bloco']),...M.map(m=>[m.id,m.name])],subject)}</select>`:''}
 <label for="from">Origem das questões</label><select id="from"></select>
 <div class="twocol"><div><label for="status">Situação</label><select id="status"><option value="">Inéditas primeiro</option><option value="new">Só não resolvidas</option><option value="errors">Meus erros</option><option value="saved">Salvas</option></select></div>
 <div><label for="size">Quantidade</label><select id="size">${makeOpts([5,10,20,30,50,100].map(n=>[n,n]),S.size||10)}</select></div></div>
 <label class="check"><input id="unique" type="checkbox" ${S.unique?'checked':''}>Um exercício por modelo nesta rodada</label>
 <p id="count" role="status"></p><button class="btn primary" id="play"></button>
 <small>Exercícios autorais, com variações de dados e situações. Nos treinos com referência, a correção traz o link da questão original no Qconcursos.</small>
 </div>`);
 const scope=$('#scope'),from=$('#from'),status=$('#status'),size=$('#size'),unique=$('#unique'),play=$('#play');
 let base=[],filtered=[],limit;
 function chooseScope(){
  const k=scope?.value||'all';
  base=k==='all'?pool:pool.filter(q=>k[0]==='b'?cats[q.m]===+k.slice(1):q.m===+k);
  const prev=from.value||source,banked=base.filter(q=>q.ref);
  const groups=[['','Todas as origens'],...(banked.length?[['linked','Com prova de referência · '+fmt(banked.length)]]:[]),...Array.from(new Set(banked.map(q=>bankName(fontes[q.ref])))).sort().map(s=>['x'+s,'Banca · '+s]),...Array.from(new Set(banked.map(q=>org(fontes[q.ref])))).sort().map(s=>['y'+s,'Órgão · '+s])];
  from.innerHTML=makeOpts(groups,prev);refresh()
 }
 function refresh(){
  const st=status.value,src=from.value;
  filtered=base.filter(q=>{
   const r=fontes[q.ref];
   if(src&&(!r||!(src==='linked'||src==='x'+bankName(r)||src==='y'+org(r))))return false;
   return !st||st==='new'&&!S.hist[q.id]||st==='saved'&&S.saved[q.id]||st==='errors'&&S.hist[q.id]?.last>0
  });
  const capacity=unique.checked?new Set(filtered.map(q=>q.f||q.id)).size:filtered.length;
  limit=Math.min(capacity,+size.value);
  const sources=new Set(filtered.map(q=>q.ref).filter(Boolean)).size;
  $('#count').textContent=capacity?fmt(filtered.length)+' no filtro · '+fmt(filtered.length-solved(filtered))+' sem resposta'+(src?' · '+count(sources,'referência'):''):'Nenhuma questão nesse filtro. Altere a situação ou a origem.';
  play.disabled=!limit;play.innerHTML=I('Play',18)+' '+(limit?'Resolver '+qcount(limit):'Sem questões')
 }
 if(scope)scope.onchange=chooseScope;
 from.onchange=status.onchange=unique.onchange=size.onchange=refresh;chooseScope();
 play.onclick=()=>{
  S.size=+size.value;S.unique=unique.checked;
  const label=full?scope.selectedOptions[0].textContent:title;
  start(select(filtered,limit,S.hist,unique.checked),label,backRoute)
 }
}
function quick(){
 const pool=blocks[S.cat].ids.flatMap(i=>bySubject[i]);
 start(select(pool,10,S.hist,true),'Treino de '+blocks[S.cat].label.toLowerCase(),'inicio')
}
function originals(){
 const rows=references.map(([id,r])=>({id,r,qs:linked.filter(q=>q.ref===id)})).sort((a,b)=>b.r.y.localeCompare(a.r.y)||describe(a.r).localeCompare(describe(b.r)));
 modal('Provas anteriores',`<div class="settings"><p>${fmt(rows.length)} questões de referência no Qconcursos. Abra o original ou treine uma variação do mesmo assunto aqui.</p>
 <label for="refFilter">Filtrar por matéria</label><select id="refFilter">${makeOpts([['all','Todas as matérias'],...M.filter(m=>linked.some(q=>q.m===m.id)).map(m=>[m.id,m.name])],'all')}</select>
 ${btn('bank','Treinar pelas provas','Play','primary','linked')}<div id="refList"></div></div>`);
 const draw=()=>{const k=$('#refFilter').value;
 dlg.querySelector('[data-act="bank"]').dataset.val='linked/'+k;
 $('#refList').innerHTML=rows.map(({id,r,qs})=>{const sub=qs.filter(q=>k==='all'||q.m===+k);return !sub.length?'':`<article class="refentry"><small>${h(describe(r))}</small><strong>${h(getItem(sub[0]).title)}</strong><div class="row between">${link(r.url,'Q'+id+' ↗')}<button class="textBtn" data-act="refQuiz" data-val="${id}/${k}">Treinar (${sub.length})</button></div></article>`}).join('')};
 $('#refFilter').onchange=draw;draw()
}

function updateHist(q,id){let v=S.hist[q.id]??={n:0,ok:0};v.n++;v.last=id;v.time=Date.now();if(id===0)v.ok++}
function timer(){
 const el=$('#clock');if(!el||!run)return;
 const t=Math.max(0,Math.floor(((run.end||Date.now())-run.start)/1000));
 el.textContent=[Math.floor(t/3600),Math.floor(t%3600/60),t%60].map(v=>String(v).padStart(2,'0')).join(':')
}
function bookmark(q){return `<button data-act="bookmark" data-val="${q.id}" class="round savebtn ${S.saved[q.id]?'active':''}" aria-pressed="${!!S.saved[q.id]}" aria-label="${S.saved[q.id]?'Remover das salvas':'Salvar questão'}">${I('Bookmark',21,!!S.saved[q.id])}</button>`}
function guidePanel(q,sim,opened){
 if(sim||!S.professor||!guia(q))return '';
 return `<details class="guide" data-zone="guide" ${opened?'open':''}>
  <summary class="row between"><span class="row">${I('AudioLines',19)}O que a questão pede?</span>${I('ChevronDown',17)}</summary>
  <p>${h(guia(q))}</p>
  <div class="row guideButtons">${hear('guide','Ouvir explicação')}${hear('options','Só alternativas')}</div>
 </details>`
}
function quiz(auto=false){
 const sim=route==='prova';run=S[route];if(!run)return go(sim?'simulado':'inicio'); if(run.complete)return go('resultado/'+route);
 clearInterval(clockId);const idx=run.pos,size=run.qs.length;
 const opened=$('.guide')?.open&&$('.paper')?.dataset.qid===run.qs[idx];
 const q=byId[run.qs[idx]],answer=run.answers[q.id],reveal=answer!==undefined&&!sim,sel=answer??selected,opts=run.order[idx],right=letters[opts.indexOf(0)],last=idx===size-1;
 main.innerHTML=`<div class="wrap narrow page quiz">
 <div class="row between">${back(run.back,sim?'Sair e salvar':'Sair do treino')}${sim?`<span class="row time">${I('Clock3',17)}<b id="clock"></b></span>`:`<span class="muted sourceTag">${q.ref?'Treino · '+h(org(fontes[q.ref]))+' '+fontes[q.ref].y:'Treino autoral'}</span>`}</div>
 <div class="panel paper" data-qid="${h(q.id)}">
 <div class="row between"><div class="over">Questão ${idx+1} de ${size}</div>
 <div class="row">${sim?`<button class="textBtn row" data-act="map">${I('LayoutGrid',16)} Gabarito</button>`:''}${bookmark(q)}</div></div>
 ${bar(idx+1,size)}
 <div class="row between quizhead"><span>${M[q.m].name}${sim?' · Peso '+(q.m>7?2:1):''}</span>${hear('quiz','Ouvir')}</div>
 <div id="playingBar" hidden>
 <span class="row">${I('AudioLines',17)}<span id="speakingLabel">Enunciado</span></span>
 <button type="button" id="pauseVoice" data-act="pause" hidden>Pausar</button>
 <button type="button" id="skipVoice" data-act="skip">Ir às alternativas</button></div>
 <h1 data-zone="stem">${h(q.p)}</h1>
 ${guidePanel(q,sim,opened)}
 <div class="answers">${opts.map((v,k)=>`<button data-zone="choice${k}" data-act="answer" data-val="${v}" class="option ${reveal?v===0?'good':sel===v?'bad':'':sel===v?'chosen':''}" aria-pressed="${sel===v}" ${reveal?'disabled':''}><span>${letters[k]}</span><span class="grow">${h(q.a[v])}</span>${reveal&&v===0?I('CircleCheck'):reveal&&v===sel?I('CircleX'):''}</button>`).join('')}</div>
 ${reveal?`<div class="explain ${answer?'wrong':''}" role="status"><div class="row between"><b>${answer?'Resposta correta · '+right:'Você acertou!'} </b>${hear('feedback','Ouvir')}</div><p><b>Bizu de prova</b> · ${h(q.x)}</p>${refLine(q)}<a href="#materia/${q.m}/${q.g}/${getItem(q).key}">Revisar · ${getGroup(q).label}</a></div>`:''}
 <div class="row between bottom">
 ${btn('previous','Anterior','','plain','',idx===0)}
 ${sim||reveal?btn(last?'finish':'next',last?sim?'Entregar prova':'Ver resultado':'Próxima questão',last?'Flag':''):btn('confirm','Conferir resposta','Check','primary','',sel===null||sel===undefined)}</div>
 </div>
 ${sim?`<div class="row between below"><span>${Object.keys(run.answers).length} de 100 respondidas</span><button class="textBtn" data-act="finish">Encerrar simulado</button></div>`:''}</div>`;
 if(sim){timer();clockId=setInterval(timer,1000)}
 if(auto&&S.auto&&!reveal)readText('quiz');else if(speechKey)audioIcons();
}
function move(to){
 stopAudio();close();run.pos=to;selected=null;save();quiz(true);window.scrollTo(0,0)
}
function choose(v){
 const q=byId[run.qs[run.pos]];
 if(run.mode==='prova'){if(run.answers[q.id]===v)delete run.answers[q.id];else run.answers[q.id]=v;save()}
 else if(run.answers[q.id]===undefined)selected=v;
 quiz()
}
function check(){
 const q=byId[run.qs[run.pos]];if(run.mode==='prova'||run.answers[q.id]!==undefined||selected==null)return;
 stopAudio();run.answers[q.id]=selected;updateHist(q,selected);save();quiz();
 if(S.auto)readText('feedback');$('.explain').scrollIntoView({block:'nearest',behavior:'smooth'})
}
function answerMap(){
 modal('Cartão de respostas',`<p>${Object.keys(run.answers).length} de 100 respondidas. Selecione um número para abrir a questão.</p><div class="sheet">${run.qs.map((id,i)=>`<button data-act="jump" data-val="${i}" class="${run.answers[id]===undefined?'':'filled'} ${i===run.pos?'current':''}" aria-label="Questão ${i+1} ${run.answers[id]===undefined?'em branco':'respondida'}">${i+1}</button>`).join('')}</div><div class="row between"><small>Verde indica resposta marcada.</small>${btn('finish','Entregar prova','','primary')}</div>`)
}
function finish(confirm=false){
 if(!run||run.complete)return;
 if(run.mode==='prova'&&!confirm){const s=score(run);modal('Entregar simulado?',`<p>${s.unanswered?'Em branco, '+qcount(s.unanswered)+'. Questões em branco não pontuam.':'Todas as 100 questões estão respondidas.'} Depois de entregar, você poderá revisar a correção.</p><div class="row buttons">${btn('map','Revisar respostas','','soft')}${btn('submit','Entregar agora')}</div>`);return}
 close();stopAudio();if(run.mode==='prova')run.qs.forEach(id=>{if(run.answers[id]!==undefined)updateHist(byId[id],run.answers[id])});
 run.complete=true;run.end=Date.now();save();go('resultado/'+run.mode)
}
function correction(q,ans,order=null,i=null){
 const label=ans===0?'Correta':ans===undefined?'Em branco':'Errada';
 const option=v=>(order?letters[order.indexOf(v)]+'. ':'')+h(q.a[v]);
 return `<details class="topic panel correct"><summary class="row"><span class="grow"><small>${i==null?'':(i+1)+' · '}${M[q.m].name} · <b class="${ans===0?'green':'brown'}">${label}</b></small>${h(q.p)}</span>${I('ChevronDown',18)}</summary>
 <div class="inside"><div class="entry">${ans===undefined||ans===0?'':`<p class="brown"><b>Você marcou</b> · ${option(ans)}</p>`}<p class="green"><b>Resposta</b> · ${option(0)}</p><p><b>Bizu de prova</b> · ${h(q.x)}</p>${refLine(q)}<div class="row between"><a href="#materia/${q.m}/${q.g}/${getItem(q).key}">${getGroup(q).label}</a>${bookmark(q)}</div></div></div></details>`
}
function outcome(){
 run=S[params[0]];if(!run?.complete)return go('inicio');
 const sim=run.mode==='prova',s=score(run);
 main.innerHTML=`<div class="wrap narrow page">${back(run.back,sim?'Simulado':'Voltar')}
 <div class="panel summary">${header(sim?'Simulado · resultado':h(run.label),sim?s.points+' de 160 pontos':pct(s.correct,run.qs.length)+'% de acerto')}
 <p>${count(s.correct,'acerto')} · ${count(run.qs.length-s.correct-s.unanswered,'erro')} · ${s.unanswered} em branco</p>
 ${sim?`<div class="explain ${s.pass?'':'wrong'}"><b>${s.pass?'Mínimos da objetiva atingidos':'Mínimos da objetiva não atingidos'}</b><p>${s.points<80?'São necessários pelo menos 80 pontos. ':''}${s.missing.length?'Faltou pontuar em '+s.missing.join(', ')+'. ':''}A correção da redação depende também da classificação.</p></div>
 <details class="breakdown"><summary>Pontos por matéria</summary>${M.map((m,i)=>`<div class="row between"><span>${m.name}</span><b>${s.hit[i]*(i>7?2:1)}/${s.n[i]*(i>7?2:1)}</b></div>`).join('')}</details>`:''}
 <div class="row buttons">${s.correct<run.qs.length?btn('retry','Treinar pendências','RotateCcw'):btn('again','Repetir treino','RotateCcw')}${sim?'<a href="#redacao" class="btn soft">Praticar redação</a>':'<a class="btn soft" href="#inicio">Matérias</a>'}</div></div>
 <h2 class="topicHead">Gabarito comentado</h2>${run.qs.map((id,i)=>correction(byId[id],run.answers[id],run.order[i],i)).join('')}</div>`
}
function review(){
 const seen=Object.keys(S.hist).filter(id=>byId[id]).sort((a,b)=>S.hist[b].time-S.hist[a].time),errors=seen.filter(id=>S.hist[id].last!==0),saved=Object.keys(S.saved).filter(id=>byId[id]),n=seen.reduce((t,id)=>t+S.hist[id].n,0),ok=seen.reduce((t,id)=>t+S.hist[id].ok,0);
 const list=reviewTab==='errors'?errors:reviewTab==='saved'?saved:seen;
 main.innerHTML=`<div class="wrap narrow page">${header('Meu desempenho','Revisão')}
 <div class="panel metrics">${[[readNum(flat)+'/'+flat.length,'Itens estudados'],[n,'Respostas'],[n?pct(ok,n)+'%':'—','Acertos']].map(a=>`<div><strong>${a[0]}</strong><small>${a[1]}</small></div>`).join('')}</div>
 <div class="switch rev">${[['errors','Erros',errors],['saved','Salvas',saved],['all','Histórico',seen]].map(([key,label,arr])=>`<button data-act="revtab" data-val="${key}" aria-pressed="${reviewTab===key}">${label} (${arr.length})</button>`).join('')}</div>
 ${list.length?`<div class="row between revhead"><p>${reviewTab==='errors'?'Acerte para tirar da lista.':reviewTab==='all'?'Última resposta por questão.':'Suas questões marcadas.'}</p>${btn('revstart','Treinar lista','Play','primary',reviewTab)}</div>
 <div id="reviewRows">${list.slice(0,60).map(id=>correction(byId[id],S.hist[id]?.last)).join('')}</div>${list.length>60?'<button class="btn soft" id="more">Mostrar mais</button>':''}`:`<div class="panel empty">${I(reviewTab==='saved'?'Bookmark':'BookMarked',32)}<h2>${reviewTab==='errors'?'Nenhum erro pendente':reviewTab==='saved'?'Nenhuma questão salva':'Ainda sem respostas'}</h2><p>${reviewTab==='errors'?'As questões que você errar ficam aqui até você acertá-las.':reviewTab==='saved'?'Toque no marcador de uma questão para guardá-la aqui.':'Conclua uma questão para começar seu histórico.'}</p>${btn('quick','Começar treino','Play')}</div>`}
 <div class="footnote">${I('Info',16)}O progresso fica salvo apenas neste navegador.</div></div>`;
 const more=$('#more');let upto=60;
 if(more)more.onclick=()=>{$('#reviewRows').insertAdjacentHTML('beforeend',list.slice(upto,upto+60).map(id=>correction(byId[id],S.hist[id]?.last)).join(''));upto+=60;if(upto>=list.length)more.remove()};
 const act=$('[data-act="revstart"]');if(act)act.onclick=()=>setup(list.map(id=>byId[id]),'Revisão','revisao')
}
function essay(){
 const idx=Number.isInteger(+params[0])&&prompts[+params[0]]?+params[0]:0,[title,prompt,tags]=prompts[idx];
 main.innerHTML=`<div class="wrap narrow page">${header('Prova discursiva','Redação','20 a 30 linhas · 40 pontos · Mínimo de 20 pontos')}
 <div class="panel summary writing"><label class="over" for="theme">Tema de treino</label>
 <select id="theme">${prompts.map(([t],i)=>`<option value="${i}" ${i===idx?'selected':''}>${i+1}. ${t}</option>`).join('')}</select>
 <h2>${title}</h2><p>${prompt}</p>
 <div class="row between">${hear('essay','Ouvir proposta')}<button class="textBtn" data-act="criteria">Critérios do edital</button></div>
 <div class="writer"><textarea id="draft" placeholder="Escreva sua redação aqui…" rows="11" aria-label="Rascunho da redação" spellcheck="true" lang="pt-BR"></textarea></div>
 <div class="row between"><small id="linecount"></small>${btn('copy','Copiar','copy','plain')}</div>
 <small id="savedstatus"></small></div>
 <div class="panel summary"><h2>Revise sua redação</h2>${[...tags.split('|'),'Mantive a unidade do texto e conectei os argumentos.','Revisei pontuação, ortografia, concordância e regência.'].map((s,i)=>`<label class="check"><input type="checkbox" data-criterion="${idx}-${i}" ${S.ticks[idx+'-'+i]?'checked':''}>${s}</label>`).join('')}</div>
 <p class="footnote">${I('Info',16)}A contagem é uma estimativa com 55 caracteres por linha. Confira o tamanho na folha manuscrita. Este espaço é para autoavaliação.</p></div>`;
 const ta=$('#draft');ta.value=S.draft[idx]||'';
 $('#theme').onchange=e=>go('redacao/'+e.target.value);
 function countLines(){const str=ta.value.trimEnd(),words=str.trim()?str.trim().split(/\s+/).length:0;
 const n=str?str.split('\n').reduce((sum,l)=>sum+Math.max(1,Math.ceil([...l].length/55)),0):0;
 const label=$('#linecount');label.textContent=`≈ ${count(n,'linha')} · ${count(words,'palavra')}`;label.className=n>30?'brown':n>=20?'green':'';
 $('#savedstatus').textContent=mem?'Rascunho salvo neste navegador.':'Rascunho apenas nesta sessão.'}
 ta.oninput=()=>{S.draft[idx]=ta.value;save();countLines()};countLines()
}
function criteria(){
 modal('Critérios da redação',`<div class="prose"><p>A redação aborda os conhecimentos específicos da carreira. O tema da tela é uma proposta autoral de treino.</p><h3>Aspecto formal · 12 pontos</h3><p>Ortografia, pontuação, concordância, regência, pronomes, tempos e modos verbais. Desconto de 0,20 por erro formal.</p>
 <h3>Aspecto textual · 12 pontos</h3><p>Estrutura solicitada, unidade lógica, coerência e coesão. Desconto de 0,50 por erro textual. Os descontos ficam limitados à pontuação de cada aspecto.</p>
 <h3>Aspecto técnico · 16 pontos</h3><p>Compreensão do problema, conhecimento específico, organização dos argumentos e capacidade de apresentar solução.</p>
 <h3>Atenção ao texto definitivo</h3><p>Use caneta de corpo transparente com tinta azul ou preta e letra legível. Menos de 20 linhas, identificação indevida e fuga ao tema ou à modalidade pedida estão entre as hipóteses de nota zero. O que exceder 30 linhas será desconsiderado.</p>${link(base+'#page=26','Consultar itens 11.3 e 11.4')}</div>`)
}
const synth=window.speechSynthesis;
function voices(){return (synth?.getVoices()||[]).filter(v=>/^pt(-|_|$)/i.test(v.lang)).sort((a,b)=>rank(b)-rank(a))}
function rank(v){return (/br/i.test(v.lang)?12:0)+(/antonio|antônio|daniel|ricardo|thiago|fábio|fabio|felipe|henrique|luciano|brazil male|^male|cadu|faber/i.test(v.name)?6:0)+(/natural|premium|neural/i.test(v.name)?3:0)}
function voiceOptions(){
 const pick=$('#voice');if(!pick)return;
 pick.innerHTML=`<option value="cadu">Cadu · Português do Brasil</option><option value="device" ${S.voice==='device'?'selected':''}>Automática do aparelho</option>${voices().map(v=>`<option value="${h(v.voiceURI)}" ${v.voiceURI===S.voice?'selected':''}>${h(v.name)} (${h(v.lang)})</option>`).join('')}`
}
function settings(){
 modal('Voz e leitura',`<div class="settings">
 <label for="voice">Voz do narrador</label><select id="voice"></select>
 <div class="demo"><div class="row between"><span>Exemplo de português</span>${hear('test','Testar voz')}</div>
 <small>Ouça o enunciado e a explicação sobre “seus sessenta anos”.</small></div>
 <label for="rate">Velocidade</label><select id="rate">${[.75,.85,1,1.1,1.25,1.5,1.75,2].map(r=>`<option value="${r}" ${r===S.rate?'selected':''}>${String(r).replace('.',',')}×</option>`).join('')}</select>
 <label class="check"><input type="checkbox" id="professor" ${S.professor?'checked':''}>Modo professor nos treinos</label>
 <p>Depois do enunciado, ouça o que a questão pede antes das alternativas. O simulado continua sem pistas.</p>
 <label class="check"><input type="checkbox" id="auto" ${S.auto?'checked':''}>Ler cada questão ao abrir</label>
 <label class="check"><input type="checkbox" id="big" ${S.big?'checked':''}>Aumentar o texto</label>
 <small>O Cadu lê neste aparelho. A primeira questão carrega cerca de 43 MB. Prefira Wi-Fi. Se necessário, o app tenta a voz do sistema.</small>
 <small>${mem?'Seu progresso fica neste navegador.':'O navegador bloqueou o salvamento local.'}</small>
 ${btn('close','Concluir','Check')}</div>`);
 voiceOptions();
 $('#voice').onchange=e=>{S.voice=e.target.value;stopAudio();save()};
 $('#rate').onchange=e=>{S.rate=+e.target.value;stopAudio();save()};
 $('#professor').onchange=e=>{
  S.professor=e.target.checked;stopAudio();save();
  if(route==='treino'&&run&&!run.complete)quiz()
 };
 $('#auto').onchange=e=>{S.auto=e.target.checked;save()};
 $('#big').onchange=e=>{S.big=e.target.checked;document.documentElement.classList.toggle('big',S.big);save()}
}
synth?.addEventListener?.('voiceschanged',voiceOptions);
let engine=null,ctx=null,output=null,trial=null,prep='',pending=[],startedAt=0,ready=false,watchdog;
let zone='',cues=[],ticker,deviceTimer,activeUtterance,paused=false;
function focusVoice(next){
 zone=next;
 const box=$('.guide');
 if(next==='guide'&&box)box.open=true;
 $$('.speaking').forEach(el=>el.classList.remove('speaking'));
 if(!next)return;
 const el=$('[data-zone="'+next+'"]');
 if(el)el.classList.add('speaking');
 const label=$('#speakingLabel');
 if(label)label.textContent=next==='stem'?'Enunciado':next==='guide'?'Explicação':'Alternativa '+letters[+next.slice(6)]
}
function audioIcons(){
 $$('[data-act="hear"]').forEach(b=>{const on=b.dataset.val===speechKey||b.dataset.val==='quiz'&&['options','guide'].includes(speechKey);
 b.innerHTML=I(on?'stop':'Volume2',18,on)+' '+(on?prep||'Parar':b.dataset.label);b.classList.toggle('playing',on);b.setAttribute('aria-pressed',String(on))});
 const bar=$('#playingBar');
 if(!bar)return;
 bar.hidden=!['quiz','guide','options'].includes(speechKey);
 if(bar.hidden)return;
 const pause=$('#pauseVoice');
 pause.hidden=!zone||!pending.length;
 pause.innerHTML=I(paused?'Play':'Pause',15)+' '+(paused?'Continuar':'Pausar');
 $('#skipVoice').hidden=speechKey!=='quiz'||zone.startsWith('choice');
 if(zone)focusVoice(zone);
 else $('#speakingLabel').textContent=prep||'Preparando a voz…'
}
function stopAudio(){
 ++serial;speechKey='';prep='';clearTimeout(watchdog);clearTimeout(deviceTimer);clearInterval(ticker);cues=[];paused=false;
 if(trial){trial.pause();trial=null}
 for(const source of pending){source.onended=null;try{source.stop()}catch{}}
 pending=[];startedAt=0;engine?.postMessage({id:serial});synth?.cancel();activeUtterance=null;
 focusVoice('');audioIcons()
}
function done(id){if(id===serial)stopAudio()}
async function pauseVoice(){
 if(!ctx||!pending.length)return;
 const id=serial;
 try{
  if(ctx.state==='running')await ctx.suspend();else await ctx.resume();
  if(id===serial){paused=ctx.state==='suspended';audioIcons()}
 }catch{toast('Não foi possível pausar a leitura neste navegador.')}
}
function readText(key){
 const same=speechKey===key||key==='quiz'&&['guide','options'].includes(speechKey);stopAudio();if(same)return;
 const q=run&&byId[run.qs[run.pos]],opts=q&&run.order[run.pos];let parts=[];
 if(key==='test')parts=exemplo(byId['0q9']);
 else if(['quiz','guide','options'].includes(key)&&q)parts=leitura(q,opts,run.mode,S.professor,key);
 else if(key==='feedback'&&q&&run.mode==='treino'&&run.answers[q.id]!==undefined)parts=[...(run.answers[q.id]===0?['Você acertou.']:[]),'A resposta certa é a letra '+letters[opts.indexOf(0)]+'.','Bizu de prova.',q.x].map(t=>trecho(t));
 else if(key==='essay')parts=prompts[Number(params[0])||0]?.slice(0,2).map(t=>trecho(t))||[];
 else {const t=flat.find(v=>v.key===key);if(t)parts=[trecho(t.title),trecho(t.tip)]}
 if(!parts.length)return;
 speechKey=key;audioIcons();const id=serial;
 if(S.voice&&S.voice!=='cadu'&&(S.voice==='device'||voices().some(v=>v.voiceURI===S.voice)))return nativeVoice(id,parts);
 if(key==='test'){
  trial=new Audio(new URL('./voz/teste.mp3?v=5',import.meta.url));trial.playbackRate=S.rate;trial.preservesPitch=true;
  trial.onended=()=>done(id);trial.play().catch(()=>{if(id===serial)neural(id,parts)});return
 }
 neural(id,parts)
}
// Atenua o grave profundo e destaca as consoantes nos alto-falantes de celular.
function canalDeVoz(context){
 const hp=context.createBiquadFilter(),presence=context.createBiquadFilter(),comp=context.createDynamicsCompressor();
 hp.type='highpass';hp.frequency.value=75;hp.Q.value=.71;
 presence.type='peaking';presence.frequency.value=3000;presence.Q.value=.9;presence.gain.value=1.8;
 comp.threshold.value=-17;comp.knee.value=11;comp.ratio.value=2.4;comp.attack.value=.006;comp.release.value=.16;
 const volume=context.createGain();volume.gain.value=1.14;
 hp.connect(presence).connect(comp).connect(volume).connect(context.destination);
 return hp
}
function syncZone(){
 while(cues.length&&cues[0].at<=ctx.currentTime){
  const n=cues.shift().zone;
  if(n&&zone!==n){zone=n;audioIcons()}
 }
}
let currentParts=[];
async function neural(id,parts){
 currentParts=parts;
 try{
  ctx??=new (window.AudioContext||window.webkitAudioContext)();
  if(ctx.state!=='running')await ctx.resume();
  if(serial!==id)return;
  output??=canalDeVoz(ctx);
  prep=ready?'Gerando…':'Carregando…';audioIcons();
  if(!engine){
   engine=new Worker(new URL('./voz/leitor.js?v=5',import.meta.url));
   engine.onerror=e=>{e.preventDefault();if(speechKey)failover(serial,e.message);else{engine?.terminate();engine=null;ready=false}};
   engine.onmessage=({data:d})=>{
    if(d.state==='ready'){ready=true;return}
    if(d.state==='stage'){
     if(prep){prep=d.number===4?'Preparando…':'Voz '+d.number+'/4';audioIcons()}
     return
    }
    if(d.id!==serial||!speechKey)return;
    if(d.error)return failover(d.id,d.error);
    if(prep){clearTimeout(watchdog);prep='';audioIcons();ticker=setInterval(syncZone,65)}
    const source=ctx.createBufferSource(),buffer=ctx.createBuffer(1,d.samples.length,22050);
    buffer.copyToChannel(d.samples,0);source.buffer=buffer;source.connect(output);
    const begin=Math.max(startedAt,ctx.currentTime+.018);
    startedAt=begin+buffer.duration+d.delay;
    if(d.zone&&speechKey!=='test')cues.push({zone:d.zone,at:begin});
    pending.push(source);
    source.onended=()=>{pending=pending.filter(v=>v!==source);if(d.final)done(d.id)};
    source.start(begin)
   }
  }
  engine.postMessage({id,parts,rate:S.rate});
  watchdog=setTimeout(()=>failover(id,'Tempo de carregamento excedido'),90000)
 }catch(e){failover(id,e.message)}
}
function failover(id,err){
 if(serial!==id||!speechKey)return;
 console.warn('Voz local indisponível',err);
 engine?.terminate();engine=null;ready=false;
 const key=speechKey;stopAudio();speechKey=key;audioIcons();
 toast('Cadu indisponível aqui. Tentando a voz do aparelho.');
 nativeVoice(serial,currentParts)
}
function nativeVoice(id,parts){
 if(!synth||!window.SpeechSynthesisUtterance)return audioError();
 const vv=voices(),v=vv.find(v=>v.voiceURI===S.voice)||vv[0];
 const chunks=parts.flatMap(part=>{
  const lines=textoFalado(part.text).split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú])/);
  return lines.map((line,i)=>({...part,text:line,gap:i===lines.length-1?part.gap:.24}))
 });
 function next(){
  if(serial!==id)return;
  if(!chunks.length)return done(id);
  const part=chunks.shift();
  const utter=activeUtterance=new SpeechSynthesisUtterance(part.text);utter.lang=v?.lang||'pt-BR';if(v)utter.voice=v;
  utter.rate=S.rate*(part.zone==='guide'?.92:.96);
  utter.onstart=()=>{if(id===serial&&speechKey!=='test'){zone=part.zone;audioIcons()}};
  utter.onend=()=>{if(id===serial)deviceTimer=setTimeout(next,part.gap*1000/Math.sqrt(S.rate))};
  utter.onerror=e=>{if(id===serial&&e.error!=='canceled'&&e.error!=='interrupted')audioError()};
  try{synth.speak(utter)}catch{audioError()}
 }
 next()
}
function audioError(){stopAudio();const msg='Não foi possível reproduzir. Confira a conexão ou escolha outra voz em português.';if(dlg.open&&$('.demo small'))$('.demo small').textContent=msg;else toast(msg)}

function render(){
 stopAudio();clearInterval(clockId);close();selected=null;run=null;
 const hash=location.hash.slice(1).split('/');route=hash.shift()||'inicio';params=hash;
 tabs();document.documentElement.classList.toggle('big',S.big);
 switch(route){
  case 'materia':subject();break;
  case 'simulado':simulation();break;
  case 'revisao':review();break;
  case 'redacao':essay();break;
  case 'treino':case 'prova':quiz(true);break;
  case 'resultado':outcome();break;
  default:home()
 }
 document.title=(main.querySelector('h1')?.textContent?.slice(0,60)||'Oficial Investigador')+' · Missão PC Acre';main.focus({preventScroll:true});window.scrollTo(0,0)
}
dlg.addEventListener('close',()=>{if(speechKey==='test')stopAudio()});
dlg.addEventListener('click',e=>{if(e.target===dlg&&e.clientX!==0){const box=dlg.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)close()}});
$('#settings').onclick=()=>{stopAudio();settings()};
document.addEventListener('change',e=>{
 const x=e.target;if(x.matches('[data-key]'))markRead(x);
 if(x.matches('[data-criterion]')){S.ticks[x.dataset.criterion]=x.checked;save()}
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-act]');if(!b||b.disabled)return;
 const a=b.dataset.act,v=b.dataset.val||'';
 switch(a){
 case 'close':close();break;
 case 'rules':rules();break;
 case 'cat':S.cat=+v;save();$('#search').value='';catalog();break;
 case 'quick':quick();break;
 case 'bank':{const [src,scope]=v.split('/');setup(Q,'Montar treino','inicio',src,scope||'all');break}
 case 'originals':originals();break;
 case 'settings':stopAudio();settings();break;
 case 'refQuiz':{const [id,k]=v.split('/');const pool=linked.filter(q=>q.ref===id&&(k==='all'||q.m===+k));start(select(pool,pool.length,S.hist),'Treino · Q'+id,'inicio');break}
 case 'itemQuiz':{const qs=Q.filter(q=>q.item===v);start(select(qs,10,S.hist),'Treino por item','materia/'+params[0]+'/'+qs[0].g+'/'+v);break}
 case 'resume':close();go(v);break;
 case 'expand':{const open=$$('.topic').some(e=>!e.open);$$('.topic').forEach(e=>e.open=open);b.textContent=open?'Fechar todos':'Abrir todos';break}
 case 'subjectQuiz':setup(bySubject[+v],M[+v].name,'materia/'+v);break;
 case 'groupQuiz':{const qs=Q.filter(q=>q.g===v);start(select(qs,10,S.hist),getGroup(qs[0]).label,'materia/'+params[0]+'/'+v);break}
 case 'answer':choose(+v);audioIcons();break;
 case 'confirm':check();break;
 case 'next':move(run.pos+1);break;
 case 'previous':move(run.pos-1);break;
 case 'jump':move(+v);break;
 case 'map':answerMap();break;
 case 'startExam':start(examQuestions(S.hist),'Simulado','simulado','prova');break;
 case 'finish':finish();break;
 case 'submit':finish(true);break;
 case 'retry':case 'again':start(run.qs.filter(id=>a==='again'||run.answers[id]!==0).map(id=>byId[id]),a==='again'?'Repetição':'Pendências',run.back);break;
 case 'revtab':reviewTab=v;review();break;
 case 'bookmark':{
  if(S.saved[v])delete S.saved[v];else S.saved[v]=1;save();
  if(route==='revisao'&&reviewTab==='saved')review();else b.outerHTML=bookmark(byId[v]);
  toast(S.saved[v]?'Questão salva na revisão.':'Questão removida das salvas.');break}
 case 'criteria':criteria();break;
 case 'hear':readText(v);break;
 case 'pause':pauseVoice();break;
 case 'skip':readText('options');break;
 case 'copy':{const ta=$('#draft');if(!ta.value.trim())return toast('Escreva o rascunho antes de copiar.');
 try{await navigator.clipboard.writeText(ta.value);toast('Texto copiado.')}catch{ta.select();toast(document.execCommand('copy')?'Texto copiado.':'Texto selecionado. Use Copiar no navegador.')}break}
 }
});
window.addEventListener('hashchange',render);
window.addEventListener('pagehide',()=>{stopAudio();save()});
render();

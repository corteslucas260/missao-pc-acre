import {orientacoes} from './guias.mjs';
export const guia=q=>orientacoes[q.id]??orientacoes[q.f];
const letters='ABCDE';
export const trecho=(text,zone='',gap=.36)=>({text,zone,gap});

// A ordem da leitura é a da rodada em tela. Não se consulta o gabarito aqui.
export function leitura(q,order,modo='treino',professor=true,parte='quiz'){
 const dicas=modo==='treino'&&professor;
 const guiaAtual=dicas&&guia(q);
 if(parte==='guide')return guiaAtual?[trecho(guiaAtual,'guide')]:[];
 const planos=parte==='options'?[]:[trecho(q.p,'stem',.80)];
 if(guiaAtual&&parte!=='options')planos.push(trecho(guiaAtual,'guide',1.03));
 for(const [i,v] of order.entries()){
  const z='choice'+i;
  planos.push(trecho('Alternativa '+letters[i]+'.',z,.16),trecho(q.a[v],z,.66));
 }
 return planos;
}
export function exemplo(q){return leitura(q,[0,1,2,3,4]).slice(0,2)}
const nomes={
 CPP:'Código de Processo Penal',CP:'Código Penal',CPF:'cê pê éfe',PL:'patrimônio líquido',CF:'Constituição Federal',LC:'Lei Complementar',TI:'tê i',SIGAD:'sigád',RESEX:'reséx',PCAC:'Polícia Civil do Acre',URL:'u érre éle',USB:'u ésse bê',IP:'i pê',UTC:'u tê cê',PDF:'pê dê éfe',SQL:'ésse quê éle',LGPD:'éle gê pê dê',PA:'progressão aritmética',PG:'progressão geométrica',IDECAN:'idecã',TJ:'tê jota',Q1:'primeiro quartil',Q2:'segundo quartil',Q3:'terceiro quartil',HTTPS:'agá tê tê pê ésse',DNS:'dê êne ésse',CSV:'cê ésse vê',TED:'téd',XLSX:'xis éle ésse xis',HTTP:'agá tê tê pê',ID:'i dê',SNMP:'ésse êne eme pê',DHCP:'dê agá cê pê',SMTP:'ésse eme tê pê',NTP:'êne tê pê',PDCA:'pê dê cê á',IA:'i á',PNG:'pê êne gê',XML:'xis eme éle',JSON:'jêisson',TLS:'tê éle ésse',CLT:'cê éle tê',IMAP:'aimép',NOBRADE:'nobrádi',SELECT:'seléct',FROM:'frôm',WHERE:'uérr',qtd:'quantidade',LAN:'lãn',WAN:'uãn',PAN:'pãn',ZIP:'zípi',km:'quilômetros',cm:'centímetros'
};
const alfabeto='á bê cê dê ê éfe gê agá i jota cá éle eme êne ó pê quê érre ésse tê u vê dáblio xis ípsilon zê'.split(' ');
const letra=c=>alfabeto[c.toUpperCase().charCodeAt(0)-65];
const soletrar=s=>[...s].map(letra).join(', ');
const romanos={I:'um',II:'dois',III:'três',IV:'quatro',V:'cinco',LXXIII:'setenta e três',LXXII:'setenta e dois'};
const siglas=new RegExp('\\b('+Object.keys(nomes).join('|')+')\\b','g');
const sinais={'×':'vezes','÷':'dividido por','−':'menos','→':'implica','¬':'não','∧':'e','∨':'ou','·':',','=':'igual a','%':'por cento','+':'mais','§':'parágrafo','>':'maior que','<':'menor que','…':'.','²':'ao quadrado','*':'asterisco','_':'lacuna'};
const crases=new Set(['A servidora retornou à unidade de origem.','Começou à trabalhar cedo.','Entregou o ofício à ele.','Viajou à pé.','A reunião ocorrerá de segunda à sexta.','A comissão voltou à tarde.','Começou à revisar.','Saiu à pé.','Entregou à ela.','Falou à todos.']);
const virgulas=new Set(['Lucas, confira os dados do relatório.','Lucas confira, os dados do relatório.','Os dados, foram conferidos.','A equipe do setor, chegou cedo.','Ela examinou, os papéis.']);
// Mesma preparação com a voz do celular e no gerador de fonemas do Cadu.
export function textoFalado(text){
 let s=text;
 if(/^(Alternativa |A resposta certa é a letra )[A-E]\.$/.test(s))return s.slice(0,-2)+letra(s.at(-2))+'.';
 if(crases.has(s))s+=' Acento grave antes de '+s.split(' à ')[1].split(/[ .]/)[0]+'.';
 if(virgulas.has(s))s=s.replace(',',', vírgula,');
 if(s==='cora_ão')return 'cê, ó, érre, á, lacuna, á com til, ó.';
 if(/^[a-z]+_[a-zã]+(,|$)/i.test(s)){
  s=s.replace(/^([a-z]+)_([a-zã]+)/i,(_,a,b)=>soletrar(a)+', lacuna, '+soletrar(b.replace('ã','a'))+(b.includes('ã')?', com til no á':''));
 }
 if(s.startsWith('Associe as duas descrições')){
  s=s.replace(' I. ',' Primeira descrição. ').replace(' II. ',' Segunda descrição. ');
 }
 s=s.replace(/^Em “([^”]{9,})”, (que |qual |a que |o que )/i,(_,frase,cmd)=>'Ouça a frase. '+frase+'. '+cmd[0].toUpperCase()+cmd.slice(1))
   .replaceAll('letras R','letras érre').replaceAll('letra x','letra xis')
   .replace(/(art\. 1º), I, c,/g,'$1, inciso um, alínea cê,')
   .replace(/\b(inciso|Anexo) (LXXIII|LXXII|IV|III|II|V|I)\b/g,(_,w,r)=>w+' '+romanos[r])
   .replace(/(\dº?), (LXXIII|LXXII|IV|III|II|V|I),/g,(_,n,r)=>n+', inciso '+romanos[r]+',')
   .replace(/\barts?\./gi,a=>a.length===5?'artigos':'artigo')
   .replace(/(\d+(?:\.\d{3})?)\/((?:19|20)\d{2})\b/g,'$1 de $2')
   .replace(/\b(\d+)\/(\d+)\b/g,'$1 sobre $2')
   .replace(/R\$\s*([\d.]+)\s+mil\b/g,'$1 mil reais')
   .replace(/“0012”/g,'zero zero um dois').replace(/“12”/g,'doze')
   .replace(/(código )([A-HR]{4,})\b/g,(_,a,b)=>a+soletrar(b))
   .replace(/(\d+)x\b/g,'$1 xis').replace(/× n ÷/g,'× êne ÷')
   .replaceAll('∃x',' existe xis tal que ').replaceAll('∀x',' para todo xis ')
   .replaceAll('P(x)',' pê de xis ').replaceAll('Q(x)',' quê de xis ')
   .replace(/\b([xyXY])\b/g,c=>letra(c))
   .replace(/\b(\d) cm\b/g,(_,n)=>n==='1'?'1 centímetro':n+' centímetros')
   .replace(/\b1 km\b/g,'1 quilômetro')
   .replace(siglas,k=>nomes[k])
   .replace(/([A-F])–([A-F])/g,(_,a,b)=>letra(a)+' e '+letra(b))
   .replace(/(\d)\*(?=\$?[A-Z])/g,'$1 vezes ')
   .replace(/([A-H]\d+):(?=[A-H]\d+)/g,'$1 até ')
   .replace(/(\$?)([A-H])(\$?)(\d+)/g,(_,col,c,lin,n)=>(col?' coluna fixa ':' ')+letra(c)+(lin?' linha fixa ':' ')+n)
   .replaceAll(' / ',', depois, ').replaceAll(' — ','. ')
   .replace(/\b([B-D])\b/g,c=>letra(c))
   .replace(/\b(lote|conjunto|de|lista|ponto) A\b/g,'$1 á')
   .replace(/“([^”]+)”/g,(_,x)=>x==='a'?'á':x)
   .replace(/nº/g,'número').replace(/[×÷−→¬∧∨·=%+§><…²*_]/g,c=>' '+sinais[c]+' ')
   .replace(/\s+/g,' ').replace(/ ([,.?!])/g,'$1').trim();
 return /[.?!]$/.test(s)?s:s+'.';
}


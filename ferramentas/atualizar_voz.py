from piper_tts import PiperVoice,SynthesisConfig
from num2words import num2words
import subprocess,json,base64,re,wave,os,functools,gzip
from pathlib import Path
import tempfile,shutil,numpy as np
root=Path(__file__).resolve().parent.parent
D=str(root)
V=D+'/voz/'
tmp=tempfile.TemporaryDirectory()
model=Path(tmp.name)/'cadu.onnx'
size,packed,spans=json.loads((root/'voz/indice.json').read_text())
data=b''.join((root/f'voz/cadu-{i}.bin').read_bytes() for i in range(4))
assert len(data)==packed
p=0
with model.open('wb') as f:
 for gap,n in spans:
  f.write(data[p:p+gap]);p+=gap
  f.write(np.frombuffer(data,dtype='<f2',offset=p,count=n).astype('<f4').tobytes());p+=2*n
 f.write(data[p:])
assert model.stat().st_size==size
shutil.copy(root/'ferramentas/cadu.onnx.json',str(model)+'.json')
v=PiperVoice.load(str(model))
os.chdir(tmp.name)
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {subjects,questions} from './programa.mjs';import {extra} from './banco.mjs';import {prompts} from './extras.mjs';console.log(JSON.stringify([...questions,...extra].flatMap(q=>[q.p,...q.a,q.x]).concat(subjects.flatMap(m=>m.groups.flatMap(g=>g.items.flatMap(t=>[t.title,t.tip]))),prompts.flatMap(p=>p.slice(0,2)))));"""],cwd=D))
test='Ouça com atenção. A equipe recebeu cinco relatórios e revisou três. Quantos ainda faltam revisar?'
starter=['Você acertou.','Bizu de prova.',test]+[s+c+'.' for s in ('Alternativa ','A resposta certa é a letra ') for c in 'ABCDE']
data=list(dict.fromkeys(starter+data))
@functools.lru_cache(None)
def num(s):
 try:return num2words(int(s.replace('.','')),lang='pt_BR')
 except:return s
def reais(m):
 v=m[1].replace('.','').split(',');n=int(v[0]);cents=int(v[1].ljust(2,'0')) if len(v)>1 else 0
 return num(v[0])+(' real' if n==1 else ' reais')+(' e '+num(str(cents))+(' centavo' if cents==1 else ' centavos') if cents else '')
def number(m):
 seg=m[0].split(',')
 return num(seg[0]) if len(seg)==1 else num(seg[0])+' vírgula '+(' '.join(num(c) for c in seg[1]) if seg[1].startswith('0') or len(seg[1])>2 else num(seg[1]))
def hora(m):
 h=int(m[1]);minute=int(m[2])
 return ('uma' if h==1 else 'duas' if h==2 else num(m[1]))+(' hora' if h==1 else ' horas')+(' e '+num(m[2])+(' minuto' if minute==1 else ' minutos') if minute else '')
siglas={'CPP':'Código de Processo Penal','CP':'Código Penal','CPF':'cê pê éfe','PL':'patrimônio líquido','CF':'Constituição Federal','LC':'Lei Complementar','TI':'tê i','SIGAD':'sigád','RESEX':'reséx','PCAC':'Polícia Civil do Acre','URL':'u érre éle','USB':'u ésse bê','IP':'i pê','UTC':'u tê cê','PDF':'pê dê éfe','SQL':'ésse quê éle','LGPD':'éle gê pê dê','PA':'progressão aritmética','PG':'progressão geométrica','IDECAN':'idecã','TJ':'tê jota','Q1':'primeiro quartil','Q2':'segundo quartil','Q3':'terceiro quartil','HTTPS':'agá tê tê pê ésse','DNS':'dê êne ésse','CSV':'cê ésse vê','TED':'téd','XLSX':'xis éle ésse xis'}
abc=dict(zip('ABCDEFGH',('á','bê','cê','dê','e','éfe','gê','agá')))
def fix(s):
 if s in starter and re.search('[ABCDE][.]$',s):return s[:-2]+abc[s[-2]]+'.'
 s=s.replace(' II. ',' Segundo caso. ').replace(' I. ',' Primeiro caso. ')
 s=re.sub(r'\b('+'|'.join(siglas)+r')\b',lambda m:siglas[m[0]],s)
 s=re.sub(r'(\d{1,2})h(\d{2})',hora,s)
 s=re.sub(r'R\$\s?(\d+(?:\.\d{3})*(?:,\d+)?)',reais,s)
 s=re.sub(r'\b(arts?)\.',lambda m:'artigos' if m[1].lower()=='arts' else 'artigo',s,flags=re.I)
 s=re.sub(r'(\d{1,2}\.\d{3})/(\d{4})',r'\1 de \2',s)
 s=re.sub(r'\b(\d{1,2})º',lambda m:num2words(int(m[1]),lang='pt_BR',to='ordinal'),s)
 s=re.sub(r'\b(\d+)/(\d+)\b',r'\1 sobre \2',s)
 s=re.sub(r'(\$?)([A-H])(\$?)(\d+)',lambda m:(' coluna fixa ' if m[1] else ' ')+abc[m[2]]+(' linha fixa ' if m[3] else ' ')+m[4],s)
 s=re.sub(r'\d+(?:\.\d{3})*(?:,\d+)?',number,s)
 for a,b in [('×',' vezes '),('÷',' dividido por '),('−',' menos '),('→',' implica '),('¬',' não '),('∃x',' existe xis tal que '),('∀x',' para todo xis '),('P(x)',' pê de xis '),('Q(x)',' quê de xis '),('∧',' e '),('∨',' ou '),(' / ','. e '),('·',', '),('=',' igual a '),('%',' por cento '),('+',' mais '),('§',' parágrafo '),('>',' maior que '),('<',' menor que '),('“',''),('”',''),('…','.'),('²',' ao quadrado '),('nº','número'),('º',' graus '),('*',' asterisco '),('_',' lacuna ')]:s=s.replace(a,b)
 s=re.sub(r'\s+([,.?!])',r'\1',' '.join(s.split()))
 return s if s.endswith(('.','!','?')) else s+'.'
def build(s):
 out=[]
 for ph in v.phonemize(fix(s)):
  while len(ph)>165:
   i=max([i+1 for i in range(88,162) if ph[i] in (',',';','?')]+[0]) or max([i+1 for i in range(95,162) if ph[i]==' ']+[0]) or 150
   out.append(v.phonemes_to_ids(ph[:i]));ph=ph[i:]
  if ph:out.append(v.phonemes_to_ids(ph))
 return [base64.b64encode(bytes(seg)).decode() for seg in out]
out={t:build(t) for t in data}
assert all(out.values())
raw=json.dumps(out,separators=(',',':'),ensure_ascii=False).encode()
open(V+'falas.bin','wb').write(gzip.compress(raw,6))
print(len(data),len(raw),os.path.getsize(V+'falas.bin'),flush=True)
with wave.open('teste.wav','wb') as f:
 f.setparams((1,2,22050,0,'NONE','NONE'))
 for chunk in v.synthesize(test,SynthesisConfig(length_scale=1.025,noise_scale=.46,noise_w_scale=.31)):
  f.writeframes(chunk.audio_int16_bytes);f.writeframes(bytes(9000))
subprocess.run(['ffmpeg','-loglevel','error','-y','-i','teste.wav','-b:a','96k',V+'teste.mp3'],check=True)

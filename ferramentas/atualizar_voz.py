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
falas,demo=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {Q,byId,flat} from './core.mjs';
import {prompts} from './extras.mjs';
import {guia,exemplo,textoFalado} from './narracao.mjs';
const texts=['Você acertou.','Bizu de prova.',...Array.from('ABCDE').flatMap(c=>['Alternativa '+c+'.','A resposta certa é a letra '+c+'.']),
 ...Q.flatMap(q=>[q.p,...q.a,q.x,guia(q)]),...flat.flatMap(t=>[t.title,t.tip]),...prompts.flatMap(p=>p.slice(0,2))];
const pairs=Array.from(new Set(texts.filter(Boolean)), t=>[t,textoFalado(t)]);
console.log(JSON.stringify([Object.fromEntries(pairs),exemplo(byId['0q9'])]));
"""],cwd=D))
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

def fix(s):
 s=re.sub(r'\b(\d{1,2})h(\d{2})',hora,s)
 s=re.sub(r'\b(\d{1,2})h\b',r'\1 horas',s)
 s=re.sub(r'R\$\s?(\d+(?:\.\d{3})*(?:,\d+)?)',reais,s)
 s=re.sub(r'\b(\d{1,2})º',lambda m:num2words(int(m[1]),lang='pt_BR',to='ordinal'),s)
 s=re.sub(r'\d+(?:\.\d{3})*(?:,\d+)?',number,s)
 s=re.sub(r'\b(um|dois) (?=(?:fichas?|linhas?|horas?|páginas?|pessoas?|vezes|notas?|pastas?|medições|ocorrências|posições|chaves?|colunas?|listas?|amostras?|contas?|caixas?|unidades?|prateleiras?)\b)',lambda m:'uma ' if m[1]=='um' else 'duas ',s)
 return s.replace('º',' graus ')

def build(s):
 out=[]
 for ph in v.phonemize(fix(s)):
  # Prefira pausas de oração e nunca separe uma palavra no meio.
  while len(ph)>182:
   i=max([i+1 for i in range(68,154) if ph[i] in (',',';','?',':')]+[0])
   if not i:i=max([i+1 for i in range(72,156) if ph[i]==' ']+[0])
   if not i:break
   out.append(v.phonemes_to_ids(ph[:i]))
   ph=ph[i:]
  if ph:out.append(v.phonemes_to_ids(ph))
 return [base64.b64encode(bytes(seg)).decode() for seg in out]

out={t:build(s) for t,s in falas.items()}
assert all(out.values())
raw=json.dumps(out,separators=(',',':'),ensure_ascii=False).encode()
open(V+'falas.bin','wb').write(gzip.compress(raw,6,mtime=0))
print(len(out),len(raw),os.path.getsize(V+'falas.bin'),flush=True)
# Amostra breve com o próprio roteiro do caderno, sem consumir dados do modelo no celular.
with wave.open('teste.wav','wb') as f:
 f.setparams((1,2,22050,0,'NONE','NONE'))
 for part in demo:
  print(fix(falas[part['text']]),flush=True)
  cfg=SynthesisConfig(length_scale=1.085 if part['zone']=='guide' else 1.065,noise_scale=.505,noise_w_scale=.295)
  chunks=out[part['text']]
  for i,b in enumerate(chunks):
   audio=v.phoneme_ids_to_audio(list(base64.b64decode(b)),cfg)
   audio=audio.astype('float32').flatten()
   audio*=min(30,.91/max(.01,float(np.max(abs(audio)))))
   f.writeframes((audio*32767).astype('<i2').tobytes())
   gap=(part['gap'] if i+1==len(chunks) else .24) if part!=demo[-1] or i+1<len(chunks) else .18
   f.writeframes(bytes(int(22050*gap)*2))
subprocess.run(['ffmpeg','-loglevel','error','-y','-i','teste.wav','-af',
 'highpass=f=75,equalizer=f=3000:width_type=q:w=0.9:g=1.8,loudnorm=I=-16:TP=-1.8:LRA=8',
 '-ar','44100','-b:a','96k',V+'teste.mp3'],check=True)

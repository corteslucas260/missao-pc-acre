/* Cadu · síntese local em um worker. Nenhum texto é enviado a um servidor. */
importScripts('./ort.wasm.min.js');
ort.env.wasm.wasmPaths=new URL('./',self.location.href).href;
ort.env.wasm.proxy=false;
ort.env.wasm.numThreads=1;
ort.env.logLevel='error';
let generation=0,loaded,session,dictionary;
async function asset(name){
 const res=await fetch(name,{cache:'force-cache'});
 if(!res.ok)throw Error(name+' '+res.status);
 return res;
}
// O download traz os pesos em meia precisão. O runtime recebe o grafo float32 restaurado.
function unpack(bytes,[size,packed,ranges]){
 if(bytes.length!==packed)throw Error('Modelo incompleto');
 const out=new Uint8Array(size),view=new DataView(out.buffer);
 const table=new Float32Array(65536);
 for(let i=0;i<65536;i++){
  const sign=i&32768?-1:1,exp=(i>>10)&31,m=i&1023;
  table[i]=sign*(exp?1+m/1024:m/1024)*2**((exp||1)-15);
 }
 let a=0,b=0;
 for(const [skip,n] of ranges){
  out.set(bytes.subarray(a,a+skip),b);a+=skip;b+=skip;
  for(let j=0;j<n;j++,a+=2,b+=4)view.setFloat32(b,table[bytes[a]|(bytes[a+1]<<8)],true);
 }
 out.set(bytes.subarray(a),b);
 return out;
}
async function init(){
 const dict=(async()=>{
  const r=await asset('falas.bin?v=5');
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
 })();
 const index=await (await asset('indice.json')).json();
 let n=0;
 const parts=await Promise.all([0,1,2,3].map(async i=>{
  const a=await (await asset('cadu-'+i+'.bin')).arrayBuffer();
  postMessage({state:'stage',number:++n});return a
 }));
 const bytes=unpack(new Uint8Array(await new Blob(parts).arrayBuffer()),index);parts.length=0;
 [session,dictionary]=await Promise.all([ort.InferenceSession.create(bytes,{executionProviders:['wasm'],graphOptimizationLevel:'all',enableCpuMemArena:false}),dict]);
 postMessage({state:'ready'})
}
const cached=new Map();
async function segment(encoded,remember,rate,zone){
 const length=(zone==='guide'?1.085:1.065)/rate;
 const key=length+":"+encoded;
 if(cached.has(key))return cached.get(key).slice();
 const ids=BigInt64Array.from(atob(encoded),c=>BigInt(c.charCodeAt(0)));
 const feeds={input:new ort.Tensor('int64',ids,[1,ids.length]),input_lengths:new ort.Tensor('int64',BigInt64Array.of(BigInt(ids.length)),[1]),scales:new ort.Tensor('float32',Float32Array.of(.505,length,.295),[3])};
 const result=await session.run(feeds),pcm=Object.values(result)[0].data.slice();
 let peak=.008;
 for(const f of pcm)peak=Math.max(peak,Math.abs(f));
 const gain=Math.min(30,.91/peak);
 for(let i=0;i<pcm.length;i++)pcm[i]*=gain;
 if(remember)cached.set(key,pcm.slice());
 return pcm
}
onmessage=async({data})=>{
 const {id,parts,rate=1}=data;generation=id;
 if(!parts)return;
 try{
  await(loaded??=init());
  for(let i=0;i<parts.length;i++){
   // Uma página ainda aberta na versão anterior envia trechos como strings.
   const {text,gap,zone}=typeof parts[i]==='string'?{text:parts[i],gap:.38,zone:''}:parts[i];
   const ids=dictionary[text];
   if(!ids?.length)throw Error('Trecho sem fonemas');
   for(let j=0;j<ids.length;j++){
    if(generation!==id)return;
    const samples=await segment(ids[j],/^(Alternativa [ABCDE]\.|A resposta certa é a letra [ABCDE]\.|Você acertou\.|Bizu de prova\.)$/.test(text),rate,zone);
    if(generation!==id)return;
    const last=j===ids.length-1,final=last&&i===parts.length-1;
    const delay=(last?gap:.24)/Math.sqrt(rate);
    postMessage({id,samples,delay,final,zone},[samples.buffer]);
    await new Promise(resolve=>setTimeout(resolve,0))
   }
  }
 }catch(e){postMessage({id,error:String(e.message||e)})}
};

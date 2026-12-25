// kaynak/*.html -> public/*.html. Betikleri akıllı tahtalardaki eski tarayıcılara uygun hale getirir.
import {transform} from 'esbuild';import {readFile,writeFile} from 'node:fs/promises';
for(const ad of ['index','telefon']){
  let s=await readFile(`kaynak/${ad}.html`,'utf8');
  const cevir=async(re,loader)=>{for(const m of [...s.matchAll(re)]){const r=await transform(m[2],{loader,target:['chrome70','firefox68','safari13'],charset:'utf8',supported:{destructuring:true}});s=s.replace(m[0],()=>m[1]+'\n'+r.code+m[3])}};
  await cevir(/(<style>)([\s\S]*?)(<\/style>)/g,'css');await cevir(/(<script>)([\s\S]*?)(<\/script>)/g,'js');
  await writeFile(`public/${ad}.html`,s);
}

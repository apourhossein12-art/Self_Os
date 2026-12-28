/* جایگزین سرور در مرورگر: درخواست‌های /api/ اینجا جواب داده می‌شوند */
(()=>{const real=window.fetch.bind(window);
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json'}});
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('nn_local_api',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(m,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('projects',m),q=f(t.objectStore('projects'));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})};
async function ai(system,user){
 const r=await real('https://text.pollinations.ai/openai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'openai-fast',messages:[{role:'system',content:system},{role:'user',content:user.slice(0,24000)}]})});
 if(!r.ok)throw Error(r.status===429?'سقف درخواست رایگان پر شده؛ چند ثانیه بعد دوباره بزنید':'AI '+r.status);
 return (await r.json()).choices[0].message.content}
const shapes={
 'assistant':'{"answer":string,"explanation":string,"confidence":"High|Medium|Low","verified":[],"evidence":[],"inference":[],"hypothesis":[],"missing":[],"suggestedTaskTitle":string,"changes":[{"filePath":string,"action":"modify|create","newContent":string,"diffSummary":string}]}',
 'refactor':'{"title":string,"summary":string,"refactoredCode":string}',
 'copywrite':'{"headlines":[string],"ctas":[string],"persianTranslation":string}',
 'code-doctor':'{"healthScore":number,"diffSummary":string,"fixedContent":string,"issues":[{"category":string,"line":number,"message":string,"severity":string}]}',
 'seo-optimize':'{"title":string,"description":string,"keywords":[string],"structuredDataType":string,"score":number}',
 'database-generate':'{"collection":{"id":string,"name":string,"fields":[{"name":string,"type":string}],"records":[object]}}',
 'component-generate':'{"html":string}','generate-svg':'{"svg":string}',
 'analytics-insights':'{"summary":string,"insights":[string]}',
 'search-grounding':'{"text":string,"sources":[],"searchQueries":[string]}'};
window.fetch=async(input,init={})=>{
 const u=new URL(input.url||input,location.href),i=u.pathname.indexOf('/api/');
 if(u.origin!==location.origin||i<0)return real(input,init);
 const p=u.pathname.slice(i+5),m=(init.method||'GET').toUpperCase(),b=init.body?JSON.parse(init.body):{};
 try{
  if(p==='health')return J({ok:true,assistantConfigured:true});
  if(p==='db/stats')return J({status:'online',projectsCount:await tx('readonly',s=>s.count())});
  if(p==='db/sync'){await tx('readwrite',s=>{(b.clientProjects||[]).forEach(x=>s.put(x))});return J({projects:await tx('readonly',s=>s.getAll())})}
  if(p.startsWith('db/projects')){if(m==='DELETE')await tx('readwrite',s=>s.delete(p.split('/')[2]));else if(m==='POST')await tx('readwrite',s=>s.put(b));return J({ok:true})}
  const n=p.replace(/^ai\//,'');
  if(n==='generate-image')return J({imageUrl:'https://image.pollinations.ai/prompt/'+encodeURIComponent(b.prompt||'art')+'?nologo=true'});
  if(shapes[n]){
   let t=await ai('Reply ONLY with JSON of shape '+shapes[n]+'. Match the user language. No web access: never invent sources.',JSON.stringify(b));
   return J(JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1)))}
  return J({error:'این قابلیت بدون سرور در دسترس نیست'},501);
 }catch(e){return J({error:e.message},503)}
};})();

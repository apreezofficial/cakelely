// Local integration test: the real API handler, with a deterministic mock of Groq.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
require.extensions['.ts']=(m,p)=>m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,p);
const {NextRequest}=require('next/server');
const {POST}=require('../app/api/ai/route.ts');
const {initial,isDesign,isCustomParts}=require('../app/store.ts');
const validPart={shape:'star',position:[0,.25,0],size:[.4,.5,.1],rotation:[0,0,0],color:'#e3bd78'};
const request=(data,ip='127.0.0.1')=>new NextRequest('http://localhost/api/ai',{method:'POST',headers:{'content-type':'application/json','host':'localhost','origin':'http://localhost','x-forwarded-for':ip},body:JSON.stringify(data)});
(async()=>{
 const previous=process.env.GROQ_API_KEY,originalFetch=global.fetch;
 try{
  delete process.env.GROQ_API_KEY;
  assert.equal((await POST(request({}))).status,503);
  process.env.GROQ_API_KEY='fixture-only';
  const data={mode:'decoration',prompt:'A golden star',currentDesign:initial,history:[]};
  assert.equal((await POST(request({...data,prompt:''}))).status,400);
  const fixture={action:'decoration',reply:'A golden star topper.',decoration:{name:'Star',color:'#e3bd78',parts:[validPart]}};
  global.fetch=async(url,opts)=>{
   assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');
   assert.equal(opts.headers.Authorization,'Bearer fixture-only');
   const outgoing=JSON.parse(opts.body);
   assert.equal(outgoing.response_format.type,'json_object');
   assert.equal(outgoing.messages[0].role,'system');
   assert.equal(JSON.parse(outgoing.messages[1].content).prompt,'A golden star');
   return Response.json({choices:[{message:{content:JSON.stringify(fixture)}}]});
  };
  const ok=await POST(request(data));assert.equal(ok.status,200);assert.deepEqual(await ok.json(),fixture);
  const bad={...fixture,decoration:{...fixture.decoration,parts:[{...validPart,shape:'script',size:[999,1,1]}]}};
  global.fetch=async()=>Response.json({choices:[{message:{content:JSON.stringify(bad)}}]});
  assert.equal((await POST(request(data))).status,422);
  const full={action:'design',reply:'A pink star cake',design:{...initial,name:'Star cake',decor:[...initial.decor,{id:'custom',name:'Star',type:'custom',tierId:'base',x:0,z:0,lift:0,rotation:0,scale:1,color:'#e3bd78',parts:[validPart]}]}};
  global.fetch=async()=>Response.json({choices:[{message:{content:JSON.stringify(full)}}]});
  const result=await POST(request({...data,mode:'cake'},'127.0.0.2'));assert.equal(result.status,200);assert.deepEqual(await result.json(),full);
  assert(isDesign(full.design));assert(!isCustomParts(Array(29).fill(validPart)));assert(!isDesign({...full.design,decor:[{...full.design.decor.at(-1),tierId:'unknown'}]}));
  global.fetch=async()=>new Response('',{status:429});assert.equal((await POST(request(data,'127.0.0.3'))).status,429);
  console.log('AI handler tests passed: missing key, bad input, Groq payload, custom object, invalid geometry, full cake and upstream rate limit.');
 }finally{global.fetch=originalFetch;if(previous===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=previous;}
})().catch(e=>{console.error(e);process.exitCode=1});

const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
// Compile just the pure adapter modules for isolated tests. No credentials or live calls.
require.extensions['.ts']=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
process.env.SUPABASE_URL='https://mock.invalid';process.env.SUPABASE_ANON_KEY='anon';process.env.SUPABASE_SERVICE_ROLE_KEY='server-secret';process.env.QAQC_ADMIN_EMAILS='admin@example.test';process.env.QAQC_ALLOWED_EMAILS='field@example.test';
const {buildMutation,commitMutations,readRows}=require('../lib/record-store.ts');
const {verifyUser,stableActorId}=require('../lib/supabase-auth.ts');
const {streamBytes,streamJson}=require('../lib/stream-response.ts');
const {uploadForm}=require('../lib/upload-transport.ts');
const actor={id:'admin-id',email:'admin@example.test',name:'Admin',admin:true};
(async()=>{
 const built=buildMutation({kind:'panel',item:{id:'p',projectId:'job',_local:true}},actor);assert.equal(built.data.revision,1);assert.equal(built.write.expected,null);assert.equal(built.data._local,undefined);assert.equal(JSON.parse(built.write.audit.data).actor.id,actor.id);assert.throws(()=>buildMutation({kind:'panel',item:{id:'p',revision:1},previous:{revision:2}},actor),/CONFLICT/);
 let conflict=false,received;global.fetch=async(url,init)=>{assert.equal(init.headers.get('apikey'),'server-secret');assert.equal(init.headers.get('Authorization'),'Bearer server-secret');received=JSON.parse(init.body);return conflict?new Response(JSON.stringify({code:'40001'}),{status:409}):new Response(null,{status:204});};
 const result=await commitMutations([{kind:'panel',item:{id:'p',projectId:'job'}}],actor);assert.equal(result[0].revision,1);assert.equal(received.writes.length,1);assert.ok(received.writes[0].audit);conflict=true;await assert.rejects(()=>commitMutations([{kind:'panel',item:{id:'p'}}],actor),/CONFLICT/);
 global.fetch=async()=>Response.json([{id:'p',kind:'panel',data:'{}'}]);assert.equal((await readRows())[0].id,'p');
 global.fetch=async(url,init)=>{assert.equal(init.headers.get('apikey'),'anon');assert.equal(init.headers.get('Authorization'),'Bearer user-token');return Response.json({id:'uuid',email:'admin@example.test'});};const user=await verifyUser('user-token');assert.equal(user.id,'uuid');assert.equal(stableActorId(user),'uuid');process.env.QAQC_LEGACY_ACTOR_IDS='{"admin@example.test":"original-id"}';assert.equal(stableActorId(user),'original-id');global.fetch=async()=>Response.json({id:'other',email:'outsider@example.test'});assert.equal(await verifyUser('user-token'),null);
 assert.equal(await new Response(streamBytes('hello')).text(),'hello');assert.deepEqual(await streamJson({a:1}).json(),{a:1});
 const calls=[];global.fetch=async(url,opts)=>{calls.push({url,opts});return Response.json({ok:true});};const form=new FormData();form.set('file',new File([new Uint8Array(5*1024*1024)],'evidence.pdf'));form.set('projectId','p');await uploadForm('/api/evidence',{method:'POST',headers:{'X-BEI-Actor':'admin-id'},body:form});assert.equal(calls.length,4);assert.equal(calls[0].opts.body.size,2*1024*1024);assert.equal(calls[2].opts.body.size,1024*1024);assert.equal(calls[3].opts.body.get('projectId'),'p');assert.equal(calls[3].opts.body.get('uploadCount'),'3');assert.equal(calls[3].opts.body.has('file'),false);
 console.log('PASS: mutation metadata, revision conflicts, RPC request shape, read response, approved identities, legacy identity mapping, streaming, and chunked upload transport (mocked).');
})().catch(e=>{console.error(e);process.exitCode=1;});

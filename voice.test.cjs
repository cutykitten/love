const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../scripts/voice.js'),'utf8');
function load(fetch){const context=vm.createContext({fetch,btoa,Uint8Array,Math,Error,Map,Set,String,Number,Promise,globalThis:null});context.globalThis=context;vm.runInContext(source,context);return context.IrisVoice}
test('MiniMax T2A v2 sends the expected endpoint, authentication and nested settings',async()=>{
 let request;const voice=load(async(url,options)=>{request={url,options};return{ok:true,json:async()=>({base_resp:{status_code:0},data:{audio:'00010203'},extra_info:{audio_length:1500},trace_id:'trace-test'})}});
 const state={settings:{voiceConfig:{endpoint:'https://api.minimaxi.com/v1',apiKey:'secret',model:'speech-2.8-hd',voiceId:'voice-global'}}};
 const result=await voice.generate(state,'Hello world');
 assert.equal(request.url,'https://api.minimaxi.com/v1/t2a_v2');
 assert.equal(request.options.headers.Authorization,'Bearer secret');
 const body=JSON.parse(request.options.body);assert.equal(body.model,'speech-2.8-hd');assert.equal(body.voice_setting.voice_id,'voice-global');assert.equal(body.audio_setting.sample_rate,32000);assert.equal(body.output_format,'hex');
 assert.match(result.dataUrl,/^data:audio\/mpeg;base64,/);assert.equal(result.duration,2);assert.equal(result.traceId,'trace-test');
});
test('MiniMax errors and missing voice IDs are surfaced without pretending success',async()=>{
 const voice=load(async()=>({ok:true,json:async()=>({base_resp:{status_code:1004,status_msg:'鉴权失败'}})}));
 const state={settings:{voiceConfig:{apiKey:'bad',model:'speech-2.8-hd'}}};
 await assert.rejects(()=>voice.generate(state,'hello','voice-a'),/鉴权失败/);
 await assert.rejects(()=>voice.generate({settings:{voiceConfig:{apiKey:'key'}}},'hello',''),/声音 ID/);
});
test('long text is split at natural boundaries and kept in order',()=>{
 const voice=load(async()=>{}),text='第一段。'.repeat(100)+'\n\n'+'第二段！'.repeat(100);
 const parts=voice.splitText(text,120);assert.ok(parts.length>1);assert.equal(parts.join('').replace(/\s/g,''),text.replace(/\s/g,''));assert.ok(parts.every(part=>part.length<=120));
});

const fs=require('fs'),assert=require('node:assert/strict');const {JSDOM}=require(process.env.SWIFT_JSDOM||'../../district-onboarding/qa-deps/node_modules/jsdom');
const tick=()=>new Promise(r=>setTimeout(r,0));
(async()=>{
 const html=fs.readFileSync(__dirname+'/../index.html','utf8'),scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];for(const [,s]of scripts)if(s.trim())new (require('vm').Script)(s);
 const script=scripts.map(x=>x[1]).find(s=>s.includes("const file=document.getElementById('storeCoverFile')"));assert.ok(script);
 const dom=new JSDOM(html,{url:'https://merchant.swiftshopow.com',runScripts:'outside-only'}),w=dom.window;let payload;
 w.activeCategory='store_test';w.swiftMerchantIsAdmin=async()=>false;w.swiftMerchantDistrictStores=async()=>[{category:'store_test',business_type:'Food'}];
 const row={cover_image:'https://example.com/poster.jpg',cover_media_type:'video',cover_video:'https://example.com/saved.mp4'};
 w.supabaseClient={from:()=>({select(){return this;},eq(){return this;},maybeSingle:async()=>({data:row}),upsert(data){payload=data;return {select:()=>({single:async()=>({data:{category:'store_test'}})})};}})};
 w.eval(script);await tick();w.document.querySelector('[data-merchant-tab="appearance"]').click();await tick();await tick();
 const $=id=>w.document.getElementById(id);assert.equal($('storeCoverMediaType').value,'video');assert.equal($('storeCoverVideo').value,row.cover_video);assert.ok(!$('storeCoverVideoField').hidden);
 $('storeCoverVideo').value='https://example.com/new.mp4?signature=123';await $('storeCoverSave').onclick();assert.equal(payload.cover_video,'https://example.com/new.mp4?signature=123');assert.equal(payload.cover_media_type,'video');assert.equal(payload.cover_image,row.cover_image);
 payload=null;$('storeCoverVideo').value='https://youtube.com/watch?v=x';await $('storeCoverSave').onclick();assert.equal(payload,null);assert.match($('storeCoverStatus').textContent,/direct public HTTPS/);
 $('storeCoverVideo').value=row.cover_video;$('storeCoverClear').click();await $('storeCoverSave').onclick();assert.equal(payload,null);assert.match($('storeCoverStatus').textContent,/fallback cover image/);
 $('storeCoverMediaType').value='image';$('storeCoverMediaType').dispatchEvent(new w.Event('change'));await $('storeCoverSave').onclick();assert.equal(payload.cover_media_type,'image');assert.equal(payload.cover_image,null);assert.ok($('storeCoverVideoField').hidden);dom.window.close();
 console.log('PASS merchant banner link: load/save, signed links, invalid links, fallback and image mode');
})().catch(e=>{console.error(e);process.exitCode=1;});

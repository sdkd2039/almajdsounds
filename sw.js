// صوتيات المجد — يحفظ واجهة الموقع ليفتح كتطبيق ويعمل بسرعة
const CACHE='majd-sounds-v25';
const SHELL=['./','index.html','sites.html','player.js','manifest.json','favicon-192.png','favicon-512.webp','drama-logo.webp','fonts/Majd2-Bold.ttf',
 'logos/site.webp','logos/site-dark.webp','logos/general.webp','logos/majd.webp','logos/masah.webp','logos/basma.webp','logos/rawda.webp','logos/taghareed.webp','logos/dal.webp','logos/dal-art.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET')return;
  const u=new URL(r.url); if(u.origin!==location.origin)return; // البيانات والملفات الخارجية دائمًا من الشبكة
  // الصور والخطوط والتنسيقات: عرض المحفوظ فورًا وتحديثه في الخلفية (زيارات أسرع)
  if(['image','font','style'].includes(r.destination)){
    e.respondWith(caches.open(CACHE).then(c=>c.match(r).then(cached=>{
      const net=fetch(r).then(res=>{if(res.ok){c.put(r,res.clone())}return res}).catch(()=>cached);
      if(cached){e.waitUntil(net.catch(()=>{}));return cached}
      return net;
    })));
    return;
  }
  // الشبكة أولًا (حتى تظهر التحديثات فورًا)، والنسخة المحفوظة عند انقطاع الإنترنت
  e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))));
});

/* مشغل صوتيات المجد الاحترافي
   الاستخدام: MajdPlayer.open({title, video, file}, {name, c, logo})
   video = رابط يوتيوب (اختياري) · file = ملف MP4 أو MP3 (رابط مباشر أو Google Drive)
   ملف فيديو (MP4 وغيره) ← تحميل MP4 فقط · ملف صوتي (MP3 وغيره) ← تحميل MP3 فقط
   ملفات Google Drive تُجلب عبر سكربت Google Apps (ملف ai/google-script/sounds.gs) حتى تشتغل في المشغل نفسه */
(function () {
  // سكربت «صوتيات المجد» المربوط بجدول صوتيات المجد (ai/google-script/sounds.gs)
  const DRIVE_PROXY = 'https://script.google.com/macros/s/AKfycbyE194rW-U1sCO0LiEo7_cAru_fJZD4GGchUSIlTPpw8Uv0ZLRc72Ut8W_W6RsX8Pi7/exec';

  const css = `
.mp-sheet,.mp-mini{-webkit-tap-highlight-color:transparent}
.mp-sheet button,.mp-sheet a,.mp-mini button{-webkit-tap-highlight-color:transparent;outline:none;transition:transform .12s ease,background-color .2s,box-shadow .2s;touch-action:manipulation}
.mp-sheet button:focus-visible,.mp-sheet a:focus-visible{outline:2px solid var(--pc);outline-offset:2px}
.mp-sheet button:active,.mp-sheet a:active,.mp-mini button:active{transform:scale(.88)}
.mp-row button::after{content:'';position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;transform:scale(.4);transition:opacity .35s,transform .35s;pointer-events:none}
.mp-row button.tap::after{opacity:.16;transform:scale(1.25);transition:0s}
.mp-sheet{position:fixed;inset:0;height:100dvh;z-index:20;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.6);opacity:0;pointer-events:none;transition:opacity .25s}
.mp-sheet.open{opacity:1;pointer-events:auto}
.mp-box{width:100%;max-width:620px;max-height:96dvh;overflow:auto;background:var(--panel);border-radius:26px 26px 0 0;padding:10px 16px calc(20px + env(safe-area-inset-bottom));transform:translateY(40px);transition:transform .3s cubic-bezier(.2,.8,.2,1)}
.mp-sheet.open .mp-box{transform:none}
@media(min-width:700px){.mp-sheet{align-items:center}.mp-box{border-radius:26px}}
.mp-grab{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}
.mp-head{flex:1;text-align:center;min-width:0}
.mp-head h3{font-size:1.08rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-head small{display:block;color:var(--muted);font-size:.78rem;margin-top:2px}

.mp-screen{position:relative;aspect-ratio:16/9;border-radius:18px;overflow:hidden;background:#000;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.mp-screen video{-webkit-touch-callout:none;-webkit-user-drag:none;user-select:none}
.mp-screen video,.mp-screen iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}
.mp-screen.drive{aspect-ratio:16/9;height:auto}
.mp-screen.drive iframe{top:-44px;height:calc(100% + 44px)}
.mp-screen.audio{aspect-ratio:auto;height:min(56dvh,440px);margin:0 auto;background:linear-gradient(160deg,color-mix(in srgb,var(--pc) 85%,#fff) 0%,var(--pc) 45%,color-mix(in srgb,var(--pc) 45%,#000) 100%)}
.mp-screen.audio video{opacity:0;pointer-events:none}
.mp-art{position:absolute;inset:0;display:none;place-content:center;justify-items:center;gap:20px;overflow:hidden}
.mp-screen.audio .mp-art{display:grid}
.mp-art .glow{position:absolute;inset:-20%;background-size:60%;background-position:center;background-repeat:no-repeat;filter:blur(46px) saturate(1.6);opacity:.55;pointer-events:none}
.mp-art .grain{position:absolute;inset:0;background:radial-gradient(70% 55% at 50% 42%,rgba(255,255,255,.18),transparent 70%),radial-gradient(120% 80% at 50% 120%,rgba(0,0,0,.45),transparent 60%);pointer-events:none}
.mp-art .stage{position:relative;width:min(46vw,200px);aspect-ratio:1;display:grid;place-items:center}
.mp-art .ring{position:absolute;inset:-14px;border-radius:50%;border:2px solid rgba(255,255,255,.35);opacity:0}
.mp-screen:not(.paused) .mp-art .ring{animation:mpPulse 2.4s ease-out infinite}
.mp-screen:not(.paused) .mp-art .ring.r2{animation-delay:1.2s}
@keyframes mpPulse{0%{transform:scale(.85);opacity:.7}100%{transform:scale(1.35);opacity:0}}
.mp-art .halo{position:absolute;inset:-6px;border-radius:50%;background:conic-gradient(from 0deg,rgba(255,255,255,.9),rgba(255,255,255,.05) 30%,rgba(255,255,255,.6) 55%,rgba(255,255,255,.05) 80%,rgba(255,255,255,.9));animation:mpSpin 6s linear infinite;-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 4px),#000 calc(100% - 3px));mask:radial-gradient(farthest-side,transparent calc(100% - 4px),#000 calc(100% - 3px))}
.mp-screen.paused .mp-art .halo{animation-play-state:paused;opacity:.5}
.mp-art .disc{position:relative;width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#f1f3f6 70%);display:grid;place-items:center;box-shadow:0 22px 50px rgba(0,0,0,.4),inset 0 -6px 14px rgba(0,0,0,.08);transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.mp-art .disc:not(.cover) img{mix-blend-mode:multiply;filter:none}
.mp-art .disc img{position:absolute;inset:16%;width:68%;height:68%;object-fit:contain;filter:drop-shadow(0 3px 6px rgba(0,0,0,.12))}
.mp-screen.paused .mp-art .disc{transform:scale(.92)}
.mp-eq{position:relative;display:flex;gap:4px;align-items:flex-end;height:26px}
.mp-eq i{width:4px;border-radius:3px;background:rgba(255,255,255,.95);animation:mpEq 1s ease-in-out infinite}
.mp-eq i:nth-child(2){animation-delay:.15s}.mp-eq i:nth-child(3){animation-delay:.3s}.mp-eq i:nth-child(4){animation-delay:.45s}.mp-eq i:nth-child(5){animation-delay:.6s}.mp-eq i:nth-child(6){animation-delay:.75s}.mp-eq i:nth-child(7){animation-delay:.9s}
.mp-screen.paused .mp-eq i{animation:none;height:4px}
@keyframes mpEq{0%,100%{height:5px}50%{height:24px}}
.mp-big{position:absolute;inset:0;margin:auto;width:72px;height:72px;border-radius:50%;background:rgba(0,0,0,.5);backdrop-filter:blur(6px);color:#fff;font-size:1.6rem;display:grid;place-items:center;opacity:0;transform:scale(.85);transition:.2s;pointer-events:none}
.mp-screen.paused:not(.audio):not(.loading) .mp-big{opacity:1;transform:none}
.mp-spin{position:absolute;inset:0;margin:auto;width:46px;height:46px;border-radius:50%;border:4px solid rgba(255,255,255,.25);border-top-color:#fff;animation:mpSpin .8s linear infinite;display:none}
.mp-screen.loading .mp-spin{display:block}
@keyframes mpSpin{to{transform:rotate(360deg)}}
.mp-flash{position:absolute;top:50%;transform:translateY(-50%);width:64px;height:64px;border-radius:50%;background:rgba(0,0,0,.45);color:#fff;display:grid;place-items:center;font-size:.8rem;opacity:0;transition:opacity .3s;pointer-events:none}
.mp-flash.l{left:12%}.mp-flash.r{right:12%}.mp-flash.on{opacity:1}
.mp-msg{position:absolute;inset:0;display:grid;place-items:center;color:#cbd5e1;font-size:.9rem;text-align:center;padding:20px}
.mp-corner{position:absolute;top:10px;left:10px;display:flex;gap:6px}
.mp-corner button{width:38px;height:38px;border-radius:12px;background:rgba(0,0,0,.45);color:#fff;font-size:.95rem;backdrop-filter:blur(6px)}
.mp-corner{transition:opacity .25s}
/* أثناء تشغيل الفيديو تختفي أزرار التكبير والصوت، وترجع عند الإيقاف */
.mp-screen:not(.paused):not(.audio) .mp-corner{opacity:0;pointer-events:none}
/* ملء الشاشة: أزرار التحكم نفسها تنتقل فوق الفيديو، وتختفي بعد ثوانٍ من التشغيل وتظهر بنقرة */
.mp-screen.fs{border-radius:0;aspect-ratio:auto}
.mp-screen.fs .mp-corner{top:max(14px,env(safe-area-inset-top));left:max(14px,env(safe-area-inset-left))}
.mp-screen.fs .mp-ctrl{position:absolute;left:0;right:0;bottom:0;margin:0;padding:48px max(20px,env(safe-area-inset-left)) calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(0,0,0,.8));--text:#fff;--muted:rgba(255,255,255,.85);--line:rgba(255,255,255,.3);transition:opacity .25s}
.mp-screen.fs .mp-row{max-width:520px;margin:4px auto 0}
.mp-screen.fs .mp-big{display:none}
.mp-screen.fs.peek .mp-corner{opacity:1;pointer-events:auto}
.mp-screen.fs:not(.paused):not(.peek) .mp-ctrl{opacity:0;pointer-events:none}
.mp-screen.fs:not(.paused):not(.peek){cursor:none}

.mp-ctrl{margin-top:16px}
.mp-ctrl[hidden]{display:none}
.mp-seek{position:relative;height:22px;cursor:pointer;touch-action:none;direction:ltr}
.mp-seek .rail{position:absolute;left:0;right:0;top:50%;height:5px;margin-top:-2.5px;border-radius:5px;background:var(--line);overflow:hidden}
.mp-seek .buf{position:absolute;inset:0 auto 0 0;background:color-mix(in srgb,var(--pc) 30%,var(--line))}
.mp-seek .done{position:absolute;inset:0 auto 0 0;background:var(--pc)}
.mp-seek .thumb{position:absolute;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:var(--pc);box-shadow:0 0 0 4px color-mix(in srgb,var(--pc) 25%,transparent);transition:transform .15s}
.mp-seek.drag .thumb{transform:scale(1.3)}
.mp-times{display:flex;justify-content:space-between;color:var(--muted);font-size:.78rem;margin-top:2px;direction:ltr;font-variant-numeric:tabular-nums}
.mp-row{display:flex;align-items:center;justify-content:space-between;margin-top:8px;direction:ltr}
.mp-row button{width:46px;height:46px;border-radius:50%;color:var(--text);font-size:1.1rem;display:grid;place-items:center;position:relative}
.mp-row button.on{color:var(--pc)}
.mp-row .skip span{position:absolute;font-size:.55rem;font-weight:bold;top:55%}
.mp-row .play{width:68px;height:68px;background:var(--pc);color:#fff;font-size:1.45rem;box-shadow:0 10px 24px color-mix(in srgb,var(--pc) 40%,transparent)}
.mp-row .rate{font-size:.8rem;font-weight:bold}

.mp-actions{display:flex;gap:8px;margin-top:16px}
.mp-actions a{flex:1}
.mp-actions a,.mp-actions button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 12px;border-radius:14px;font-size:.95rem;border:1px solid var(--line);background:var(--panel-2);color:var(--text);text-decoration:none}
.mp-actions .v{background:var(--pc);border-color:var(--pc);color:#fff}
.mp-actions .a i{color:var(--pc)}
.mp-actions .off{display:none!important}
.mp-actions .busy{opacity:.7;pointer-events:none}
.mp-actions span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.mp-actions .busy span,.mp-actions a.busy span,.mp-actions button.busy span{font-size:.7rem!important;line-height:1.3}
.mp-actions .fav{width:50px;padding:0;color:var(--muted)}
.mp-actions .fav.on{color:#f43f5e}
.mp-actions .share{width:50px;padding:0;color:var(--muted)}

.mp-mini{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:15;max-width:600px;margin:0 auto;padding:12px 12px 12px 10px;border-radius:20px;background:color-mix(in srgb,var(--panel) 92%,var(--pc));border:1px solid color-mix(in srgb,var(--pc) 25%,var(--line));box-shadow:0 12px 32px rgba(0,0,0,.35);transform:translateY(calc(100% + 40px));opacity:0;transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .25s;cursor:pointer}
.mp-mini.show{transform:none;opacity:1;view-transition-name:mp-mini}
.mp-mini .row{display:flex;align-items:center;gap:12px}
.mp-mini .art{flex:none;width:48px;height:48px;border-radius:14px;background:#fff;display:grid;place-items:center;box-shadow:0 3px 10px rgba(0,0,0,.2);overflow:hidden}
.mp-mini .art img{width:42px;height:42px;max-width:none;object-fit:contain}
.mp-mini .t{flex:1;min-width:0}
.mp-mini b{display:block;font-size:.95rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-mini small{display:block;color:var(--muted);font-size:.76rem;margin-top:2px}
.mp-mini button{flex:none;width:44px;height:44px;border-radius:50%;font-size:1rem;color:var(--muted);display:grid;place-items:center}
.mp-mini .pp{background:var(--pc);color:#fff;box-shadow:0 4px 12px color-mix(in srgb,var(--pc) 40%,transparent)}
.mp-mini .line{height:3px;border-radius:3px;background:color-mix(in srgb,var(--pc) 18%,var(--line));margin:10px 2px 0;overflow:hidden;direction:ltr}
.mp-mini .line i{display:block;height:100%;width:0;background:var(--pc);border-radius:3px;transition:width .25s linear}
.mp-art .disc.cover{background:#111;overflow:hidden}
.mp-art .disc.cover img{inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%;filter:none}
.mp-mini .art.cover img{width:48px;height:48px;object-fit:cover}
.mp-poster{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:blur(2px) brightness(.55)}
.mp-load{position:absolute;left:0;right:0;top:calc(50% + 36px);text-align:center;color:#fff;font-size:.85rem;font-variant-numeric:tabular-nums;text-shadow:0 1px 4px rgba(0,0,0,.5)}
.mp-toast{position:fixed;left:50%;bottom:100px;transform:translateX(-50%);z-index:30;background:#111;color:#fff;padding:9px 16px;border-radius:999px;font-size:.85rem;opacity:0;transition:opacity .2s;pointer-events:none;white-space:nowrap}
.mp-toast.show{opacity:1}`;
  document.head.insertAdjacentHTML('beforeend', '<style>' + css + '</style>');
  document.body.insertAdjacentHTML('beforeend', `
<div class="mp-sheet" id="mpSheet" aria-hidden="true" inert>
  <div class="mp-box" role="dialog" aria-label="مشغل الشارة">
    <div class="mp-grab">
      <button class="icon-btn" id="mpMin" aria-label="تصغير"><i class="fa-solid fa-chevron-down"></i></button>
      <div class="mp-head"><h3 id="mpTitle"></h3><small id="mpSub"></small></div>
      <button class="icon-btn" id="mpClose" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="mp-screen" id="mpScreen"></div>
    <div class="mp-ctrl" id="mpCtrl">
      <div class="mp-seek" id="mpSeek" role="slider" aria-label="موضع التشغيل" tabindex="0"><div class="rail"><div class="buf" id="mpBuf"></div><div class="done" id="mpDone"></div></div><div class="thumb" id="mpThumb"></div></div>
      <div class="mp-times"><span id="mpCur">0:00</span><span id="mpDur">0:00</span></div>
      <div class="mp-row">
        <button id="mpLoop" aria-label="تكرار"><i class="fa-solid fa-repeat"></i></button>
        <button class="skip" id="mpBack" aria-label="رجوع 10 ثوان"><i class="fa-solid fa-rotate-left"></i><span>10</span></button>
        <button class="play" id="mpPlay" aria-label="تشغيل"><i class="fa-solid fa-play"></i></button>
        <button class="skip" id="mpFwd" aria-label="تقديم 10 ثوان"><i class="fa-solid fa-rotate-right"></i><span>10</span></button>
        <button class="rate" id="mpRate" aria-label="سرعة التشغيل">1×</button>
      </div>
    </div>
    <div class="mp-actions">
      <a class="v" id="mpMp4" download><i class="fa-solid fa-download"></i> <span>تحميل MP4</span></a>
      <a class="a" id="mpMp3" download><i class="fa-solid fa-music"></i> <span>تحميل MP3</span></a>
      <button class="share" id="mpShare" aria-label="مشاركة"><i class="fa-solid fa-share-nodes"></i></button>
      <button class="fav" id="mpFav" aria-label="المفضلة"><i class="fa-regular fa-heart"></i></button>
    </div>
  </div>
</div>
<div class="mp-mini" id="mpMini">
  <div class="row">
    <span class="art"><img id="mpMiniArt" alt=""></span>
    <div class="t"><b id="mpMiniTitle"></b><small id="mpMiniSub"></small></div>
    <button class="pp" id="mpMiniPlay" aria-label="تشغيل"><i class="fa-solid fa-play"></i></button>
    <button id="mpMiniClose" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button>
  </div>
  <div class="line"><i id="mpMiniLine"></i></div>
</div>
<div class="mp-toast" id="mpToast"></div>`);

  const $ = id => document.getElementById(id);
  const sheet = $('mpSheet'), mini = $('mpMini'), screen = $('mpScreen'), ctrl = $('mpCtrl');
  let cur = null, curCh = null, media = null, blobUrl = null, mode = null, token = 0;
  const api = { onFav: null, isFav: () => false, onChange: null, shareUrl: null };
  // التشغيل التلقائي عند الفتح (البحث في الرئيسية يقدر يفتح الشارة بدون تشغيل حسب الإعدادات)
  let autoplay = true;

  /* ---------- أدوات الروابط ---------- */
  function ytId(url) {
    const m = String(url || '').match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/);
    return m ? m[1] : null;
  }
  function driveId(url) { const m = String(url || '').match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]+)/); return m ? m[1] : null; }
  // نسخ ملفات Catbox على GitHub (تنسخ تلقائيًا كل 3 ساعات، media-map.json): نشغّل النسخة السريعة لو موجودة
  let MIRROR = {};
  fetch('media-map.json?_=' + Math.floor(Date.now() / 6e5)).then(r => r.ok ? r.json() : {}).then(m => { MIRROR = m || {}; api.onMirror && api.onMirror(); }).catch(() => {});
  const mEntry = url => url && MIRROR[url.trim()];
  const mirror = url => { const e = mEntry(url); return (typeof e === 'string' ? e : e && e.src) || url; };
  // orig: الرابط الأصلي (للتحميل والتحويل لـ MP3) · direct: الأسرع للتشغيل
  function orig(url) { const id = driveId(url); return id ? 'https://drive.google.com/uc?export=download&id=' + id : (url || ''); }
  function direct(url) { return driveId(url) ? orig(url) : mirror(orig(url)); }
  const AUDIO_EXT = /\.(mp3|m4a|aac|wav|ogg|oga|opus)(?:[?#]|$)/i;
  const VIDEO_EXT = /\.(mp4|m4v|webm|mov)(?:[?#]|$)/i;
  const safeName = t => (t || 'شارة').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '-');
  function kindOf(url) { return AUDIO_EXT.test(url) ? 'audio' : VIDEO_EXT.test(url) ? 'video' : null; }
  const fmt = s => { if (!isFinite(s) || s < 0) s = 0; s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };

  /* ---------- أزرار التحميل ---------- */
  function setButtons(kind) {
    const mp4 = $('mpMp4'), mp3 = $('mpMp3'), file = blobUrl || mirror(orig(cur && cur.file));
    const name = safeName(cur && cur.title);
    mp3.querySelector('span').textContent = 'تحميل MP3';
    mp3.classList.remove('busy'); mp3.removeAttribute('target'); delete mp3.dataset.convert;
    const yid = cur && ytId(cur.video);
    if (kind === 'yt' && yid) {   // يوتيوب بدون ملف: التحميل عبر موقع ssyt.rip والرابط جاهز فيه
      mp4.classList.add('off'); mp4.removeAttribute('href');
      mp3.classList.remove('off'); mp3.removeAttribute('download');
      mp3.href = 'https://ssyt.rip/ar/watch?v=' + yid; mp3.target = '_blank'; mp3.rel = 'noopener';
      mp3.querySelector('span').textContent = 'تحميل MP4 / MP3'; return;
    }
    if (!cur || !cur.file) { mp4.classList.add('off'); mp3.classList.add('off'); return; }
    // نوع الملف غير معروف بعد: نخفي الزرين حتى يتحدد (من الامتداد أو من الفيديو نفسه)
    if (!kind) { mp4.classList.add('off'); mp4.removeAttribute('href'); mp3.classList.add('off'); mp3.removeAttribute('href'); mp3.removeAttribute('download'); return; }
    mp3.classList.remove('off');
    if (kind === 'video') {
      mp4.href = file; mp4.setAttribute('download', name + '.mp4'); mp4.classList.remove('off');
      mp3.classList.remove('off'); mp3.dataset.convert = '1'; mp3.removeAttribute('href'); mp3.removeAttribute('download');
      mp3.querySelector('span').textContent = 'تحميل MP3';
    } else {
      mp4.classList.add('off'); mp4.removeAttribute('href');
      mp3.href = file; mp3.setAttribute('download', name + '.mp3');
    }
  }

  /* ---------- استخراج MP3 من الفيديو ---------- */
  function loadLame() {
    if (window.lamejs) return Promise.resolve();
    return loadLame.p || (loadLame.p = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js';
      s.onload = ok; s.onerror = () => { loadLame.p = null; no(new Error('lame')); };
      document.head.appendChild(s);
    }));
  }
  /* ---------- جلب الملف كاملًا (مع نسبة التقدم) ---------- */
  // المتصفحات تتجاهل خاصية download في روابط المواقع الأخرى (Catbox وغيره) وتفتح صفحة مشغلها،
  // لذلك نجلب الملف داخل الصفحة ونحفظه من نسخة محلية فينزل مباشرة باسم الشارة.
  let fileCache = null;   // { url, p: Promise<Blob> } آخر ملف جُلب، حتى ما يُعاد جلبه عند تحميل MP4 ثم MP3
  function fetchBlob(url, onProg) {
    if (/^blob:/.test(url)) return fetch(url).then(r => r.blob());
    if (fileCache && fileCache.url === url) return fileCache.p;
    const p = (async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error('fetch');
      const total = +res.headers.get('content-length') || 0;
      if (!res.body || !res.body.getReader || !total) return await res.blob();
      const rd = res.body.getReader(), parts = []; let got = 0;
      for (;;) {
        const { done, value } = await rd.read(); if (done) break;
        parts.push(value); got += value.length; onProg && onProg(Math.min(1, got / total));
      }
      return new Blob(parts, { type: res.headers.get('content-type') || '' });
    })();
    fileCache = { url, p };
    p.catch(() => { if (fileCache && fileCache.p === p) fileCache = null; });
    return p;
  }
  function saveBlobUrl(url, name) {
    const a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }
  async function saveFile(btn, url, name, idle) {
    if (btn.classList.contains('busy')) return;
    const label = btn.querySelector('span'), item = cur;
    const say = t => { if (cur === item && label) label.textContent = t; };
    if (/^blob:/.test(url)) { saveBlobUrl(url, name); toast('بدأ التحميل'); return; }
    url = mirror(url);   // النسخة على GitHub (وقت الضغط، بعد تحميل قائمة النسخ)
    // نسخ GitHub ترسل ترويسة «attachment»: الرابط يحمّل الملف مباشرة ويبقى المستخدم في الصفحة
    // (المتصفح لا يسمح بجلب GitHub عبر fetch، لذلك ما نجلبه)
    if (/^https?:\/\/([\w.-]*\.)?(github\.com|githubusercontent\.com)\//.test(url)) {
      const a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      toast('بدأ التحميل');
      return;
    }
    btn.classList.add('busy');
    try {
      say('جاري التحميل...');
      const blob = await fetchBlob(url, p => say('جاري التحميل ' + Math.round(p * 100) + '%'));
      const u = URL.createObjectURL(blob);
      saveBlobUrl(u, name);
      setTimeout(() => URL.revokeObjectURL(u), 60000);
      toast('تم التحميل ✓');
    } catch (e) {
      // ما نفتح صفحة الموقع المستضيف أبدًا (كات بوكس وغيره): نعرض رسالة فقط
      toast('تعذّر التحميل، حاول مرة ثانية');
    } finally {
      btn.classList.remove('busy'); say(idle);
    }
  }

  async function convertToMp3(btn) {
    const label = btn.querySelector('span'), item = cur, src = blobUrl || mirror(orig(item.file));
    const say = t => { if (cur === item) label.textContent = t; };
    btn.classList.add('busy');
    try {
      say('جاري التجهيز...');
      const [blob] = await Promise.all([fetchBlob(src, p => say('جاري التجهيز ' + Math.round(p * 100) + '%')), loadLame()]);
      const buf = await blob.arrayBuffer();
      say('جاري استخراج الصوت...');
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      const audio = await new Promise((ok, no) => ctx.decodeAudioData(buf, ok, no));
      ctx.close && ctx.close();
      const chs = Math.min(2, audio.numberOfChannels), rate = audio.sampleRate;
      const enc = new lamejs.Mp3Encoder(chs, rate, 128);
      const toI16 = f => { const o = new Int16Array(f.length); for (let i = 0; i < f.length; i++) { const v = Math.max(-1, Math.min(1, f[i])); o[i] = v < 0 ? v * 32768 : v * 32767; } return o; };
      const L = toI16(audio.getChannelData(0)), R = chs > 1 ? toI16(audio.getChannelData(1)) : null;
      const out = [], step = 1152, total = L.length;
      for (let i = 0, n = 0; i < total; i += step, n++) {
        const d = R ? enc.encodeBuffer(L.subarray(i, i + step), R.subarray(i, i + step)) : enc.encodeBuffer(L.subarray(i, i + step));
        if (d.length) out.push(new Uint8Array(d));
        if (n % 400 === 0) { say('جاري التحويل ' + Math.round(i / total * 100) + '%'); await new Promise(r => setTimeout(r)); }
      }
      const end = enc.flush(); if (end.length) out.push(new Uint8Array(end));
      const url = URL.createObjectURL(new Blob(out, { type: 'audio/mpeg' }));
      const a = document.createElement('a'); a.href = url; a.download = safeName(item.title) + '.mp3';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast('تم تجهيز ملف MP3');
    } catch (e) {
      toast('تعذر استخراج الصوت من هذا الملف');
    } finally {
      btn.classList.remove('busy'); say('تحميل MP3');
    }
  }

  function toast(t) { const el = $('mpToast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1800); }
  function paintFav() { const on = !!(cur && api.isFav(cur)); const b = $('mpFav'); b.classList.toggle('on', on); b.innerHTML = `<i class="fa-${on ? 'solid' : 'regular'} fa-heart"></i>`; }

  /* ---------- جلب ملف Drive عبر السكربت ---------- */
  // الملف الصغير يجي كامل، والكبير (الفيديو) يجي على أجزاء تُجلب بالتوازي ثم تُجمع
  const b64 = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  async function proxyGet(q, ms) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
    try { return await (await fetch(DRIVE_PROXY + q, { signal: ctl.signal })).json(); }
    catch (e) { return null; } finally { clearTimeout(t); }
  }
  async function driveBlob(id, alive, onProg) {
    if (!DRIVE_PROXY) return null;
    const base = '?sound=' + encodeURIComponent(id);
    const r = await proxyGet(base, 90000);
    if (!r || !r.ok) return null;
    if (r.data) return new Blob([b64(r.data)], { type: r.mime || 'application/octet-stream' });
    if (!r.size || !r.chunk) return null;
    const n = Math.ceil(r.size / r.chunk), parts = new Array(n);
    let next = 0, done = 0, failed = false;
    onProg && onProg(0);
    const worker = async () => {
      while (!failed && next < n && alive()) {
        const i = next++, s = i * r.chunk, e = Math.min(r.size, s + r.chunk) - 1;
        let x = null;
        for (let tries = 0; tries < 3 && !x && alive(); tries++) { x = await proxyGet(`${base}&start=${s}&end=${e}`, 120000); if (!x || !x.ok || !x.data) x = null; }
        if (!x) { failed = true; return; }
        parts[i] = b64(x.data); done++; onProg && onProg(done / n);
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, n) }, worker));
    if (failed || !alive() || done < n) return null;
    return new Blob(parts, { type: r.mime || 'application/octet-stream' });
  }

  /* ---------- صورة الغلاف (مثل تيليجرام ومشغل الجوال) ---------- */
  // الأولوية: غلاف مضمّن في ملف MP3 ← صورة يوتيوب ← الصورة المصغرة من Drive ← شعار القناة
  const noThumb = new Set();   // صور ما لها نسخة (ملفات صوت بدون صورة) حتى ما نعيد طلبها
  function thumbOf(item) {
    if (!item) return '';
    if (item.cover) return item.cover;
    const y = ytId(item.video), d = driveId(item.file);
    const u = y ? 'https://i.ytimg.com/vi/' + y + '/hqdefault.jpg' : d ? 'https://drive.google.com/thumbnail?id=' + d + '&sz=w400' : '';
    if (u) return noThumb.has(u) ? '' : u;
    const me = mEntry(item.file); if (me && me.thumb) return me.thumb;   // صورة جاهزة من نسخة GitHub
    const dv = directVideo(item), f = dv && frames.get(dv);
    return typeof f === 'string' && f !== 'raw' ? f : '';
  }
  // فيديو برابط مباشر (Catbox، File Garden، أي موقع): نأخذ لقطة من الفيديو نفسه
  const frames = new Map();   // الرابط ← صورة (dataURL) | 'raw' (الموقع ما يسمح بنسخ اللقطة، نعرض الفيديو نفسه) | Promise
  function directVideo(item) {
    const f = item && item.file;
    if (!f || ytId(item.video) || driveId(f) || kindOf(f) === 'audio') return '';
    return kindOf(f) === 'video' || !/\.[a-z0-9]{2,4}(?:[?#]|$)/i.test(f.split('/').pop()) ? f : '';
  }
  const frameQueue = []; let frameBusy = 0; const frameActive = new Set();
  // مشغّل ملف مباشر (Catbox وغيره) شغال أو يحمّل: نوقف تحميل لقطات القائمة عشان ما تزاحمه على النت وتسبب تقطيع
  const busy = () => !!(media && !media.isYT && (!media.paused || screen.classList.contains('loading')));
  function frameNext() {
    while (frameBusy < 2 && frameQueue.length && !busy()) frameOne();
  }
  function frameOne() {
    frameBusy++;
    const job = frameQueue.shift(), [url, done] = job;
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.crossOrigin = 'anonymous';
    let fin = false;
    const stop = () => { clearTimeout(t); v.onerror = v.onloadedmetadata = v.onseeked = null; v.removeAttribute('src'); try { v.load(); } catch (e) {} frameActive.delete(a); frameBusy--; };
    const end = r => {
      if (fin) return; fin = true; stop();
      frames.set(url, r); done(r); frameNext();
    };
    // إيقاف مؤقت (بدأ التشغيل): نرجّع اللقطة للطابور بدل ما نعتبرها فاشلة
    const a = { abort: () => { if (fin) return; fin = true; stop(); frameQueue.unshift(job); } };
    frameActive.add(a);
    const t = setTimeout(() => end('raw'), 15000);
    v.onerror = () => end('raw');
    v.onloadedmetadata = () => { if (!v.videoWidth) { end(null); return; } v.currentTime = Math.min(1.5, (v.duration || 3) / 3); };
    v.onseeked = () => {
      try {
        const w = 320, h = Math.round(w * v.videoHeight / v.videoWidth) || 180, c = document.createElement('canvas');
        c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h);
        end(c.toDataURL('image/jpeg', .75));
      } catch (e) { end('raw'); }
    };
    v.src = mirror(url);
  }
  function grabFrame(url) {
    const f = frames.get(url);
    if (f !== undefined) return f instanceof Promise ? f : Promise.resolve(f);
    const p = new Promise(done => { frameQueue.push([url, done]); frameNext(); });
    frames.set(url, p); return p;
  }
  // قراءة صورة الغلاف المضمّنة في ملف MP3 (ID3v2 APIC)
  async function id3Cover(blob) {
    try {
      const h = new Uint8Array(await blob.slice(0, 10).arrayBuffer());
      if (h[0] !== 0x49 || h[1] !== 0x44 || h[2] !== 0x33 || h[3] < 3) return null;
      const ver = h[3], ss = (a, i) => (a[i] & 127) << 21 | (a[i + 1] & 127) << 14 | (a[i + 2] & 127) << 7 | (a[i + 3] & 127);
      const be = (a, i) => ((a[i] << 24) >>> 0) + (a[i + 1] << 16) + (a[i + 2] << 8) + a[i + 3];
      const b = new Uint8Array(await blob.slice(10, 10 + ss(h, 6)).arrayBuffer());
      let p = 0;
      if (h[5] & 0x40) p = ver === 4 ? ss(b, 0) : be(b, 0) + 4;
      while (p + 10 <= b.length) {
        const id = String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
        if (!/^[A-Z0-9]{4}$/.test(id)) break;
        const size = ver === 4 ? ss(b, p + 4) : be(b, p + 4), s = p + 10, end = Math.min(b.length, s + size);
        if (id === 'APIC') {
          const enc = b[s]; let q = s + 1;
          let z = b.indexOf(0, q); if (z < 0) return null;
          let mime = new TextDecoder().decode(b.subarray(q, z)).toLowerCase() || 'image/jpeg';
          if (!mime.includes('/')) mime = 'image/' + (mime === 'jpg' ? 'jpeg' : mime);
          q = z + 2; // نهاية نوع الملف + نوع الصورة
          if (enc === 1 || enc === 2) { while (q + 1 < end && (b[q] || b[q + 1])) q += 2; q += 2; } else { while (q < end && b[q]) q++; q++; }
          return q < end ? new Blob([b.slice(q, end)], { type: mime }) : null;
        }
        p = s + size;
      }
    } catch (e) {}
    return null;
  }
  // يضع الصورة في القرص والمشغل المصغّر، ويرجع لشعار القناة إذا ما فيه صورة
  function paintArt() {
    const t = thumbOf(cur), logo = (curCh && (curCh.art || curCh.logo)) || '';
    const set = (img, holder) => {
      if (!img) return;
      img.onerror = () => { img.onerror = null; img.onload = null; if (t) noThumb.add(t); holder && holder.classList.remove('cover'); if (logo) { img.src = logo; img.hidden = false; } else img.hidden = true; };
      // الصورة الطولية (مثل شعار راديو دال داخل ملف MP3) تُعرض كاملة مثل الشعار بدل قصّها
      img.onload = () => { if (t && holder && img.naturalWidth) holder.classList.toggle('cover', !isTall(img)); };
      holder && holder.classList.toggle('cover', !!t);
      img.hidden = !(t || logo); img.src = t || logo;
      if (t && img.complete && img.naturalWidth) img.onload();   // نفس الصورة محمّلة من قبل: ما يتكرر حدث التحميل
    };
    set($('mpMiniArt'), $('mpMiniArt').parentNode);
    const disc = screen.querySelector('.disc');
    if (disc) {
      let img = disc.querySelector('img'); if (!img) { img = document.createElement('img'); img.alt = ''; disc.appendChild(img); }
      set(img, disc);
      const glow = screen.querySelector('.glow'); if (glow) glow.style.backgroundImage = (t || logo) ? `url("${t || logo}")` : '';
    }
    mediaSession();
  }

  // أي صورة غير عريضة (شعار طولي أو مربع مثل شعار راديو دال) تُعرض كاملة على خلفية بيضاء بدل قصّها
  const isTall = img => img.naturalWidth / img.naturalHeight < 1.2;

  /* ---------- واجهة التحكم ---------- */
  function paintPlay() {
    const paused = !media || media.paused;
    syncPip(paused);
    if (busy()) frameActive.forEach(a => a.abort()); else frameNext();
    screen.classList.toggle('paused', paused);
    const ic = `<i class="fa-solid fa-${paused ? 'play' : 'pause'}"></i>`;
    $('mpPlay').innerHTML = ic; $('mpMiniPlay').innerHTML = ic;
    $('mpPlay').setAttribute('aria-label', paused ? 'تشغيل' : 'إيقاف مؤقت');
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = paused ? 'paused' : 'playing';
    api.onChange && api.onChange(cur);
  }
  function paintTime() {
    if (!media) return;
    const d = media.duration, c = media.currentTime, p = isFinite(d) && d ? c / d * 100 : 0;
    $('mpDone').style.width = p + '%'; $('mpThumb').style.left = p + '%'; $('mpMiniLine').style.width = p + '%';
    $('mpCur').textContent = fmt(c); $('mpDur').textContent = fmt(d);
    try { const b = media.buffered; if (b.length && d) $('mpBuf').style.width = (b.end(b.length - 1) / d * 100) + '%'; } catch (e) {}
  }
  const toggle = () => { if (!media) return; wasPaused = !media.paused; if (media.isYT) ytWant = media.paused; media.paused ? media.play().catch(() => {}) : media.pause(); };
  const seekBy = s => { if (media && isFinite(media.duration)) media.currentTime = Math.max(0, Math.min(media.duration, media.currentTime + s)); };
  function flash(side, text) { const el = screen.querySelector('.mp-flash.' + side); if (!el) return; el.textContent = text; el.classList.add('on'); clearTimeout(el.t); el.t = setTimeout(() => el.classList.remove('on'), 500); }

  function mediaSession() {
    if (!('mediaSession' in navigator) || !cur) return;
    try {
      const art = [], t = thumbOf(cur);
      if (t) art.push({ src: new URL(t, location.href).href, sizes: '512x512' });
      if (curCh && (curCh.art || curCh.logo)) art.push({ src: new URL(curCh.art || curCh.logo, location.href).href, sizes: '512x512' });
      navigator.mediaSession.metadata = new MediaMetadata({
        title: cur.title || '', artist: (curCh && curCh.name) || 'صوتيات المجد', album: 'صوتيات المجد', artwork: art
      });
      const h = { play: () => { if (media && media.isYT) ytWant = true; media && media.play(); }, pause: () => { if (media && media.isYT) ytWant = false; media && media.pause(); }, seekbackward: () => seekBy(-10), seekforward: () => seekBy(10),
        seekto: e => { if (media && e.seekTime != null) media.currentTime = e.seekTime; } };
      for (const k in h) { try { navigator.mediaSession.setActionHandler(k, h[k]); } catch (e) {} }
    } catch (e) {}
  }

  /* ---------- ملء الشاشة ---------- */
  const isFs = () => (document.fullscreenElement || document.webkitFullscreenElement) === screen;
  // يظهر أزرار التحكم في ملء الشاشة لثلاث ثوانٍ (أو يخفيها)
  function peek(on) {
    clearTimeout(screen.pk); screen.classList.toggle('peek', !!on);
    if (on) screen.pk = setTimeout(() => screen.classList.remove('peek'), 3000);
  }
  // يرجّع أزرار التحكم لمكانها تحت الشاشة ويخرج من ملء الشاشة (قبل تغيير محتوى الشاشة حتى ما تنحذف معه)
  function leaveFs() {
    if (ctrl.parentNode === screen) screen.after(ctrl);
    screen.classList.remove('fs'); peek(false);
    if (isFs()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} }
  }
  function onFs() {
    const fs = isFs(), o = window.screen.orientation;
    screen.classList.toggle('fs', fs);
    if (fs) {
      screen.appendChild(ctrl); peek(true);
      // الفيديو العريض يقلب الجوال أفقيًا تلقائيًا (أندرويد)
      if (o && o.lock && media && media.videoWidth > media.videoHeight) o.lock('landscape').catch(() => {});
    } else {
      if (ctrl.parentNode === screen) screen.after(ctrl);
      peek(false);
      try { o && o.unlock && o.unlock(); } catch (e) {}
    }
    const f = $('mpFull');
    if (f) { f.innerHTML = `<i class="fa-solid fa-${fs ? 'compress' : 'expand'}"></i>`; f.setAttribute('aria-label', fs ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'); }
  }
  document.addEventListener('fullscreenchange', onFs);
  document.addEventListener('webkitfullscreenchange', onFs);
  // أي لمس لأزرار التحكم في ملء الشاشة يبقيها ظاهرة
  ctrl.addEventListener('pointerdown', () => { if (isFs()) peek(true); });

  function attach(src, kind) {
    const tk = token;
    leaveFs();
    screen.className = 'mp-screen loading paused' + (kind === 'audio' ? ' audio' : '');
    screen.innerHTML = `<video playsinline preload="auto" disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback nofullscreen" draggable="false"></video>
      <div class="mp-art"><div class="glow"></div><div class="grain"></div><div class="stage"><span class="ring"></span><span class="ring r2"></span><span class="halo"></span><div class="disc"><img alt=""></div></div><div class="mp-eq"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>
      <div class="mp-big"><i class="fa-solid fa-play"></i></div><div class="mp-spin"></div>
      <div class="mp-flash l"></div><div class="mp-flash r"></div>
      <div class="mp-corner"><button id="mpMute" aria-label="كتم الصوت"><i class="fa-solid fa-volume-high"></i></button>${kind !== 'audio' ? '<button id="mpFull" aria-label="ملء الشاشة"><i class="fa-solid fa-expand"></i></button>' : ''}</div>`;
    paintArt();

    media = screen.querySelector('video');
    const poster = thumbOf(cur); if (poster && kind !== 'audio') media.poster = poster;
    media.src = src;
    media.playbackRate = rates[rateIdx]; media.loop = $('mpLoop').classList.contains('on');
    ctrl.hidden = false;
    media.addEventListener('loadedmetadata', () => {
      if (tk !== token) return;
      const k = media.videoWidth > 0 ? 'video' : 'audio';
      if (!kindOf(cur.file || '') || blobUrl) setButtons(k);
      screen.classList.toggle('audio', k === 'audio');
      if (k === 'audio') { const f = $('mpFull'); f && f.remove(); }
      paintTime();
    });
    ['waiting', 'loadstart'].forEach(ev => media.addEventListener(ev, () => screen.classList.add('loading')));
    ['canplay', 'playing', 'error'].forEach(ev => media.addEventListener(ev, () => screen.classList.remove('loading')));
    media.addEventListener('play', paintPlay); media.addEventListener('pause', paintPlay); media.addEventListener('ended', paintPlay);
    media.addEventListener('timeupdate', paintTime); media.addEventListener('progress', paintTime); media.addEventListener('durationchange', paintTime);
    // نقرة: تشغيل/إيقاف · نقرتان على الجانب: تقديم/رجوع 10 ثوان
    let last = 0;
    screen.addEventListener('click', e => {
      if (e.target.closest('.mp-corner, .mp-ctrl')) return;
      const now = Date.now(), r = screen.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
      if (now - last < 300 && (x < .35 || x > .65)) { clearTimeout(screen.t); const back = x < .35; seekBy(back ? -10 : 10); flash(back ? 'l' : 'r', back ? '−10' : '+10'); if (isFs()) peek(true); last = 0; return; }
      last = now; clearTimeout(screen.t);
      // في ملء الشاشة: أول نقرة أثناء التشغيل تُظهر أزرار التحكم فقط، والنقرة التالية توقف
      if (isFs() && media && !media.paused && !screen.classList.contains('peek')) { screen.t = setTimeout(() => peek(true), 220); return; }
      screen.t = setTimeout(() => { toggle(); if (isFs()) peek(true); }, 220);
    });
    const mute = $('mpMute');
    mute.onclick = () => { media.muted = !media.muted; mute.innerHTML = `<i class="fa-solid fa-volume-${media.muted ? 'xmark' : 'high'}"></i>`; };
    addPipBtn(screen.querySelector('.mp-corner'));
    const full = $('mpFull');
    if (full) full.onclick = () => { const el = screen; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => { media.webkitEnterFullscreen && media.webkitEnterFullscreen(); }); else if (media.webkitEnterFullscreen) media.webkitEnterFullscreen(); };
    mediaSession();
    if (autoplay) media.play().catch(() => paintPlay());
    paintTime(); paintPlay();
    return media;
  }

  function showFrame(html) {
    leaveFs();
    media = null; ctrl.hidden = true;
    screen.className = 'mp-screen'; screen.innerHTML = html;
    paintPlay();
  }

  // تشغيل Drive مباشرة مثل كات بوكس: يرجع true إذا بدأ الملف يعمل، وfalse إذا فشل فنعود للطريقة الاحتياطية
  function driveDirect(item, tk) {
    return new Promise(resolve => {
      // رابط البث المباشر لـ Drive (نطاق المحتوى، يتجاوز صفحة التأكيد)
      const id = driveId(item.file);
      const m = attach('https://drive.usercontent.google.com/download?id=' + id + '&export=download&confirm=t', 'video');
      setButtons(null);
      m.addEventListener('loadedmetadata', () => {
        if (tk !== token || media !== m) return resolve(true);
        const isVideo = !!m.videoWidth;
        screen.classList.toggle('audio', !isVideo);
        setButtons(isVideo ? 'video' : 'audio');
        resolve(true);
      }, { once: true });
      // الفشل قبل بدء الملف فقط يعني الرجوع للطريقة الاحتياطية؛ بعد بدء التشغيل لا نغيّر الواجهة
      m.addEventListener('error', () => {
        if (tk === token && media === m && m.readyState < 1) { toast('تشخيص Drive: كود الخطأ ' + (m.error ? m.error.code : '?')); media = null; return resolve(false); }
        resolve(true);
      }, { once: true });
    });
  }

  async function render(item, ch) {
    const tk = ++token;
    leaveFs();
    if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
    const yt = ytId(item.video), dId = driveId(item.file);
    if (yt) {
      // يوتيوب يُدار بنفس أزرار المشغل (تشغيل/إيقاف، التقديم، السرعة، المشغل المصغّر)
      setButtons(item.file ? kindOf(item.file) : 'yt');
      screen.className = 'mp-screen loading paused'; screen.innerHTML = '<div id="mpYT"></div><div class="mp-spin"></div><div class="mp-corner"></div>'; addPipBtn(screen.querySelector('.mp-corner')); ctrl.hidden = false;
      media = null; paintTime(); paintPlay();
      try { await loadYT(); } catch (e) { if (tk === token) showFrame('<div class="mp-msg">تعذر تحميل مشغل يوتيوب، تحقق من الاتصال</div>'); return; }
      if (tk !== token) return;
      const player = new YT.Player('mpYT', {
        // نفس تضمين «شارات دراما المجد» (youtube.com وليس youtube-nocookie): يحمل حساب يوتيوب المسجّل في المتصفح،
        // وهذا اللي يخلي التشغيل يكمّل في الخلفية بعد الخروج من الموقع أو قفل الشاشة
        videoId: yt, host: 'https://www.youtube.com',
        playerVars: { autoplay: autoplay ? 1 : 0, rel: 0, modestbranding: 1, playsinline: 1, enablejsapi: 1, origin: location.origin },
        events: {
          onReady: () => { if (tk !== token) return; media = ytAdapter(player); media.playbackRate = rates[rateIdx]; media.loop = $('mpLoop').classList.contains('on'); screen.classList.remove('loading'); if (autoplay) player.playVideo(); paintTime(); paintPlay(); },
          onStateChange: e => {
            if (tk !== token) return;
            // التشغيل في الخلفية: المتصفح يوقف فيديو يوتيوب عند قفل الشاشة أو الخروج، فنعيد تشغيله إذا كان المستخدم مشغّله
            if (e.data === 1) ytWant = true;
            else if (e.data === 2 && !document.hidden && Date.now() - ytHiddenAt > 1500) ytWant = false;
            else if (e.data === 2 && (document.hidden || Date.now() - ytHiddenAt < 1500) && ytWant) { ytKick(player); }
            screen.classList.toggle('loading', e.data === 3);
            if (e.data === 0 && media && media.loop) { player.seekTo(0, true); player.playVideo(); }
            paintTime(); paintPlay();
          },
          onError: () => { if (tk === token) { screen.classList.remove('loading'); toast('هذا الفيديو لا يسمح صاحبه بتشغيله خارج يوتيوب'); } }
        }
      });
      return;
    }
    if (!item.file) { showFrame('<div class="mp-msg">لا يوجد رابط لهذه الشارة بعد</div>'); setButtons(null); return; }
    const known = kindOf(item.file);
    setButtons(known);
    if (dId) {
      // أولًا: تشغيل مباشر مثل كات بوكس (Drive يبثّ الملف عبر رابط التحميل المباشر)
      if (await driveDirect(item, tk)) return;
      if (tk !== token) return;
      // إن تعذّر البث المباشر (ملف كبير يطلب تأكيد فحص الفيروسات مثلًا): نجلب الملف عبر السكربت، وإن تعذر نعرض مشغّل Drive
      screen.className = 'mp-screen loading audio paused'; ctrl.hidden = true;
      const th = thumbOf(item);
      screen.innerHTML = (th ? `<img class="mp-poster" src="${th}" alt="" onerror="MajdPlayer.noThumb(this)">` : '') + '<div class="mp-spin"></div><div class="mp-load" id="mpLoad"></div>';
      const blob = await driveBlob(dId, () => tk === token, p => { const el = $('mpLoad'); if (el && tk === token) el.textContent = 'جاري التحميل ' + Math.round(p * 100) + '%'; });
      if (tk !== token) return;
      if (blob) {
        blobUrl = URL.createObjectURL(blob);
        const k = /^video\//.test(blob.type) ? 'video' : /^audio\//.test(blob.type) ? 'audio' : null;
        setButtons(k);
        attach(blobUrl, k || 'video');
        if (k !== 'video' && !item.cover) id3Cover(blob).then(c => {
          if (!c || item.cover) return;
          item.cover = URL.createObjectURL(c);   // يبقى محفوظ للقائمة طول الجلسة
          if (cur === item) paintArt();
          api.onChange && api.onChange(cur);
        });
      } else {
        showFrame(`<iframe src="https://drive.google.com/file/d/${dId}/preview" allow="autoplay; fullscreen" allowfullscreen></iframe>`);
        screen.classList.add('drive');   // إطار Drive يحتوي شريط علوي خاص به: نقصّه ليبقى الفيديو 16:9 كاملًا
        setButtons(null);
      }
      return;
    }
    const src = direct(item.file), orig = (item.file || '').trim();
    const m = attach(src, known || 'video');
    // لو النسخة على GitHub ما اشتغلت في هذا المتصفح نرجع للرابط الأصلي تلقائيًا
    if (m && src !== orig) m.addEventListener('error', () => {
      if (tk !== token || media !== m || m.dataset.fb) return;
      m.dataset.fb = '1'; const t = m.currentTime || 0;
      m.addEventListener('loadedmetadata', () => { try { m.currentTime = t; } catch (e) {} if (autoplay) m.play().catch(() => paintPlay()); }, { once: true });
      m.src = orig;
    });
    if (m) m.addEventListener('playing', () => bufferFull(src, tk), { once: true }); else bufferFull(src, tk);
  }

  /* ---------- تحميل الملف كامل في الخلفية (Catbox وغيره) ----------
     التشغيل يبدأ فورًا من الرابط، وبالتوازي نحمّل الملف كامل للذاكرة. أول ما يقف الفيديو للتحميل (تهنيق)
     نحوّله للنسخة المحمّلة من نفس الثانية، فيكمل بدون أي توقف لين النهاية */
  let bufCtl = null;
  async function bufferFull(url, tk) {
    if (!/^https?:/i.test(url) || /youtu|drive\.google/i.test(url)) return;
    const ctl = new AbortController(); bufCtl = ctl;
    try {
      const r = await fetch(url, { signal: ctl.signal, mode: 'cors', cache: 'force-cache' });
      if (!r.ok) return;
      const len = +r.headers.get('content-length') || 0;
      if (len > 200e6) { ctl.abort(); return; }   // ملف ضخم: نكتفي بالتشغيل المباشر
      const blob = await r.blob();
      if (tk !== token || !media || media.isYT) return;
      const bu = URL.createObjectURL(blob);
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      blobUrl = bu;
      const swap = () => {
        if (tk !== token || !media || media.isYT || media.src === bu) return;
        const t = media.currentTime || 0, play = !media.paused || (screen.classList.contains('loading') && autoplay && !wasPaused);
        const m = media;
        m.addEventListener('loadedmetadata', () => {
          if (m !== media) return;
          try { m.currentTime = t; } catch (e) {}
          if (play) m.play().catch(() => paintPlay());
        }, { once: true });
        m.src = bu;
      };
      // نبدّل الآن لو الفيديو واقف يحمّل أو موقوف، وإلا عند أول توقف للتحميل
      if (media.paused || screen.classList.contains('loading')) swap();
      else media.addEventListener('waiting', swap, { once: true });
    } catch (e) { /* الموقع ما يسمح بالتحميل (CORS) أو انقطع: يبقى التشغيل المباشر */ }
  }
  let wasPaused = false;

  /* ---------- نافذة ضمن النافذة (فيديو وصوت ويوتيوب) ----------
     الفيديو: نافذة الفيديو نفسه. الصوت ويوتيوب: نرسم صورة الشارة واسمها وتقدّمها على لوحة ونعرضها في النافذة،
     وزر التشغيل/الإيقاف فيها يتحكم بالصوت الأصلي */
  const pipOK = !!((document.pictureInPictureEnabled || HTMLVideoElement.prototype.webkitSetPresentationMode));
  let pipV = null, pipTimer = null, pipArt = null, pipArtFor = null;
  function addPipBtn(corner) {
    if (!pipOK || !corner) return;
    const b = document.createElement('button'); b.id = 'mpPip'; b.title = b.ariaLabel = 'نافذة ضمن النافذة';
    b.setAttribute('aria-label', 'نافذة ضمن النافذة'); b.innerHTML = '<i class="fa-solid fa-clone"></i>';
    b.onclick = e => { e.stopPropagation(); togglePip(); };
    corner.appendChild(b);
  }
  const inPip = v => v && (document.pictureInPictureElement === v || v.webkitPresentationMode === 'picture-in-picture');
  function enterPip(v) {
    if (v.requestPictureInPicture && document.pictureInPictureEnabled) return v.requestPictureInPicture();
    if (v.webkitSetPresentationMode) { v.webkitSetPresentationMode('picture-in-picture'); return Promise.resolve(); }
    return Promise.reject(new Error('pip'));
  }
  function exitPip(v) {
    if (document.pictureInPictureElement) return document.exitPictureInPicture().catch(() => {});
    if (v && v.webkitSetPresentationMode) v.webkitSetPresentationMode('inline');
    return Promise.resolve();
  }
  async function togglePip() {
    if (!media) return;
    if (inPip(pipV) || inPip(media.tagName === 'VIDEO' ? media : null)) { exitPip(inPip(pipV) ? pipV : media); return; }
    try {
      if (media.tagName === 'VIDEO' && media.videoWidth > 0) await enterPip(media);
      else await artPip();
    } catch (e) { toast('نافذة ضمن النافذة غير متاحة في هذا المتصفح'); }
  }
  function loadArt() {
    if (pipArtFor === cur) return; pipArtFor = cur; pipArt = null;
    const it = cur, t = thumbOf(cur), logo = (curCh && (curCh.art || curCh.logo)) || '';
    const tryImg = (src, next) => { if (!src) { next && next(); return; } const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => { if (pipArtFor === it) pipArt = i; }; i.onerror = () => next && next(); i.src = src; };
    tryImg(t, () => tryImg(logo));
  }
  function drawPip(g, W, H) {
    const col = getComputedStyle(document.documentElement).getPropertyValue('--pc').trim() || '#18a558';
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, col); bg.addColorStop(1, '#0b0f14');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    loadArt();
    const box = H * .6, x = (W - box) / 2, y = H * .08;
    if (pipArt) {
      const r = Math.min(box / pipArt.naturalWidth, box / pipArt.naturalHeight), w = pipArt.naturalWidth * r, h = pipArt.naturalHeight * r;
      g.save(); g.beginPath(); g.roundRect ? g.roundRect(x, y, box, box, 28) : g.rect(x, y, box, box); g.clip();
      g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x, y, box, box);
      g.drawImage(pipArt, x + (box - w) / 2, y + (box - h) / 2, w, h); g.restore();
    }
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.direction = 'rtl';
    g.font = `bold ${Math.round(H * .065)}px MajdCustomFont, Tahoma, sans-serif`;
    let title = (cur && cur.title) || ''; while (title.length > 4 && g.measureText(title).width > W * .9) title = title.slice(0, -2);
    if (title !== ((cur && cur.title) || '')) title += '…';
    g.fillText(title, W / 2, H * .78);
    g.globalAlpha = .75; g.font = `${Math.round(H * .045)}px MajdCustomFont, Tahoma, sans-serif`;
    g.fillText((curCh && curCh.name) || '', W / 2, H * .86); g.globalAlpha = 1;
    const d = media && media.duration, c = media && media.currentTime;
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(W * .08, H * .92, W * .84, 6);
    if (d && isFinite(d)) { g.fillStyle = '#fff'; g.fillRect(W * .92 - W * .84 * (c / d), H * .92, W * .84 * (c / d), 6); }
  }
  async function artPip() {
    endArtPip();
    const W = 640, H = 640, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); drawPip(g, W, H);
    if (!c.captureStream) throw new Error('no stream');
    const v = document.createElement('video'); pipV = v;
    v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.disableRemotePlayback = true;
    v.style.cssText = 'position:fixed;width:2px;height:2px;opacity:0;pointer-events:none;bottom:0;left:0';
    document.body.appendChild(v);
    v.srcObject = c.captureStream(10);
    pipTimer = setInterval(() => drawPip(g, W, H), 250);
    v.addEventListener('pause', () => { if (pipV === v && inPip(v) && media && !media.paused) { if (media.isYT) ytWant = false; media.pause(); } });
    v.addEventListener('play', () => { if (pipV === v && media && media.paused) { if (media.isYT) ytWant = true; media.play().catch(() => {}); } });
    const leave = () => setTimeout(() => { if (pipV === v && !inPip(v)) endArtPip(); }, 300);
    v.addEventListener('leavepictureinpicture', leave);
    v.addEventListener('webkitpresentationmodechanged', leave);
    await v.play();
    if (media && media.paused) v.pause();
    await enterPip(v);
  }
  function endArtPip() {
    if (pipTimer) { clearInterval(pipTimer); pipTimer = null; }
    if (pipV) { const v = pipV; pipV = null; try { v.srcObject && v.srcObject.getTracks().forEach(t => t.stop()); } catch (e) {} v.remove(); }
  }
  function syncPip(paused) {
    if (!pipV || !inPip(pipV)) return;
    if (paused && !pipV.paused) pipV.pause(); else if (!paused && pipV.paused) pipV.play().catch(() => {});
  }

  function stopMedia() {
    ytWant = false;
    if (bufCtl) { try { bufCtl.abort(); } catch (e) {} bufCtl = null; }
    leaveFs();
    if (media && media.isYT) { media.destroy(); media = null; screen.innerHTML = ''; return; }
    if (media) { media.pause(); media.removeAttribute('src'); try { media.load(); } catch (e) {} }
    const f = screen.querySelector('iframe'); if (f) f.src = 'about:blank';
    media = null;
  }

  /* ---------- يوتيوب ---------- */
  function loadYT() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    return loadYT.p || (loadYT.p = new Promise((ok, no) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev && prev(); ok(); };
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => { loadYT.p = null; no(new Error('yt')); };
      document.head.appendChild(s);
      setTimeout(() => no(new Error('timeout')), 15000);
    }));
  }
  let ytWant = false, ytHiddenAt = 0;
  function ytKick(p) {
    [60, 400, 1200].forEach(ms => setTimeout(() => { try { if (ytWant && media && media.isYT && p.getPlayerState && p.getPlayerState() !== 1) p.playVideo(); } catch (e) {} }, ms));
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { ytHiddenAt = Date.now(); if (ytWant && media && media.isYT) ytKick(media.yt); }
  });
  function ytAdapter(p) {
    let loopOn = false; const timer = setInterval(paintTime, 500);
    const st = () => (p.getPlayerState ? p.getPlayerState() : -1);
    return {
      isYT: true, yt: p,
      get paused() { const x = st(); return !(x === 1 || x === 3); },
      get currentTime() { return p.getCurrentTime ? p.getCurrentTime() : 0; },
      set currentTime(t) { p.seekTo(t, true); },
      get duration() { const d = p.getDuration ? p.getDuration() : 0; return d || NaN; },
      get buffered() { const d = this.duration, f = p.getVideoLoadedFraction ? p.getVideoLoadedFraction() : 0; return { length: 1, end: () => f * d }; },
      set playbackRate(r) { try { p.setPlaybackRate(r); } catch (e) {} },
      get loop() { return loopOn; }, set loop(v) { loopOn = v; },
      get muted() { return p.isMuted ? p.isMuted() : false; }, set muted(v) { v ? p.mute() : p.unMute(); },
      play() { p.playVideo(); return Promise.resolve(); },
      pause() { p.pauseVideo(); },
      destroy() { clearInterval(timer); try { p.destroy(); } catch (e) {} }
    };
  }

  /* ---------- شريط التقدم ---------- */
  const seek = $('mpSeek');
  function seekTo(e) {
    if (!media || !isFinite(media.duration)) return;
    const r = seek.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    media.currentTime = x * media.duration; paintTime();
  }
  seek.addEventListener('pointerdown', e => { seek.setPointerCapture(e.pointerId); seek.classList.add('drag'); seekTo(e); });
  seek.addEventListener('pointermove', e => { if (seek.classList.contains('drag')) seekTo(e); });
  seek.addEventListener('pointerup', () => seek.classList.remove('drag'));
  seek.addEventListener('keydown', e => { if (e.key === 'ArrowRight') seekBy(5); if (e.key === 'ArrowLeft') seekBy(-5); });

  document.querySelectorAll('.mp-row button').forEach(b => b.addEventListener('pointerdown', () => { b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap'); setTimeout(() => b.classList.remove('tap'), 30); }));
  const rates = [1, 1.25, 1.5, 2, 0.75];
  let rateIdx = 0;
  $('mpPlay').onclick = toggle;
  $('mpBack').onclick = () => seekBy(-10);
  $('mpFwd').onclick = () => seekBy(10);
  $('mpRate').onclick = () => { rateIdx = (rateIdx + 1) % rates.length; $('mpRate').textContent = rates[rateIdx] + '×'; if (media) media.playbackRate = rates[rateIdx]; };
  $('mpLoop').onclick = () => { const b = $('mpLoop'); b.classList.toggle('on'); if (media) media.loop = b.classList.contains('on'); toast(b.classList.contains('on') ? 'التكرار مفعّل' : 'التكرار متوقف'); };

  /* ---------- الواجهة العامة ---------- */
  api.open = function (item, ch, opts) {
    if (!cur || cur !== item) {
      autoplay = !(opts && opts.autoplay === false);
      wasPaused = false;
      stopMedia(); fileCache = null;
      cur = item; curCh = ch || null;
      document.documentElement.style.setProperty('--pc', (ch && ch.c) || '#18a558');
      $('mpTitle').textContent = item.title || '';
      $('mpSub').textContent = (ch && ch.name) || '';
      $('mpMiniTitle').textContent = item.title || '';
      $('mpMiniSub').textContent = (ch && ch.name) || '';
      render(item, ch);
      paintArt();
      paintFav();
    }
    sheet.inert = false; sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false'); mini.classList.remove('show');
    api.onChange && api.onChange(cur);
  };
  api.minimize = function () { sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); sheet.inert = true; if (cur) mini.classList.add('show'); };
  api.close = function () {
    if (inPip(pipV)) exitPip(pipV); endArtPip();
    setTimeout(frameNext, 0);
    stopMedia(); token++; fileCache = null;
    if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
    screen.innerHTML = ''; cur = null; curCh = null;
    sheet.classList.remove('open'); mini.classList.remove('show');
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
    api.onChange && api.onChange(null);
  };
  api.current = () => cur;
  api.isPlaying = () => !!(media && !media.paused);
  api.toggle = () => { toggle(); };
  api.toast = toast;
  api.ytId = ytId;
  api.kindOf = kindOf;
  api.thumb = thumbOf;
  api.canFrame = item => !!directVideo(item) && !frames.has(directVideo(item));
  api.frame = item => { const dv = directVideo(item); return dv ? grabFrame(dv) : Promise.resolve(null); };
  // إلغاء اللقطات اللي ما بدأت بعد (عند الخروج من القناة) حتى ما تزحم الشبكة والجوال
  api.busy = busy;
  api.cancelFrames = () => { frameQueue.splice(0).forEach(([url]) => frames.delete(url)); };
  api.rawFrame = item => { const dv = directVideo(item); return dv && frames.get(dv) === 'raw' ? mirror(dv) : ''; };
  api.noThumb = img => { noThumb.add(img.getAttribute('src')); img.parentNode && img.parentNode.classList.remove('th'); img.remove(); };
  api.refreshFav = paintFav;
  api.proxy = DRIVE_PROXY;   // سكربت قوقل (يُستخدم أيضًا لجلب صور حسابات فريق العمل)
  api.fitThumb = img => { if (img.naturalWidth && isTall(img)) img.parentNode && img.parentNode.classList.add('fit'); };

  $('mpMin').onclick = api.minimize;
  $('mpClose').onclick = api.close;
  // أزرار التحميل: ملف مباشر يُحفظ فورًا بدل فتح صفحة الموقع المستضيف
  ['mpMp4', 'mpMp3'].forEach(id => $(id).addEventListener('click', e => {
    const b = e.currentTarget;
    if (b.dataset.convert) { e.preventDefault(); convertToMp3(b); return; }
    const href = b.getAttribute('href') || '', name = b.getAttribute('download');
    if (!name || !href || href === '#') return;   // روابط خارجية (يوتيوب/Drive) تفتح كما هي
    e.preventDefault();
    saveFile(b, href, name, id === 'mpMp4' ? 'تحميل MP4' : 'تحميل MP3');
  }));
  $('mpFav').onclick = () => { if (cur && api.onFav) { api.onFav(cur); paintFav(); } };
  // مشاركة: نشارك رابط الشارة نفسها في موقعنا (سواء مشغل عادي أو يوتيوب)، والموقع يحدد شكل الرابط (api.shareUrl).
  // على الجوال تفتح قائمة المشاركة، وإلا ينسخ الرابط
  $('mpShare').onclick = async () => {
    if (!cur) return;
    const title = cur.title || 'شارة';
    const url = (api.shareUrl && api.shareUrl(cur)) || location.href.split('#')[0];
    try {
      if (navigator.share) { await navigator.share({ title, text: title + ' - صوتيات المجد', url }); return; }
      await navigator.clipboard.writeText(url); toast('تم نسخ الرابط');
    } catch (e) { if (e && e.name === 'AbortError') return; toast('تعذرت المشاركة'); }
  };
  sheet.addEventListener('click', e => { if (e.target === sheet) api.minimize(); });
  mini.addEventListener('click', e => {
    if (e.target.closest('#mpMiniClose')) { api.close(); return; }
    if (e.target.closest('#mpMiniPlay')) { if (media) toggle(); else if (cur) api.open(cur); return; }
    if (cur) api.open(cur);
  });
  addEventListener('keydown', e => {
    if (!sheet.classList.contains('open')) return;
    if (e.key === 'Escape') api.minimize();
    else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); toggle(); }
  });

  // منع قائمة الفيديو (الضغط المطوّل في الجوال / الزر الأيمن في اللابتوب): تنزيل الفيديو، نسخ الإطار، نافذة ضمن النافذة...
  // التحميل متاح من زري MP4 وMP3 في المشغل
  const noMenu = e => { if (e.target.closest && e.target.closest('video, .mp-screen, .mp-mini, .pl')) { e.preventDefault(); e.stopPropagation(); return false; } };
  document.addEventListener('contextmenu', noMenu, true);
  document.addEventListener('dragstart', noMenu, true);
  screen.addEventListener('contextmenu', e => e.preventDefault());

  window.MajdPlayer = api;
})();

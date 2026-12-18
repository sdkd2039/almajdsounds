// صوتيات المجد: يشغّل ملفات Google Drive داخل مشغل الموقع، ويطلع قائمة ملفات مجلد جاهزة للنسخ في الجدول.
// الملفات الصغيرة (الصوتيات غالبًا) تُرسل كاملة مرة وحدة، والكبيرة (الفيديو) تُرسل على أجزاء يجمعها الموقع.
// وصور حسابات «فريق العمل» (?avatar=المنصة&u=المعرّف): يجيب صورة الحساب ويرسلها كصورة جاهزة، وتُحفظ 6 ساعات.
// بعد تحديث الكود: نشر ← إدارة عمليات النشر ← تعديل ← إصدار جديد (حتى يبقى نفس الرابط)، ووافق على الصلاحيات الجديدة.
var SD_WHOLE = 6 * 1024 * 1024;   // حتى هذا الحجم يُرسل الملف كاملًا
var SD_CHUNK = 6 * 1024 * 1024;   // حجم الجزء الواحد للملفات الأكبر
var SD_MAX = 300 * 1024 * 1024;   // أكبر ملف مسموح
function doGet(e) { var p = (e && e.parameter) || {}; if (p.list) return sdList_(p); if (p.avatar) return sdAvatar_(p); var id = p.sound ? String(p.sound) : ""; if (!id) return sdReply_({ ok: true, service: "almajd-sounds", chunks: true }); if (!/^[\w-]{20,80}$/.test(id)) return sdReply_({ ok: false }); try { var file = DriveApp.getFileById(id); var access = file.getSharingAccess(); if (access !== DriveApp.Access.ANYONE_WITH_LINK && access !== DriveApp.Access.ANYONE) return sdReply_({ ok: false, error: "private" }); var mime = file.getMimeType(); if (!/^(audio|video)\//.test(mime)) return sdReply_({ ok: false, error: "type" }); var size = file.getSize(); if (size > SD_MAX) return sdReply_({ ok: false, error: "size" }); if (p.start != null && p.start !== "") return sdPart_(id, size, p); if (size <= SD_WHOLE) return sdReply_({ ok: true, mime: mime, name: file.getName(), size: size, data: Utilities.base64Encode(file.getBlob().getBytes()) }); return sdReply_({ ok: true, mime: mime, name: file.getName(), size: size, chunk: SD_CHUNK }); } catch (err) { return sdReply_({ ok: false }); } }
function sdPart_(id, size, p) { var s = parseInt(p.start, 10), en = parseInt(p.end, 10); if (!(s >= 0) || !(en >= s) || s >= size || en - s >= SD_CHUNK) return sdReply_({ ok: false, error: "range" }); en = Math.min(en, size - 1); var r = UrlFetchApp.fetch("https://www.googleapis.com/drive/v3/files/" + id + "?alt=media&supportsAllDrives=true", { headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken(), Range: "bytes=" + s + "-" + en }, muteHttpExceptions: true }); var code = r.getResponseCode(); if (code !== 206 && code !== 200) return sdReply_({ ok: false, error: "fetch" }); var bytes = r.getContent(); if (code === 200 && bytes.length > en - s + 1) bytes = bytes.slice(s, en + 1); return sdReply_({ ok: true, start: s, data: Utilities.base64Encode(bytes) }); }
function sdList_(p) { var id = String(p.list); if (!/^[\w-]{20,80}$/.test(id)) return sdText_("رابط المجلد غير صحيح"); try { var folder = DriveApp.getFolderById(id); var acc = folder.getSharingAccess(); if (acc !== DriveApp.Access.ANYONE_WITH_LINK && acc !== DriveApp.Access.ANYONE) return sdText_("المجلد خاص"); var ch = String(p.channel || ""), cat = String(p.cat || ""), rows = [], it = folder.getFiles(); while (it.hasNext()) { var f = it.next(); if (!/^(audio|video)\//.test(f.getMimeType())) continue; var name = f.getName().replace(/\.[a-z0-9]{2,4}$/i, "").replace(/[\t\r\n]+/g, " ").trim(); rows.push([name, ch, cat, "", "https://drive.google.com/file/d/" + f.getId() + "/view"]); } rows.sort(function (a, b) { return a[0].localeCompare(b[0], "ar"); }); return sdText_(rows.map(function (r) { return r.join("\t"); }).join("\n")); } catch (err) { return sdText_("تعذر فتح المجلد"); } }
function sdText_(s) { return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.TEXT); }
function sdReply_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

// صورة حساب التواصل لفريق العمل: إنستغرام من واجهته، وباقي المنصات من صورة المعاينة (og:image) في صفحة الحساب
var SD_AV_PAGES = { telegram: "https://t.me/", youtube: "https://www.youtube.com/@", tiktok: "https://www.tiktok.com/@", instagram: "https://www.instagram.com/", github: "https://github.com/", threads: "https://www.threads.net/@", snapchat: "https://www.snapchat.com/add/", facebook: "https://www.facebook.com/" };
function sdAvatar_(p) {
  var svc = String(p.avatar || "").toLowerCase(), u = String(p.u || "").replace(/^@/, "");
  if (!SD_AV_PAGES[svc] || !/^[\w.\-]{1,60}$/.test(u)) return sdReply_({ ok: false });
  var cache = CacheService.getScriptCache(), key = "av_" + svc + "_" + u.toLowerCase(), hit = cache.get(key);
  if (hit) return sdReply_(hit === "-" ? { ok: false } : { ok: true, data: hit });
  var img = "", data = "";
  try {
    if (svc === "instagram") {
      var r = UrlFetchApp.fetch("https://i.instagram.com/api/v1/users/web_profile_info/?username=" + encodeURIComponent(u), { muteHttpExceptions: true, headers: { "x-ig-app-id": "936619743392459", "User-Agent": "Instagram 219.0.0.12.117 Android" } });
      if (r.getResponseCode() === 200) { var us = (JSON.parse(r.getContentText()).data || {}).user; if (us) img = us.profile_pic_url_hd || us.profile_pic_url || ""; }
    }
    if (!img) {
      var page = UrlFetchApp.fetch(SD_AV_PAGES[svc] + u + (svc === "instagram" ? "/" : ""), { muteHttpExceptions: true, followRedirects: true, headers: { "User-Agent": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)", "Accept-Language": "ar,en" } });
      if (page.getResponseCode() === 200) {
        var html = page.getContentText(), m = html.match(/<meta[^>]+property=["']og:image["'][^>]*content=["']([^"']+)["']/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:image["']/i);
        if (m) img = m[1].replace(/&amp;/g, "&");
      }
    }
    if (img && /t_logo|telegram\.org\/img|static\.cdninstagram\.com\/rsrc|\/default/i.test(img)) img = "";   // صورة افتراضية للمنصة وليست صورة الحساب
    if (img && svc === "youtube") img = img.replace(/=s\d+[^&?]*$/, "=s240-c-k-c0x00ffffff-no-rj");
    if (img) {
      var b = UrlFetchApp.fetch(img, { muteHttpExceptions: true });
      if (b.getResponseCode() === 200) {
        var blob = b.getBlob(), bytes = blob.getBytes(), type = blob.getContentType() || "image/jpeg";
        if (/^image\//.test(type) && bytes.length > 200 && bytes.length <= 70000) data = "data:" + type + ";base64," + Utilities.base64Encode(bytes);
      }
    }
  } catch (err) {}
  cache.put(key, data || "-", data ? 21600 : 3600);
  return sdReply_(data ? { ok: true, data: data } : { ok: false });
}

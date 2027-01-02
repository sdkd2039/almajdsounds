#!/usr/bin/env python3
"""ينسخ ملفات الشارات من Catbox (وأي رابط مباشر بطيء) إلى إصدار "media" في المستودع،
ويكتب media-map.json (الرابط الأصلي ← رابط النسخة على GitHub). المشغل يقرأ الملف ويشغّل النسخة السريعة تلقائيًا.
ما تحتاج تعدل الشيت: أي رابط جديد في عمود «الملف» ينسخ في التشغيل التالي."""
import csv, io, json, os, re, shutil, subprocess, sys, urllib.parse, urllib.request

SHEET_ID = '1GqszYHCS6FRRXgvBi6xDnbE_eFyTVqYIRokjhQ2KQw0'
SHEETS = ['العامة', 'مجد للأطفال', 'ماسة', 'بسمة', 'روضة', 'تغاريد', 'راديو دال', 'المطور']
# أي رابط مباشر لملف (كات بوكس أو أي موقع)، ما عدا يوتيوب وما شابهه من صفحات المشاهدة
HOSTS = re.compile(r'^https?://(?!(?:[\w.-]*\.)?(?:youtube\.com|youtu\.be|t\.me|telegram\.me|drive\.google\.com|docs\.google\.com)[/?#]|$)', re.I)
REPO = os.environ['GITHUB_REPOSITORY']
TAG = 'media'
MAP = 'media-map.json'
MAX = 1900 * 1024 * 1024   # حد GitHub للملف الواحد 2 جيجا

def get(url, timeout=60):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 almajdsounds-mirror'})
    return urllib.request.urlopen(req, timeout=timeout)

def sheet_links():
    links = []
    for name in SHEETS:
        u = f'https://docs.google.com/spreadsheets/d/{SHEET_ID}/gviz/tq?tqx=out:csv&headers=0&sheet={urllib.parse.quote(name)}'
        try:
            text = get(u).read().decode('utf-8')
        except Exception as e:
            print('sheet failed', name, e); continue
        for row in csv.reader(io.StringIO(text)):
            for cell in row:
                for m in re.findall(r'https?://\S+', cell or ''):
                    m = m.strip().rstrip(',;')
                    if HOSTS.match(m) and m not in links:
                        links.append(m)
    return links

def asset_name(url):
    base = urllib.parse.unquote(urllib.parse.urlparse(url).path.rsplit('/', 1)[-1]) or 'file'
    base = re.sub(r'[^A-Za-z0-9._-]+', '_', base)
    host = urllib.parse.urlparse(url).netloc.split('.')[0]
    return f'{host}-{base}'

DOWN = 'downloads'   # نسخ مضغوطة (≤ 20 ميغابايت) تُخدم من نفس الموقع
LIMIT = 20 * 1024 * 1024

def duration_h(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=codec_type,height', '-of', 'json', path], capture_output=True, text=True)
    try: j = json.loads(r.stdout or '{}')
    except Exception: j = {}
    dur = float(j.get('format', {}).get('duration', 0) or 0)
    h = next((x.get('height', 0) for x in j.get('streams', []) if x.get('codec_type') == 'video'), 0)
    return dur, h

def fit_video(src, dst):
    """يضغط الفيديو إلى أقل من 20 ميغابايت: 1080p إذا تسمح الميزانية، وإلا 720p."""
    dur, h = duration_h(src)
    if dur <= 0: return False
    if os.path.getsize(src) <= LIMIT and h <= 1080:
        shutil.copy(src, dst); return True
    vb = LIMIT * 8 / dur * 0.9 - 128000
    H = 1080 if (vb >= 2500000 and h >= 1080) else 720
    if vb < 900000: H = min(H, 720)
    scale = f'scale=-2:{min(H, h) if h else H}'
    for _ in range(3):
        r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-map', '0:v:0', '-map', '0:a:0?', '-vf', scale,
                            '-c:v', 'libx264', '-preset', 'medium', '-b:v', str(int(vb)), '-maxrate', str(int(vb * 1.3)),
                            '-bufsize', str(int(vb * 2)), '-pix_fmt', 'yuv420p', '-profile:v', 'high',
                            '-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-movflags', '+faststart', dst])
        if r.returncode == 0 and os.path.exists(dst) and os.path.getsize(dst) <= LIMIT: return True
        vb *= 0.85
    return False

VER = 2   # ارفع الرقم لو تغيرت طريقة التجهيز عشان تنعاد كل الملفات
THUMBS = 'media/thumbs'
VF = "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1280,ih))'"

def probe(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=bit_rate:stream=codec_type,codec_name,width,height',
                        '-of', 'json', path], capture_output=True, text=True)
    try: return json.loads(r.stdout)
    except Exception: return {}

def prepare(path, name):
    """فيديو: 720p بمعدل بيانات خفيف (~1.5–2.5 ميغابت) والفهرس في أول الملف (faststart) عشان يبدأ بسرعة وما يهنق.
    يرجع (مسار الملف الجاهز، اسم الأصل، مسار الصورة المصغرة أو None)."""
    info = probe(path)
    streams = info.get('streams', [])
    v = next((x for x in streams if x.get('codec_type') == 'video' and x.get('codec_name') not in ('mjpeg', 'png')), None)
    thumb = None
    if not v:
        return path, name, None   # صوت: يبقى مثل ما هو
    out = path + '.web.mp4'
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-map', '0:v:0', '-map', '0:a:0?', '-vf', VF,
                        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-maxrate', '2500k', '-bufsize', '5000k',
                        '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.0',
                        '-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-movflags', '+faststart', out])
    if r.returncode != 0 or not os.path.exists(out):
        print('  transcode failed, keeping original'); out = path
    os.makedirs(THUMBS, exist_ok=True)
    tp = os.path.join(THUMBS, os.path.splitext(name)[0] + '.jpg')
    for ss in ('1.5', '0'):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', ss, '-i', out, '-frames:v', '1', '-vf', 'scale=360:-2', '-q:v', '5', tp])
        if os.path.exists(tp) and os.path.getsize(tp) > 500: thumb = tp; break
    return out, os.path.splitext(name)[0] + '.mp4', thumb

def save(mp):
    json.dump(mp, open(MAP, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)

def audio_pass(mp):
    """لكل فيديو منسوخ ما له MP3: نستخرج الصوت من ملف GitHub ونرفعه كأصل في الإصدار.
    الزر ينزّل هذا الملف مباشرة (بدون جلب من المتصفح)."""
    n = 0
    for url, e in list(mp.items()):
        if n >= 60: break
        if not isinstance(e, dict) or not e.get('src') or e.get('mp3'): continue
        if not e['src'].lower().split('?')[0].endswith('.mp4'): continue
        base = os.path.splitext(os.path.basename(e['src']))[0]
        aname = base + '.mp3'
        up = os.path.join('/tmp', 'up', aname); os.makedirs(os.path.dirname(up), exist_ok=True)
        try:
            r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', e['src'], '-vn', '-c:a', 'libmp3lame', '-b:a', '128k', up])
            if r.returncode != 0 or not os.path.exists(up) or os.path.getsize(up) < 1024:
                print('  mp3 failed', aname); continue
            subprocess.run(['gh', 'release', 'upload', TAG, up, '--clobber'], check=True)
            e['mp3'] = f'https://github.com/{REPO}/releases/download/{TAG}/{aname}'
            os.makedirs(DOWN, exist_ok=True)
            shutil.copy(up, os.path.join(DOWN, aname)); e['local_mp3'] = os.path.join(DOWN, aname)
            print('  mp3 ok', aname, flush=True)
            n += 1
            save(mp)
        except Exception as ex:
            print('  mp3 error:', ex)
        finally:
            if os.path.exists(up): os.remove(up)

def main():
    mp = {}
    if os.path.exists(MAP):
        mp = json.load(open(MAP, encoding='utf-8'))
    if subprocess.run(['gh', 'release', 'view', TAG], capture_output=True).returncode != 0:
        subprocess.run(['gh', 'release', 'create', TAG, '--title', 'ملفات الشارات', '--notes',
                        'نسخ تلقائية من ملفات الشارات (Catbox) للتشغيل السريع. لا تحذف هذا الإصدار.'], check=True)
    links = sheet_links()
    import time
    now = int(time.time())
    # الروابط الفاشلة (ليست ملف وسائط) تُؤجَّل 12 ساعة حتى لا تُعاد كل 5 دقائق
    def skip(u):
        e = mp.get(u)
        if not isinstance(e, dict): return False
        if e.get('v', 0) >= VER: return True
        return 'bad' in e and now - e['bad'] < 12 * 3600
    todo = [u for u in links if not skip(u)]
    print(f'{len(links)} links, {len(todo)} to prepare')
    done = 0
    for url in todo:
        name = asset_name(url)
        path = os.path.join('/tmp', name)
        out = None
        try:
            print('downloading', url, flush=True)
            r = subprocess.run(['curl', '-fL', '--retry', '4', '--retry-delay', '5', '--max-time', '600', '--connect-timeout', '20',
                                '-A', 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36', '-H', 'Accept: video/mp4,video/*;q=0.9,*/*;q=0.8', '-H', 'Referer: ' + '/'.join(url.split('/')[:3]) + '/', '-o', path, url])
            if r.returncode != 0 or not os.path.exists(path) or os.path.getsize(path) < 1024:
                print('  download failed'); mp[url] = {'bad': now}; save(mp); continue
            if not probe(path).get('streams'):
                print('  not a media file, skipped'); mp[url] = {'bad': now}; save(mp); continue
            out, aname, thumb = prepare(path, name)
            if os.path.getsize(out) > MAX:
                print('  too big, skipped'); continue
            up = os.path.join('/tmp', 'up', aname); os.makedirs(os.path.dirname(up), exist_ok=True)
            os.replace(out, up); out = up
            subprocess.run(['gh', 'release', 'upload', TAG, up, '--clobber'], check=True)
            e = {'src': f'https://github.com/{REPO}/releases/download/{TAG}/{aname}', 'v': VER}
            if thumb: e['thumb'] = thumb
            if aname.endswith('.mp4'):
                os.makedirs(DOWN, exist_ok=True)
                dst = os.path.join(DOWN, aname)
                if fit_video(out, dst): e['local_mp4'] = dst
                else: print('  could not fit 20MB', aname)
            print(f'  ok {os.path.getsize(up)//1024} KB', flush=True)
            mp[url] = e
            done += 1
            save(mp)
        except Exception as ex:
            print('  failed:', ex)
        finally:
            for f in (path, out):
                if f and os.path.exists(f): os.remove(f)
    save(mp)
    audio_pass(mp)
    save(mp)
    print('prepared', done)

if __name__ == '__main__':
    main()

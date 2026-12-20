#!/usr/bin/env python3
"""ينسخ ملفات الشارات من Catbox (وأي رابط مباشر بطيء) إلى إصدار "media" في المستودع،
ويكتب media-map.json (الرابط الأصلي ← رابط النسخة على GitHub). المشغل يقرأ الملف ويشغّل النسخة السريعة تلقائيًا.
ما تحتاج تعدل الشيت: أي رابط جديد في عمود «الملف» ينسخ في التشغيل التالي."""
import csv, io, json, os, re, subprocess, sys, urllib.parse, urllib.request

SHEET_ID = '1GqszYHCS6FRRXgvBi6xDnbE_eFyTVqYIRokjhQ2KQw0'
SHEETS = ['العامة', 'مجد للأطفال', 'ماسة', 'بسمة', 'روضة', 'تغاريد', 'راديو دال', 'المطور']
HOSTS = re.compile(r'^https?://(files\.catbox\.moe|litter\.catbox\.moe|catbox\.moe)/', re.I)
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

def main():
    mp = {}
    if os.path.exists(MAP):
        mp = json.load(open(MAP, encoding='utf-8'))
    if subprocess.run(['gh', 'release', 'view', TAG], capture_output=True).returncode != 0:
        subprocess.run(['gh', 'release', 'create', TAG, '--title', 'ملفات الشارات', '--notes',
                        'نسخ تلقائية من ملفات الشارات (Catbox) للتشغيل السريع. لا تحذف هذا الإصدار.'], check=True)
    links = sheet_links()
    todo = [u for u in links if u not in mp]
    print(f'{len(links)} links, {len(todo)} new')
    done = 0
    for url in todo:
        name = asset_name(url)
        path = os.path.join('/tmp', name)
        try:
            print('downloading', url, flush=True)
            r = subprocess.run(['curl', '-fL', '--retry', '4', '--retry-delay', '5', '--max-time', '1800',
                                '-A', 'Mozilla/5.0', '-o', path, url])
            if r.returncode != 0 or not os.path.exists(path) or os.path.getsize(path) < 1024:
                print('  download failed'); continue
            if os.path.getsize(path) > MAX:
                print('  too big, skipped'); continue
            subprocess.run(['gh', 'release', 'upload', TAG, path, '--clobber'], check=True)
            mp[url] = f'https://github.com/{REPO}/releases/download/{TAG}/{name}'
            done += 1
            # نحفظ أول بأول عشان لو انقطع التشغيل ما نعيد كل شي
            json.dump(mp, open(MAP, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
        except Exception as e:
            print('  failed:', e)
        finally:
            if os.path.exists(path): os.remove(path)
    json.dump(mp, open(MAP, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
    print('mirrored', done)

if __name__ == '__main__':
    main()

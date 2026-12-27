from pathlib import Path
root = Path(__file__).resolve().parent.parent
book = root / 'app' / 'book'
guard = '''<script>try{if(localStorage.getItem('lzr_offline_license_v1')!=='1'){location.replace('../index.html');}}catch(e){location.replace('../index.html');}</script>'''
for name in ['index.html','打开阅读.html']:
    p = book / name
    if not p.exists():
        raise SystemExit('missing book page: ' + str(p))
    s = p.read_text(encoding='utf-8')
    if 'lzr_offline_license_v1' in s:
        print('already guarded', name)
        continue
    i = s.find('<head>')
    if i < 0: i = s.find('<head ')
    if i < 0: raise SystemExit('no head in ' + name)
    j = s.find('>', i) + 1
    p.write_text(s[:j] + guard + s[j:], encoding='utf-8')
    print('guarded', name)
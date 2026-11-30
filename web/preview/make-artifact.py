"""Ubah preview/dist/index.html jadi isi halaman pratinjau (tanpa kerangka html/head/body)."""
import re, sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src).read()
for pat in [r'<!doctype html>\s*', r'<html[^>]*>\s*', r'</html>\s*', r'<head>\s*', r'</head>\s*', r'<body>\s*', r'</body>\s*', r'<meta charset="utf-8">\s*', r'<meta name="viewport"[^>]*>\s*']:
    s = re.sub(pat, '', s, flags=re.I)
m = re.search(r'<script type="module"[^>]*>.*?</script>', s, flags=re.S)
mod = m.group(0)
s = s.replace(mod, '').replace('<div id="root"></div>', '<div id="root"></div>\n' + mod)
open(dst, 'w').write(s)
print(dst, len(s))

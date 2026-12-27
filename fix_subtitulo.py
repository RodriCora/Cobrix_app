import io, re
p = 'src/app/historial.tsx'
s = io.open(p, encoding='utf-8').read()
s = re.sub(r"(headerTopRow: \{[^}]*?)marginBottom: 4,", r"\1marginBottom: 0,", s, count=1, flags=re.S)
s = re.sub(r"(trashButton: \{\s*)width: 36,\s*height: 36,", r"\1width: 32,\n        height: 32,", s, count=1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')

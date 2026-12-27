import io
p = 'src/app/index.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace('scrollContent: { paddingHorizontal: 20, paddingTop: 14,', 'scrollContent: { paddingHorizontal: 20, paddingTop: 0,', 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')

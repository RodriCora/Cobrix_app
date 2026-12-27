import io
p = 'src/components/BottomNav.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace('borderTopLeftRadius: 22, borderTopRightRadius: 22', 'borderTopLeftRadius: 34, borderTopRightRadius: 34', 1)
s = s.replace('width: 42, height: 28', 'width: 36, height: 36', 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')

import io
p = 'src/app/historial.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace('<FlatList style={{ marginBottom: 84 }}', '<FlatList', 1)
s = s.replace('        paddingBottom: 120,', '        paddingBottom: 100,', 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')

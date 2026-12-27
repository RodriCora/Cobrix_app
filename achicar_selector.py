import io
p = 'src/app/index.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("padding: 4, marginBottom: 20, borderWidth: 1, borderColor: '#14532d'", "padding: 3, marginBottom: 10, borderWidth: 1, borderColor: '#14532d'")
s = s.replace('selectorBtn: { flex: 1, paddingVertical: 11,', 'selectorBtn: { flex: 1, paddingVertical: 7,')
s = s.replace("selectorText: { color: '#93a3b8', fontSize: 13,", "selectorText: { color: '#93a3b8', fontSize: 12,")
s = s.replace("gap: 18, marginBottom: 14", "gap: 12, marginBottom: 10")
s = s.replace('width: 36, height: 36, borderRadius: 12', 'width: 28, height: 28, borderRadius: 9')
s = s.replace("name='chevron-back' size={20}", "name='chevron-back' size={16}")
s = s.replace("name='chevron-forward' size={20}", "name='chevron-forward' size={16}")
s = s.replace("fontSize: 15, fontWeight: '700', textTransform: 'capitalize', minWidth: 150", "fontSize: 13, fontWeight: '700', textTransform: 'capitalize', minWidth: 120")
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')

import io
p = 'src/app/index.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 6,",
              "flexShrink: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minWidth: 128,", 1)
s = s.replace("<Text style={{ color: '#f8f9fa', fontSize: 15, fontWeight: '800' }}>{jornadasFiltradas.length}</Text>",
              "<Text style={{ color: '#f8f9fa', fontSize: 15, fontWeight: '800', minWidth: 22, textAlign: 'center' }}>{jornadasFiltradas.length}</Text>", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')

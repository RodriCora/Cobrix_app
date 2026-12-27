import io
p = 'src/app/index.tsx'
s = io.open(p, encoding='utf-8').read()
cambios = [
  ("header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }",
   "header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }"),
  ("brandTitle: { fontSize: 27", "brandTitle: { fontSize: 23"),
  ("buttonColumn: { gap: 12, marginBottom: 30 }", "buttonColumn: { gap: 12, marginBottom: 14 }"),
  ("btnAction: { backgroundColor: '#12c07a', padding: 17", "btnAction: { backgroundColor: '#12c07a', padding: 13"),
  ("borderRadius: 999, padding: 3, marginBottom: 10", "borderRadius: 999, padding: 3, marginBottom: 8"),
  ("selectorBtn: { flex: 1, paddingVertical: 7", "selectorBtn: { flex: 1, paddingVertical: 6"),
  ("gap: 12, marginBottom: 10 }}>\n            <TouchableOpacity onPress={() => cambiarMes(-1)}",
   "gap: 12, marginBottom: 8 }}>\n            <TouchableOpacity onPress={() => cambiarMes(-1)}"),
  ("cardTotal: { backgroundColor: 'rgba(13,46,32,0.88)', padding: 18, borderRadius: 22, marginBottom: 14",
   "cardTotal: { backgroundColor: 'rgba(13,46,32,0.88)', padding: 14, borderRadius: 20, marginBottom: 10"),
  ("cardTotalTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }",
   "cardTotalTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }"),
  ("cardIcon: { width: 38, height: 38, borderRadius: 12", "cardIcon: { width: 32, height: 32, borderRadius: 10"),
  ("montoTotal: { color: '#fff', fontSize: 40", "montoTotal: { color: '#fff', fontSize: 32"),
  ("borderRadius: 20, padding: 18, gap: 8 }", "borderRadius: 20, padding: 14, gap: 5 }"),
  ("{ marginBottom: 20 }]}>\n          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>",
   "{ marginBottom: 14 }]}>\n          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>"),
]
for a, b in cambios:
    if a not in s: print('NO:', a[:60])
    s = s.replace(a, b, 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')

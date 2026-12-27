import io
p = 'src/components/BottomNav.tsx'
s = io.open(p, encoding='utf-8').read()
cambios = [
  ("Math.max(insets.bottom, 10)", "Math.max(insets.bottom, 6)"),
  ("paddingTop: 8 }", "paddingTop: 6 }"),
  ("pill: { paddingHorizontal: 18, paddingVertical: 4", "pill: { paddingHorizontal: 16, paddingVertical: 3"),
  ("size={22}", "size={20}"),
  ("label: { fontSize: 11", "label: { fontSize: 10"),
  ("item: { flex: 1, alignItems: 'center', gap: 3 }", "item: { flex: 1, alignItems: 'center', gap: 2 }"),
]
for a, b in cambios:
    s = s.replace(a, b, 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')

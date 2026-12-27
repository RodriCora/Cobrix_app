import io
p = 'src/components/BottomNav.tsx'
s = io.open(p, encoding='utf-8').read()
cambios = [
  ("Math.max(insets.bottom, 6)", "Math.max(insets.bottom, 10)"),
  ("paddingTop: 6 }", "paddingTop: 10 }"),
  ("pill: { paddingHorizontal: 16, paddingVertical: 3, borderRadius: 999 }",
   "pill: { width: 60, height: 34, borderRadius: 999, justifyContent: 'center', alignItems: 'center' }"),
  ("size={20}", "size={24}"),
  ("label: { fontSize: 10", "label: { fontSize: 12"),
  ("item: { flex: 1, alignItems: 'center', gap: 2 }", "item: { flex: 1, alignItems: 'center', gap: 4 }"),
]
for a, b in cambios:
    s = s.replace(a, b, 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')

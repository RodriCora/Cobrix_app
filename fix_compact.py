import io, re
p = 'src/app/configuracion.tsx'
s = io.open(p, encoding='utf-8').read()
cambios = [
  ("padding: 22, marginBottom: 18", "padding: 16, marginBottom: 14"),
  ("avatar: { width: 66, height: 66, borderRadius: 33", "avatar: { width: 52, height: 52, borderRadius: 26"),
  ("avatarText: { color: '#12c07a', fontSize: 30", "avatarText: { color: '#12c07a', fontSize: 24"),
  ("activeProfileName: { fontSize: 24", "activeProfileName: { fontSize: 20"),
  ("menuContainer: { gap: 14 }", "menuContainer: { gap: 10 }"),
  ("padding: 22, borderRadius: 16", "padding: 15, borderRadius: 16"),
  ("menuButtonText: { color: '#ffffff', fontSize: 18", "menuButtonText: { color: '#ffffff', fontSize: 16"),
  ("size={28} color='#12c07a'", "size={24} color='#12c07a'"),
  ("screenTitle: { fontSize: 27", "screenTitle: { fontSize: 24"),
  ("marginTop: 22, letterSpacing: 1", "marginTop: 16, letterSpacing: 1"),
]
for a, b in cambios:
    s = s.replace(a, b)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')

import io
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("""  container: {
    flex: 1,
    backgroundColor: '#030805',
  },""",
"""  container: {
    flex: 1,
    },""", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')

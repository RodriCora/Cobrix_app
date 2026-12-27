import io
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("""  ticketInfoText: {
    fontSize: 15,
    color: '#93a3b8',
  },""",
"""  ticketInfoText: {
    fontSize: 15,
    color: '#93a3b8',
    width: '100%',
    textAlign: 'center',
    paddingHorizontal: 12,
  },""", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok', "textAlign: 'center'" in s)

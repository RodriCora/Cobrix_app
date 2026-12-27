import io
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace('        navigationBarTranslucent\n', '')
s = s.replace('{true && (', '{!volverDespuesDelAviso && (', 1)
s = s.replace("""      setVolverDespuesDelAviso(volver);
      setModalAvisoVisible(true);""",
"""      setVolverDespuesDelAviso(volver);
      setModalAvisoVisible(true);
      if (volver) {
        setTimeout(() => {
          setModalAvisoVisible(false);
          setVolverDespuesDelAviso(false);
          router.replace('/');
        }, 2000);
      }""", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok', 'navigationBarTranslucent' not in s)

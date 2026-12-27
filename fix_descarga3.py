import io
p='src/app/historial.tsx'
s=io.open(p,encoding='utf-8').read()
s=s.replace("""        if (destino.exists) destino.delete();
        new File(uri).copy(destino);""",
"""        if (destino.exists) destino.delete();
        destino.create();
        destino.write(await new File(uri).bytes());""")
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('ok')

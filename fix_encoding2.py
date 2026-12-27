import io, os
p='src/app/historial.tsx'
src=p+'.bak' if os.path.exists(p+'.bak') else p
s=io.open(src,encoding='utf-8-sig').read()
b=bytearray()
for ch in s:
    o=ord(ch)
    if o<256:
        b.append(o)
    else:
        try:
            b.extend(ch.encode('cp1252'))
        except Exception:
            b.extend(ch.encode('utf-8'))
arreglado=bytes(b).decode('utf-8',errors='replace')
io.open(p,'w',encoding='utf-8',newline='').write(arreglado)
print('quedan mojibake:', arreglado.count(chr(195)))
print('reemplazos:', arreglado.count(chr(65533)))

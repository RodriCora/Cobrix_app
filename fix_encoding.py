import io, shutil
p='src/app/historial.tsx'
shutil.copy(p, p+'.bak')
s=io.open(p,encoding='utf-8-sig').read()
try:
    arreglado=s.encode('cp1252').decode('utf-8')
    io.open(p,'w',encoding='utf-8',newline='').write(arreglado)
    print('arreglado ok')
except Exception as e:
    print('fallo:', e)

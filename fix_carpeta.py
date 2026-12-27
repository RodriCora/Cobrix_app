import io
p='src/app/historial.tsx'
s=io.open(p,encoding='utf-8').read()
viejo="""        const destino = new File(carpeta, 'Reporte-COBRIX.pdf');
        if (destino.exists) destino.delete();"""
nuevo="""        const carpetaMala = new ExpoDirectory(carpeta, 'Reporte-COBRIX.pdf');
        if (carpetaMala.exists) carpetaMala.delete();
        const destino = new File(carpeta, 'Reporte-COBRIX.pdf');
        if (destino.exists) destino.delete();"""
assert viejo in s, 'no encontrado'
s=s.replace(viejo,nuevo)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('ok')

import io
p='src/app/historial.tsx'
s=io.open(p,encoding='utf-8').read()
viejo="""        const carpetaMala = new ExpoDirectory(carpeta, 'Reporte-COBRIX.pdf');
        if (carpetaMala.exists) carpetaMala.delete();
        const destino = new File(carpeta, 'Reporte-COBRIX.pdf');
        if (destino.exists) destino.delete();
        destino.create();"""
nuevo="""        for (const item of carpeta.list()) {
          if (item.name === 'Reporte-COBRIX.pdf') item.delete();
        }
        const destino = carpeta.createFile('Reporte-COBRIX.pdf', 'application/pdf');"""
assert viejo in s, 'no encontrado'
s=s.replace(viejo,nuevo)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('ok')

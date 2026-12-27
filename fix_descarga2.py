import io
p='src/app/historial.tsx'
s=io.open(p,encoding='utf-8').read()
s=s.replace("import * as FileSystem from 'expo-file-system/legacy';",
"import { Directory, File } from 'expo-file-system';")
viejo="""        const permisos = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (!permisos.granted) return;
        const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
        const destino = await FileSystem.StorageAccessFramework.createFileAsync(permisos.directoryUri, 'Reporte-COBRIX.pdf', 'application/pdf');
        await FileSystem.writeAsStringAsync(destino, base64, { encoding: FileSystem.EncodingType.Base64 });"""
nuevo="""        const carpeta = await Directory.pickDirectoryAsync();
        const destino = new File(carpeta, 'Reporte-COBRIX.pdf');
        if (destino.exists) destino.delete();
        new File(uri).copy(destino);"""
assert viejo in s, 'no encontrado'
s=s.replace(viejo,nuevo)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('ok')

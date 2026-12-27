import io
p='src/app/historial.tsx'
s=io.open(p,encoding='utf-8').read()
s=s.replace("import * as Sharing from 'expo-sharing';",
"import * as Sharing from 'expo-sharing';\nimport * as FileSystem from 'expo-file-system/legacy';")
s=s.replace("    ActivityIndicator,","    ActivityIndicator,\n    Alert,")
viejo="""      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Reporte COBRIX', UTI: 'com.adobe.pdf' });
      }"""
nuevo="""      const { uri } = await Print.printToFileAsync({ html });
      if (Platform.OS === 'android') {
        const permisos = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (!permisos.granted) return;
        const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
        const destino = await FileSystem.StorageAccessFramework.createFileAsync(permisos.directoryUri, 'Reporte-COBRIX.pdf', 'application/pdf');
        await FileSystem.writeAsStringAsync(destino, base64, { encoding: FileSystem.EncodingType.Base64 });
        Alert.alert('PDF guardado', 'El reporte se descargo en la carpeta elegida.');
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Reporte COBRIX', UTI: 'com.adobe.pdf' });
      }"""
assert viejo in s, 'no encontrado'
s=s.replace(viejo,nuevo)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('ok')

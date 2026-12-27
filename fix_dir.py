import io
p='src/app/historial.tsx'
s=io.open(p,encoding='utf-8').read()
s=s.replace("import { Directory, File } from 'expo-file-system';",
"import { Directory as ExpoDirectory, File } from 'expo-file-system';")
s=s.replace("let carpeta: Directory;","let carpeta: ExpoDirectory;")
s=s.replace("carpeta = new Directory(guardada);","carpeta = new ExpoDirectory(guardada);")
s=s.replace("carpeta = await Directory.pickDirectoryAsync();","carpeta = await ExpoDirectory.pickDirectoryAsync();")
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('ok')

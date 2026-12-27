import io
p='src/app/historial.tsx'
s=io.open(p,encoding='utf-8').read()
s=s.replace("carpeta = await ExpoDirectory.pickDirectoryAsync();",
"carpeta = (await ExpoDirectory.pickDirectoryAsync()) as unknown as ExpoDirectory;")
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('ok')

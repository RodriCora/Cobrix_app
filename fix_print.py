import io
p='src/app/historial.tsx'
s=io.open(p,encoding='utf-8').read()
s=s.replace("import { useFocusEffect, useRouter } from 'expo-router';",
"import { useFocusEffect, useRouter } from 'expo-router';\nimport * as Print from 'expo-print';\nimport * as Sharing from 'expo-sharing';")
s=s.replace("      const Print = await import('expo-print');\n      const Sharing = await import('expo-sharing');\n","")
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('ok')

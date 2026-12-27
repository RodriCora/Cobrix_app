import io, re
archivos = ['historial', 'configuracion', 'facturacion', 'estadisticas']
for nombre in archivos:
    p = 'src/app/' + nombre + '.tsx'
    s = io.open(p, encoding='utf-8').read()
    s = s.replace("import { SafeAreaView } from 'react-native-safe-area-context';",
                  "import { useSafeAreaInsets } from 'react-native-safe-area-context';", 1)
    s = re.sub(r'(export default function \w+\(\) \{)',
               r'\1\n  const insets = useSafeAreaInsets();', s, count=1)
    if nombre == 'historial':
        s, n = re.subn(r'<SafeAreaView\s+style=\{styles\.container\}\s+edges=\{\[.*?\]\}\s*>',
                       '<View style={[styles.container, { paddingTop: insets.top }]}>', s, count=1, flags=re.S)
    elif nombre == 'configuracion':
        s = s.replace("<SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>",
                      "<View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>", 1)
        n = 1
    else:
        s = s.replace("<SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>",
                      "<View style={[styles.container, { paddingTop: insets.top }]}>", 1)
        n = 1
    s = s.replace('</SafeAreaView>', '</View>', 1)
    io.open(p, 'w', encoding='utf-8', newline='').write(s)
    print(nombre, 'apertura:', n, 'queda SafeAreaView:', 'SafeAreaView' in s)

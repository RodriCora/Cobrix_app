import io, re
p = 'src/app/index.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("import { SafeAreaView } from 'react-native-safe-area-context';",
              "import { useSafeAreaInsets } from 'react-native-safe-area-context';", 1)
s = re.sub(r'(export default function \w+\(\) \{)',
           r'\1\n  const insets = useSafeAreaInsets();', s, count=1)
s = s.replace("<SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>",
              "<View style={[styles.safeArea, { paddingTop: insets.top }]}>")
s = s.replace('</SafeAreaView>', '</View>')
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('queda SafeAreaView:', 'SafeAreaView' in s)

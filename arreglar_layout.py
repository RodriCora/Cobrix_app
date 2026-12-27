import io
p = 'src/app/_layout.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("import BottomNav from '../components/BottomNav';",
              "import BottomNav from '../components/BottomNav';\nimport { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';", 1)
s = s.replace("  return (\n    <View style={styles.container}>",
              "  return (\n    <SafeAreaProvider initialMetrics={initialWindowMetrics}>\n    <View style={styles.container}>", 1)
s = s.replace("      )}\n    </View>\n  );",
              "      )}\n    </View>\n    </SafeAreaProvider>\n  );", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('SafeAreaProvider' in s, s.count('SafeAreaProvider'))

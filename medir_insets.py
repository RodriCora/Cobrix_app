import io
p = 'src/components/BottomNav.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("  const insets = useSafeAreaInsets();", "  const insets = useSafeAreaInsets();\n  console.log('INSETS', insets.top, insets.bottom, pathname);", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')

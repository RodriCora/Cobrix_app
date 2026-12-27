import io, re
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
if 'useEffect' not in s:
    s = re.sub(r"(import React, \{[^}]*?)(\} from 'react';)", r"\1, useEffect \2", s, count=1)
s = s.replace("import { SafeAreaView } from 'react-native-safe-area-context';",
              "import { useSafeAreaInsets } from 'react-native-safe-area-context';", 1)
s = s.replace("export default function NuevaJornadaScreen() {",
              "let cacheNueva: any = null;\n\nexport default function NuevaJornadaScreen() {\n  const insets = useSafeAreaInsets();", 1)
s = s.replace("const [nombrePerfil, setNombrePerfil] = useState('Mi Negocio');",
              "const [nombrePerfil, setNombrePerfil] = useState(cacheNueva?.nombrePerfil ?? 'Mi Negocio');", 1)
s = s.replace("const [zonas, setZonas] = useState<ZonaConfig[]>([]);",
              "const [zonas, setZonas] = useState<ZonaConfig[]>(cacheNueva?.zonas ?? []);", 1)
s = s.replace("useState<ConceptoConfig[]>(CONCEPTOS_BASE);",
              "useState<ConceptoConfig[]>(cacheNueva?.conceptos ?? CONCEPTOS_BASE);", 1)
s = s.replace("const [cargando, setCargando] = useState(true);",
              "const [cargando, setCargando] = useState(!cacheNueva);\n  useEffect(() => { if (!cargando) cacheNueva = { nombrePerfil, zonas, conceptos }; }, [cargando, nombrePerfil, zonas, conceptos]);", 1)
s = s.replace("""    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >""",
              "    <View style={[styles.container, { paddingTop: insets.top }]}>", 1)
s = s.replace("    </SafeAreaView>", "    </View>", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok', 'SafeAreaView' in s, 'cacheNueva' in s)

import io
p = 'src/app/index.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("import React, { useCallback, useState } from 'react';",
              "import React, { useCallback, useEffect, useState } from 'react';", 1)
s = s.replace("export default function HomeScreen() {",
              "let cacheInicio: any = null;\n\nexport default function HomeScreen() {", 1)
s = s.replace("const [perfil, setPerfil] = useState<any>(null);",
              "const [perfil, setPerfil] = useState<any>(cacheInicio?.perfil ?? null);", 1)
for nombre in ['totalRecaudado', 'totalDescuentos', 'totalCombustible', 'totalPeaje', 'totalGastosExtra']:
    setter = 'set' + nombre[0].upper() + nombre[1:]
    s = s.replace("const [%s, %s] = useState(0);" % (nombre, setter),
                  "const [%s, %s] = useState(cacheInicio?.%s ?? 0);" % (nombre, setter, nombre), 1)
s = s.replace("const [cargando, setCargando] = useState(true);",
              "const [cargando, setCargando] = useState(!cacheInicio);\n  useEffect(() => { if (perfil) cacheInicio = { perfil, totalRecaudado, totalDescuentos, totalCombustible, totalPeaje, totalGastosExtra }; }, [perfil, totalRecaudado, totalDescuentos, totalCombustible, totalPeaje, totalGastosExtra]);", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok', 'cacheInicio' in s)

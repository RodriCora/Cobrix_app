import io
p = 'src/app/nueva-ruta.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("import { useRouter } from 'expo-router';",
              "import { useRouter, useFocusEffect } from 'expo-router';", 1)
s = s.replace("""  useEffect(() => {
    cargarPerfilYZonas();
  }, [cargarPerfilYZonas]);""",
"""  useFocusEffect(
    useCallback(() => {
      cargarPerfilYZonas();
    }, [cargarPerfilYZonas])
  );""", 1)
s = s.replace("""          setCantidadesPorZona(
            crearCantidadesIniciales(zonasValidas.length)
          );""",
"""          setCantidadesPorZona((prev) =>
            Object.keys(prev).length > 0
              ? prev
              : crearCantidadesIniciales(zonasValidas.length)
          );""", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok', 'useFocusEffect' in s)

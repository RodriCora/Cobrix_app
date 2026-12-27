import io
p = 'src/app/index.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace("const [jornadasFiltradas, setJornadasFiltradas] = useState<any[]>([]);",
              "const [jornadasFiltradas, setJornadasFiltradas] = useState<any[]>(cacheInicio?.jornadasFiltradas ?? []);", 1)
s = s.replace("const [filtroTipo, setFiltroTipo] = useState<'hoy' | 'mes'>('mes');",
              "const [filtroTipo, setFiltroTipo] = useState<'hoy' | 'mes'>(cacheInicio?.filtroTipo ?? 'mes');", 1)
s = s.replace("const [mesOffset, setMesOffset] = useState(0);",
              "const [mesOffset, setMesOffset] = useState(cacheInicio?.mesOffset ?? 0);", 1)
s = s.replace("cacheInicio = { perfil, totalRecaudado, totalDescuentos, totalCombustible, totalPeaje, totalGastosExtra }; }, [perfil, totalRecaudado, totalDescuentos, totalCombustible, totalPeaje, totalGastosExtra]);",
              "cacheInicio = { perfil, totalRecaudado, totalDescuentos, totalCombustible, totalPeaje, totalGastosExtra, jornadasFiltradas, filtroTipo, mesOffset }; }, [perfil, totalRecaudado, totalDescuentos, totalCombustible, totalPeaje, totalGastosExtra, jornadasFiltradas, filtroTipo, mesOffset]);", 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')

import io
p = 'src/app/historial.tsx'
s = io.open(p, encoding='utf-8').read()
s = s.replace('placeholder="Buscar por zona o perfil..."', 'placeholder="Buscar por zona, fecha o monto..."', 1)
viejo = "data={jornadas.filter(j => (j.zona||'').toLowerCase().includes(busquedaHistorial.toLowerCase()) || (j.perfil||'').toLowerCase().includes(busquedaHistorial.toLowerCase()))}"
nuevo = "data={jornadas.filter(j => { const q = busquedaHistorial.toLowerCase().trim(); if (!q) return true; const fecha = j.fecha ? new Date(j.fecha).toLocaleDateString('es-AR') : ''; return (j.zona||'').toLowerCase().includes(q) || fecha.includes(q) || String(Math.round(Number(j.totalFinal||0))).includes(q.replace(/[^0-9]/g,'')) && q.replace(/[^0-9]/g,'').length > 0; })}"
print(viejo in s)
s = s.replace(viejo, nuevo, 1)
io.open(p, 'w', encoding='utf-8', newline='').write(s)

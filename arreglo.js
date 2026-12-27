const fs = require('fs');
let hist = fs.readFileSync('src/app/historial.tsx', 'utf8');
hist = hist.replace(/(\s+)Modal,/, (m, sp) => sp + 'Modal,' + sp + 'Platform,' + sp + 'Share,');
fs.writeFileSync('src/app/historial.tsx', hist);
console.log('imports ok');

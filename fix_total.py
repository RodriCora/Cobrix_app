import io
p = 'src/app/index.tsx'
s = io.open(p, encoding='utf-8').read()
import re
m = re.search(r"labelTotal: \{[^}]*\}", s)
print(m.group(0) if m else 'no esta')
if m and 'flex' not in m.group(0):
    s = s.replace(m.group(0), m.group(0).replace('labelTotal: {', 'labelTotal: { flex: 1,'))
    io.open(p, 'w', encoding='utf-8', newline='').write(s)
    print('ok')

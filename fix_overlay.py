import io, glob, re
for p in glob.glob('src/app/*.tsx'):
    s=io.open(p,encoding='utf-8').read()
    o=s
    s=s.replace('rgba(0,0,0,0.6)','rgba(0, 0, 0, 0.75)')
    def ext(m):
        bloque=m.group(0)
        return bloque if 'marginBottom' in bloque else bloque.replace('flex: 1,','flex: 1, marginBottom: -40,',1)
    s=re.sub(r'modalOverlay: \{[^}]+\}', ext, s)
    if s!=o:
        io.open(p,'w',encoding='utf-8',newline='').write(s)
        print('ok',p)

import io
p='src/app/historial.tsx'
ls=io.open(p,encoding='utf-8').readlines(); out=[]; i=0
while i<len(ls):
    out.append(ls[i])
    if 'zIndex: 999' in ls[i]:
        j=i+1; bloque=[]
        while j<len(ls) and j<i+10 and ls[j].strip()!='>':
            bloque.append(ls[j]); j+=1
        if j<len(ls) and ls[j].strip()=='>' and any('set' in b or 'onRequestClose' in b for b in bloque):
            i=j
    i+=1
io.open(p,'w',encoding='utf-8',newline='').writelines(out)
print('ok')

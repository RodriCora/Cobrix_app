import io, glob, re
for p in glob.glob('src/app/*.tsx'):
    s=io.open(p,encoding='utf-8').read()
    o=s
    s=re.sub(r'<Modal(?![^>]*navigationBarTranslucent)', '<Modal navigationBarTranslucent statusBarTranslucent', s)
    if s!=o:
        io.open(p,'w',encoding='utf-8',newline='').write(s)
        print('ok',p)

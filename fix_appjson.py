import io, json
p = 'app.json'
d = json.load(io.open(p, encoding='utf-8'))
d['expo']['androidNavigationBar'] = {'backgroundColor': '#000000', 'barStyle': 'light-content'}
io.open(p, 'w', encoding='utf-8', newline='').write(json.dumps(d, indent=2))
print('ok')

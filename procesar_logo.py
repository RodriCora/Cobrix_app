from PIL import Image, ImageChops

im = Image.open('assets/logo.png').convert('RGB')
r, g, b = im.split()
brillo = ImageChops.lighter(ImageChops.lighter(r, g), b)
alpha = brillo.point(lambda p: 0 if p <= 22 else min(255, (p - 22) * 255 // 65))
img = im.convert('RGBA')
img.putalpha(alpha)
caja = alpha.point(lambda p: 255 if p > 30 else 0).getbbox()
pad = 24
caja = (max(0, caja[0]-pad), max(0, caja[1]-pad), min(img.width, caja[2]+pad), min(img.height, caja[3]+pad))
img = img.crop(caja)
img.save('assets/logo-transparente.png')
print('guardado', img.size)

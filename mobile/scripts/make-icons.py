# Draws the app icon (1024 px, opaque) and the launch splash (2732 px) from the game's logo: the plane in a
# dashed ring, in the menu's cyan on the night-time navy, with a low amber glow like the showroom's golden hour.
# Run with python3 (needs Pillow). Writes mobile/resources/ and the Xcode asset catalogue.
import math, os
from PIL import Image, ImageDraw, ImageFilter
here = os.path.dirname(os.path.abspath(__file__)); mobile = os.path.dirname(here)
assets = os.path.join(mobile, 'ios/App/App/Assets.xcassets')
PLANE = [(24,9),(27,20),(39,25),(27,27),(26,37),(30,40),(18,40),(22,37),(21,27),(9,25),(21,20)]  # the logo's path, 48 px box

def art(size, logo_frac, glow=True):
    S = size * 2  # draw at twice the size, then scale down for smooth edges
    im = Image.new('RGB', (S, S), (5, 7, 13))
    px = im.load()
    for y in range(S):  # navy gradient, a little lighter at the top
        t = y / S; c = (int(10 - 5*t), int(18 - 11*t), int(34 - 21*t))
        for x in range(S): px[x, y] = c
    if glow:  # golden-hour glow low in the frame
        g = Image.new('L', (S, S), 0); d = ImageDraw.Draw(g)
        d.ellipse((S*0.05, S*0.62, S*0.95, S*1.25), fill=120); g = g.filter(ImageFilter.GaussianBlur(S*0.09))
        im = Image.composite(Image.new('RGB', (S, S), (255, 150, 60)), im, g.point(lambda v: v*0.55))
    L = S * logo_frac; ox = (S - L) / 2; oy = (S - L) / 2; k = L / 48
    P = lambda x, y: (ox + x*k, oy + y*k)
    halo = Image.new('L', (S, S), 0); hd = ImageDraw.Draw(halo)
    hd.polygon([P(*p) for p in PLANE], fill=255); halo = halo.filter(ImageFilter.GaussianBlur(S*0.03))
    im = Image.composite(Image.new('RGB', (S, S), (62, 230, 255)), im, halo.point(lambda v: v*0.5))
    d = ImageDraw.Draw(im)
    cx, cy, r, w = S/2, S/2, 21*k, max(2, int(1.6*k))
    for i in range(24):  # the dashed ring
        a0 = i / 24 * 2*math.pi; a1 = a0 + 2*math.pi/24*0.55
        d.arc((cx-r, cy-r, cx+r, cy+r), math.degrees(a0), math.degrees(a1), fill=(120, 240, 255), width=w)
    d.polygon([P(*p) for p in PLANE], fill=(170, 248, 255))
    return im.resize((size, size), Image.LANCZOS)

os.makedirs(os.path.join(mobile, 'resources'), exist_ok=True)
icon = art(1024, 0.78); icon.save(os.path.join(mobile, 'resources/icon-1024.png'))
icon.save(os.path.join(assets, 'AppIcon.appiconset/AppIcon-512@2x.png'))
splash = art(2732, 0.16, glow=False)
for n in ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']: splash.save(os.path.join(assets, 'Splash.imageset', n))
splash.save(os.path.join(mobile, 'resources/splash-2732.png'))
print('icon and splash written')

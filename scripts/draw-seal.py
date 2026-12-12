"""Wax-seal drawing helpers used by build-icons.py. Run directly (fonts_dir out_dir) to render a style sheet."""
import sys, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
FD, OUT = sys.argv[1], sys.argv[2]

def lerp(a, b, t): return tuple(round(a[i]+(b[i]-a[i])*t) for i in range(len(a)))

def radial(S, stops, cx, cy, R):
    im = Image.new("RGB", (S, S)); d = ImageDraw.Draw(im)
    n = 220
    for i in range(n, 0, -1):
        t = i/n; r = R*t
        for j in range(len(stops)-1):
            if stops[j][0] <= t <= stops[j+1][0]:
                u = (t-stops[j][0])/(stops[j+1][0]-stops[j][0]); col = lerp(stops[j][1], stops[j+1][1], u); break
        d.ellipse([cx-r, cy-r, cx+r, cy+r], fill=col)
    return im

def relief(im, mask, k, light=(255,170,140), dark=(55,10,6), face=None, depth=1.0):
    off = max(1, round(k*depth))
    blur = max(.5, off*.7)
    sh = ImageChops.offset(mask, off, off).filter(ImageFilter.GaussianBlur(blur))
    hi = ImageChops.offset(mask, -off, -off).filter(ImageFilter.GaussianBlur(blur))
    sh = ImageChops.subtract(sh, mask); hi = ImageChops.subtract(hi, mask)
    im.paste(Image.new("RGB", im.size, dark), (0,0), sh.point(lambda v: v*.85))
    im.paste(Image.new("RGB", im.size, light), (0,0), hi.point(lambda v: v*.7))
    if face is not None: im.paste(face, (0,0), mask)

def cap_mask(w):
    S = round(w*1.6); m = Image.new("L", (S, S), 0); d = ImageDraw.Draw(m); cx, cy = S/2, S/2; h = w*.42
    d.polygon([(cx-w*.3, cy+h*.05), (cx-w*.3, cy+h*.55), (cx, cy+h*.78), (cx+w*.3, cy+h*.55), (cx+w*.3, cy+h*.05)], fill=255)
    d.polygon([(cx, cy-h*.6), (cx+w/2, cy-h*.05), (cx, cy+h*.5), (cx-w/2, cy-h*.05)], fill=255)
    lw = max(1, round(w*.05))
    d.line([(cx, cy-h*.05), (cx+w*.44, cy+h*.15), (cx+w*.44, cy+h*.95)], fill=255, width=lw, joint="curve")
    d.ellipse([cx+w*.44-lw*1.5, cy+h*.9, cx+w*.44+lw*1.5, cy+h*1.3], fill=255)
    return m

def seal(S, script, word="Killig", small=False, bg=None, gold=True):
    k = S/512
    im = Image.new("RGBA", (S, S), (0,0,0,0) if bg is None else bg)
    cx, cy = S/2, S/2
    R = S*(.46 if bg is None else .40)
    # organic wax outline with a few pooled lobes
    pts = []
    for i in range(720):
        t = math.radians(i/2)
        r = R*(1 + .03*math.sin(5*t+.4) + .022*math.sin(11*t+1.3) + .012*math.sin(19*t+2.1)
               + .05*math.exp(-((t-2.35)%(2*math.pi)-0)**2*30) + .035*math.exp(-(((t-5.6)+math.pi)%(2*math.pi)-math.pi)**2*40))
        pts.append((cx+r*math.cos(t), cy+r*math.sin(t)))
    blob = Image.new("L", (S, S), 0); ImageDraw.Draw(blob).polygon(pts, fill=255)
    if bg is not None:
        im.paste(Image.new("RGBA", (S,S), (30,15,10,140)), (round(S*.012), round(S*.028)), blob.filter(ImageFilter.GaussianBlur(S*.025)))
    wax = radial(S, [(0,(214,96,72)), (.45,(178,60,42)), (.85,(128,34,22)), (1,(92,22,14))], cx-R*.25, cy-R*.3, R*1.45)
    # rim: darker bevel just inside the edge
    rim = blob.filter(ImageFilter.GaussianBlur(S*.03)); edge = ImageChops.subtract(blob, rim)
    wax.paste(Image.new("RGB", (S,S), (80,18,10)), (0,0), edge.point(lambda v: min(255, v*1.6)))
    # pressed disc (where the stamp hit): slightly flatter, darker
    ri = R*.80
    disc = Image.new("L", (S, S), 0); ImageDraw.Draw(disc).ellipse([cx-ri, cy-ri, cx+ri, cy+ri], fill=255)
    flat = radial(S, [(0,(170,56,38)), (1,(138,40,26))], cx-ri*.2, cy-ri*.25, ri*1.3)
    wax.paste(flat, (0,0), disc)
    ring = Image.new("L", (S, S), 0); ImageDraw.Draw(ring).ellipse([cx-ri, cy-ri, cx+ri, cy+ri], outline=255, width=max(1, round(S*.012)))
    relief(wax, ring.filter(ImageFilter.GaussianBlur(S*.004)), 3*k, depth=1)
    face = radial(S, [(0,(252,228,170)), (.5,(222,180,104)), (1,(160,112,52))], cx-ri*.35, cy-ri*.45, ri*1.6) if gold else radial(S, [(0,(200,80,58)), (1,(150,46,30))], cx-ri*.3, cy-ri*.35, ri*1.4)
    m = Image.new("L", (S, S), 0); md = ImageDraw.Draw(m)
    if not small:
        # inner thin ring + circular legend
        r2 = ri*.86
        md.ellipse([cx-r2, cy-r2, cx+r2, cy+r2], outline=255, width=max(1, round(S*.006)))
        legend = "CLASS OF 2026  ✦  HCMUTE  ✦  "
        lf = ImageFont.truetype(f"{FD}/Cinzel[wght].ttf", round(S*.040))
        try: lf.set_variation_by_name("Bold")
        except Exception: pass
        rr = (ri + r2)/2 + S*.002
        legend = "CLASS OF 2026  •  GRADUATION  •  "
        sp = 2*math.pi*rr/sum(lf.getlength(c) for c in legend)
        total = 2*math.pi*rr
        ang = -math.pi/2 - (total/rr)/2 + math.pi  # start so text centres at bottom? keep top-centred instead
        ang = -math.pi/2 - (total/rr)/2
        for c in legend:
            w = lf.getlength(c)*sp; a = ang + (w/2)/rr
            g = Image.new("L", (round(S*.12), round(S*.12)), 0)
            ImageDraw.Draw(g).text((g.width/2, g.height/2), c, font=lf, fill=255, anchor="mm")
            g = g.rotate(-math.degrees(a + math.pi/2), resample=Image.BICUBIC)
            x, y = cx + rr*math.cos(a), cy + rr*math.sin(a)
            m.paste(255, (round(x-g.width/2), round(y-g.height/2)), g)
            ang += w/rr
        r3 = r2 - S*.035
        md.ellipse([cx-r3, cy-r3, cx+r3, cy+r3], outline=255, width=max(1, round(S*.004)))
        sf = ImageFont.truetype(script, round(S*.25))
        tw = sf.getlength(word)
        if tw > r3*1.75:
            sf = ImageFont.truetype(script, round(S*.25*r3*1.75/tw)); tw = sf.getlength(word)
        tx, ty = cx - tw/2, cy + S*.07
        md.text((tx, ty), word, font=sf, fill=255, anchor="ls")
        # flourish under the word
        fl = [(cx - tw*.42 + i, ty + S*.035 + math.sin(i/(tw*.84)*math.pi*2)*S*.012) for i in range(0, round(tw*.84), 2)]
        md.line(fl, fill=255, width=max(1, round(S*.007)))
        md.ellipse([fl[-1][0]-S*.008, fl[-1][1]-S*.008, fl[-1][0]+S*.008, fl[-1][1]+S*.008], fill=255)
        # mortarboard perched on the K, tilted
        kb = sf.getbbox(word[0], anchor="ls")
        cm = cap_mask(S*.17).rotate(14, resample=Image.BICUBIC)
        px, py = tx + (kb[0]+kb[2])/2 + S*.015, ty + kb[1] - S*.03
        m.paste(255, (round(px-cm.width/2), round(py-cm.height/2)), cm)
        # sparkles
        for (sx, sy, s) in [(cx+tw*.45, ty-S*.17, .028), (cx+tw*.32, ty-S*.23, .016)]:
            s *= S
            md.polygon([(sx, sy-s), (sx+s*.25, sy-s*.25), (sx+s, sy), (sx+s*.25, sy+s*.25), (sx, sy+s), (sx-s*.25, sy+s*.25), (sx-s, sy), (sx-s*.25, sy-s*.25)], fill=255)
    else:
        sf = ImageFont.truetype(script, round(S*.72))
        md.text((cx - S*.03, cy + S*.24), word[0], font=sf, fill=255, anchor="ms")
        cm = cap_mask(S*.3).rotate(14, resample=Image.BICUBIC)
        m.paste(255, (round(cx+S*.02-cm.width/2), round(cy-S*.27-cm.height/2)), cm)
    m = m.filter(ImageFilter.GaussianBlur(S*.0015))
    relief(wax, m, 5*k if not small else 7*k, light=(255,190,160), dark=(40,6,3), face=face, depth=1.3)
    # soft specular highlight on the raised wax
    spec = Image.new("L", (S, S), 0); ImageDraw.Draw(spec).ellipse([cx-R*.95, cy-R*.98, cx-R*.15, cy-R*.55], fill=70)
    spec = ImageChops.multiply(spec.filter(ImageFilter.GaussianBlur(S*.05)), ImageChops.subtract(blob, disc))
    wax.paste(Image.new("RGB", (S,S), (255,210,190)), (0,0), spec)
    im.paste(wax.convert("RGBA"), (0,0), blob)
    return im

def down(size, **kw):
    big = seal(size*4, **kw); return big.resize((size, size), Image.LANCZOS)

if __name__ == "__main__":
    fonts = [("GreatVibes-Regular.ttf", "A · Great Vibes"), ("MonsieurLaDoulaise-Regular.ttf", "B · Monsieur La Doulaise"), ("PinyonScript-Regular.ttf", "C · Pinyon Script")]
    sheet = Image.new("RGB", (3*380, 420), (247,242,233)); sd = ImageDraw.Draw(sheet)
    lab = ImageFont.truetype(f"{FD}/../kg-log/assets/Inter-Medium.ttf", 20) if False else ImageFont.load_default(20)
    for i, (fn, label) in enumerate(fonts):
        x = i*380 + 40
        big = down(300, script=f"{FD}/{fn}"); sheet.paste(big, (x, 10), big)
        sd.text((x+150, 330), label, fill=(43,34,28), font=lab, anchor="mm")
        for j, s in enumerate((32, 16)):
            sm = down(s, script=f"{FD}/{fn}", small=True).resize((56, 56), Image.NEAREST); sheet.paste(sm, (x + 70 + j*100, 352), sm)
    sheet.save(f"{OUT}/seal-concepts.png")

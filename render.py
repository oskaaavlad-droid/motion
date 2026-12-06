#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import math, os, sys, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
import imageio_ffmpeg

# --- CONFIG ---
W, H = 1920, 1080
FPS = 60
DURATION = 32.0  # seconds
TOTAL_FRAMES = int(DURATION * FPS)
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
OUT_MP4 = "output/mark-cinematic-60fps.mp4"
OUT_MOV = "output/mark-cinematic-60fps.mov"

# Fonts
FONTS = {
    "syne": "assets/fonts/Syne-Variable.ttf",
    "space": "assets/fonts/SpaceGrotesk-Variable.ttf",
    "inter": "assets/fonts/Inter-Variable.ttf",
    "manrope": "assets/fonts/Manrope-Variable.ttf",
    "mono": "assets/fonts/JetBrainsMono-Variable.ttf",
    "mono2": "assets/fonts/IBMPlexMono-Regular.ttf",
    "sora": "assets/fonts/Sora-Variable.ttf",
    "unbounded": "assets/fonts/Unbounded-Variable.ttf",
    "outfit": "assets/fonts/Outfit-Variable.ttf",
    "instrument": "assets/fonts/InstrumentSans-Variable.ttf",
}

# Colors
BG = (6, 7, 9)  # #060709
BG2 = (14, 16, 20)
GOLD = (216, 183, 130) # #D8B782
GOLD_LIGHT = (238, 214, 176)
WHITE = (248, 246, 241)
WHITE_FADE = (248, 246, 241)
CYAN = (123, 225, 255)
MUTED = (160, 162, 170)

# Easing
def ease_in_out_cubic(t): return 4*t*t*t if t<0.5 else 1 - pow(-2*t+2,3)/2
def ease_out_expo(t): return 1 if t>=1 else 1 - pow(2, -10*t)
def ease_in_out_expo(t):
    if t==0: return 0
    if t==1: return 1
    if t<0.5: return pow(2,20*t-10)/2
    return (2 - pow(2, -20*t+10))/2
def ease_out_cubic(t): return 1 - pow(1-t,3)
def ease_out_back(t):
    c1=1.70158; c3=c1+1
    return 1 + c3*pow(t-1,3) + c1*pow(t-1,2)
def ease_out_quart(t): return 1 - pow(1-t,4)
def lerp(a,b,t): return a + (b-a)*t
def clamp(v,a,b): return max(a, min(b, v))

# Precompute static overlays: vignette, grain base, grid
def create_vignette():
    # radial vignette 1920x1080
    y, x = np.ogrid[:H, :W]
    cx, cy = W/2, H/2
    dx = (x - cx) / (W*0.55)
    dy = (y - cy) / (H*0.55)
    d = np.sqrt(dx*dx + dy*dy)
    v = np.clip(1 - d*0.85, 0, 1)  # centre bright
    v = 1 - (1 - v)*0.65  # vignette strength: 0=black edges
    # inverted for multiply: edges darker
    v = (v**1.1 * 255).astype(np.uint8)
    # make RGB
    vig = np.stack([v,v,v], axis=2)
    img = Image.fromarray(vig, mode='RGB')
    return img

def create_grain_tile(seed=0):
    # small tile 512x512 grain then resized? we generate noise per frame randomly for animation, but precompute tile for performance
    np.random.seed(0)
    noise = np.random.randint(0, 255, (H, W), dtype=np.uint8)
    return noise

VIGNETTE = create_vignette()
GRAIN_TILE = create_grain_tile()

# Font cache
font_cache = {}
def get_font(name, size):
    key=(name,size)
    if key in font_cache: return font_cache[key]
    path=FONTS[name]
    try:
        f=ImageFont.truetype(path, size)
    except:
        f=ImageFont.load_default()
    font_cache[key]=f
    return f

def set_font_variation(font_path, size, wght=700):
    # variable fonts: we cannot set axes easily in PIL, just return truetype
    return ImageFont.truetype(font_path, size)

# Drawing helpers
def draw_text_centered(draw, text, font, center, fill, tracking=0, line_spacing=1.0):
    # center is (x,y)
    # supports multiline by \n
    lines = text.split("\n")
    # measure
    line_heights=[]
    line_widths=[]
    for line in lines:
        bbox = font.getbbox(line)
        w = bbox[2]-bbox[0]
        h = bbox[3]-bbox[1]
        line_widths.append(w)
        line_heights.append(h)
    total_h = sum(line_heights) + (len(lines)-1)*(line_heights[0]*0.3)
    y = center[1] - total_h/2
    for i, line in enumerate(lines):
        w = line_widths[i]
        h = line_heights[i]
        x = center[0] - w/2
        # tracking: expand letter spacing by drawing char by char
        if tracking!=0:
            # compute total width with tracking
            char_ws=[]
            for ch in line:
                bbox=font.getbbox(ch)
                char_ws.append(bbox[2]-bbox[0])
            total_w = sum(char_ws) + tracking*(len(line)-1)
            x = center[0] - total_w/2
            for j,ch in enumerate(line):
                draw.text((x, y - font.getbbox(ch)[1]), ch, font=font, fill=fill)
                # advance
                bbox=font.getbbox(ch)
                x += (bbox[2]-bbox[0]) + tracking
        else:
            draw.text((x, y - font.getbbox(line)[1]), line, font=font, fill=fill)
        y += h + h*0.3
    return line_widths, line_heights

def text_bbox(font, text):
    bbox=font.getbbox(text)
    return bbox[2]-bbox[0], bbox[3]-bbox[1]

def draw_glow_text(base_img, text, font, center, fill, glow_color=(216,183,130), glow_radius=30, glow_alpha=0.35, tracking=0):
    # create glow layer
    glow = Image.new("RGBA", (W,H), (0,0,0,0))
    gdraw = ImageDraw.Draw(glow)
    # draw glow multiple times with blur
    # first draw text in glow color at center
    # we draw on temp small image then blur and composite
    # Instead: draw text onto glow, then blur
    try:
        draw_text_centered(gdraw, text, font, center, fill=glow_color+(255,))
    except:
        pass
    # blur
    glow_blurred = glow.filter(ImageFilter.GaussianBlur(glow_radius))
    # composite glow onto base with alpha
    # adjust alpha
    arr = np.array(glow_blurred)
    # multiply alpha channel
    if arr.shape[2]==4:
        arr[:,:,3] = (arr[:,:,3].astype(float) * glow_alpha).astype(np.uint8)
        glow_blurred = Image.fromarray(arr)
    base_img.alpha_composite(glow_blurred)
    # draw main text sharp
    draw = ImageDraw.Draw(base_img)
    draw_text_centered(draw, text, font, center, fill=fill)

def gradient_background(draw, t_global):
    # draw subtle gradient on base image (we do via numpy)
    pass

def make_background_frame(t):
    # base bg solid
    img = Image.new("RGBA", (W,H), BG+(255,))
    # subtle gradient: dark at top, slightly lighter at bottom center
    # create gradient via numpy overlay
    # we will draw via drawing primitives to avoid numpy per frame overhead maybe ok
    # Use radial gradient centered at 0.5,0.7
    # We'll do with PIL gradient using ellipse fills with low alpha
    # For performance, precompute gradient base and just tint slightly per time
    # Let's create gradient via numpy each frame? It's ok: 1920x1080 numpy operation ~2M pixels, 1920 frames => 4e9 pixel ops maybe heavy but numpy fast.
    # We'll do lightweight: draw few translucent ellipses
    # Add inner glow near bottom
    grad = Image.new("RGBA", (W,H), (0,0,0,0))
    gdraw = ImageDraw.Draw(grad)
    # large soft ellipse at center bottom
    for i in range(5):
        alpha = int(12 - i*2)
        r = 1300 + i*180
        bbox = [W//2 - r, H*0.65 - r, W//2 + r, H*0.65 + r]
        gdraw.ellipse(bbox, fill=(30,32,40,alpha))
    # top subtle highlight
    gdraw.ellipse([W*0.2, -400, W*0.8, 600], fill=(40,42,52, 8))
    # cyan accent for tech scenes: add subtle on right
    # blend
    img.alpha_composite(grad)
    # vignette multiply
    # We'll apply vignette later via ImageChops
    return img

def apply_vignette(img):
    # multiply with vignette prepared
    # vignette image is L-like brightness 0-255, multiply
    # convert img to RGB, multiply
    # use ImageChops.multiply
    # vignette is RGB with same size, values 0-255
    # Our vignette is bright center, dark edges: multiply will darken edges
    base = img
    # need to blend vignette: create RGB version
    # Use numpy for speed: img_array * vign_array /255
    # But PIL multiply is fine
    # Create temp RGB vignette with alpha 1
    vig = VIGNETTE.copy()
    # convert img to RGB for multiply then add alpha back
    rgb = Image.new("RGB", (W,H), BG)
    # Actually img is RGBA, we multiply RGB channels
    # Split
    r, g, b, a = img.split()
    rgb_img = Image.merge("RGB", (r,g,b))
    merged = ImageChops.multiply(rgb_img, vig)
    # blend original and multiplied based on strength 0.55
    final_rgb = Image.blend(rgb_img, merged, 0.35)
    r2,g2,b2 = final_rgb.split()
    return Image.merge("RGBA", (r2,g2,b2,a))

def add_grain(img, frame_idx, strength=0.06):
    # add film grain: overlay noise with low opacity
    # we have precomputed grain tile, shift it each frame for animation
    # Use numpy: add subtle noise to RGB
    arr = np.array(img) # (H,W,4) RGBA
    # generate per-frame grain offset
    # Instead of generating new noise, shift tile randomly
    # Use numpy random with seed frame_idx for reproducible
    np.random.seed(frame_idx % 10000)
    noise = np.random.randint(-18, 19, (H, W), dtype=np.int16)  # small variation
    # apply to RGB channels faintly
    for c in range(3):
        channel = arr[:,:,c].astype(np.int16)
        channel = channel + (noise * strength*1.2).astype(np.int16)
        channel = np.clip(channel, 0, 255).astype(np.uint8)
        arr[:,:,c] = channel
    return Image.fromarray(arr)

def add_scanlines_and_chromatic(img, amount=0.0):
    # slight chromatic aberration: shift R and B channels horizontally
    if amount <= 0.001:
        return img
    r,g,b,a = img.split()
    shift = int(amount*4)
    # shift R left, B right
    r_shifted = Image.new("L", (W,H), 0)
    b_shifted = Image.new("L", (W,H), 0)
    # paste cropped
    # R shift left: take r and offset -shift
    r_arr = np.array(r)
    b_arr = np.array(b)
    # simple roll
    r_rolled = np.roll(r_arr, -shift, axis=1)
    b_rolled = np.roll(b_arr, shift, axis=1)
    r_shifted = Image.fromarray(r_rolled)
    b_shifted = Image.fromarray(b_rolled)
    # blend: keep g original, mix r/b
    # Recompose with shifted channels but keep original slightly
    # create final: 30% shift +70% original ?
    r_final = Image.blend(r, r_shifted, 0.35*amount*8)
    b_final = Image.blend(b, b_shifted, 0.35*amount*8)
    return Image.merge("RGBA", (r_final, g, b_final, a))

def draw_grid(img, t, opacity=0.0):
    if opacity <= 0.001: return img
    grid = Image.new("RGBA", (W,H), (0,0,0,0))
    gdraw = ImageDraw.Draw(grid)
    # perspective grid: horizontal lines with perspective
    # Simple: draw vertical and horizontal lines with low alpha, slowly moving
    alpha = int(255 * opacity)
    col = (255,255,255, alpha)
    # vertical lines: spaced, with perspective shrink
    for i in range(-10, 30):
        x = W*0.5 + (i*140) + (t*40)%140 - 140*5
        # add perspective: lines converge to vanishing point at center top?
        # For scene2 horizontal ground grid, we draw horizontal lines with perspective
        gdraw.line([(x, H*0.55), (x*0.7 + W*0.15, H)], fill=(200,200,210, int(alpha*0.15)), width=1)
    # horizontal
    for y in np.linspace(H*0.55, H, 14):
        # perspective: lines width shrink with distance
        w_factor = (y - H*0.55) / (H*0.45)
        x1 = W*0.5 - 900*w_factor
        x2 = W*0.5 + 900*w_factor
        gdraw.line([(x1, y), (x2, y)], fill=(210,210,220, int(alpha*0.18)), width=1)
    img.alpha_composite(grid)
    return img

def draw_browser_window(img, cx, cy, w, h, scale=1.0, rotation=0, alpha=1.0, content_type=0, t=0):
    # draw floating browser window with rounded corners, dot controls, placeholder UI
    # Use PIL with perspective simulated via scaling
    # scale and rotation not true 3D, but we can simulate with affine transform: rotate + scale
    # Create temp image for window
    tw, th = int(w*scale), int(h*scale)
    win = Image.new("RGBA", (tw, th), (0,0,0,0))
    draw = ImageDraw.Draw(win)
    # window bg with slight translucency
    bg_col = (22,24,30, int(240*alpha))
    border_col = (255,255,255, int(28*alpha))
    # rounded rectangle
    radius = int(14*scale)
    # draw rounded rect manually
    draw.rounded_rectangle([0,0,tw,th], radius=radius, fill=bg_col, outline=border_col, width=1)
    # top bar
    bar_h = int(28*scale)
    draw.rounded_rectangle([0,0,tw,bar_h], radius=radius, fill=(30,32,40, int(240*alpha)))
    # fix bottom part of bar to be rect not rounded
    draw.rectangle([0, radius, tw, bar_h], fill=(30,32,40, int(240*alpha)))
    # dots
    dot_r = int(6*scale)
    dot_y = bar_h//2
    dot_x_start = int(16*scale)
    dot_colors = [(255,95,87),(254,188,46),(40,200,64)]
    for i, col in enumerate(dot_colors):
        x = dot_x_start + i*int(18*scale)
        draw.ellipse([x-dot_r, dot_y-dot_r, x+dot_r, dot_y+dot_r], fill=col+(int(255*alpha),))
    # content placeholder: header + grid
    # header line
    pad = int(16*scale)
    content_y = bar_h + pad
    # url bar fake
    draw.rounded_rectangle([tw*0.25, bar_h//2 - int(8*scale), tw*0.75, bar_h//2 + int(8*scale)], radius=int(8*scale), fill=(45,48,58, int(180*alpha)))
    if content_type==0:
        # hero image placeholder gradient
        hero_h = int(90*scale)
        draw.rounded_rectangle([pad, content_y, tw-pad, content_y+hero_h], radius=int(8*scale), fill=(45,48,58, int(180*alpha)))
        # add subtle gradient inside hero: draw inner highlight
        draw.rounded_rectangle([pad, content_y, tw-pad, content_y+hero_h//2], radius=int(8*scale), fill=(60,64,78, int(90*alpha)))
        content_y += hero_h + pad
        # 3 cards row
        card_w = (tw - pad*2 - 2*int(10*scale))//3
        card_h = int(55*scale)
        for i in range(3):
            x1 = pad + i*(card_w + int(10*scale))
            draw.rounded_rectangle([x1, content_y, x1+card_w, content_y+card_h], radius=int(8*scale), fill=(38,40,52, int(200*alpha)))
            # inner lines
            draw.rounded_rectangle([x1+int(8*scale), content_y+int(10*scale), x1+card_w-int(8*scale), content_y+int(14*scale)], radius=2, fill=(90,94,110, int(120*alpha)))
            draw.rounded_rectangle([x1+int(8*scale), content_y+int(22*scale), x1+card_w-int(12*scale), content_y+int(26*scale)], radius=2, fill=(70,74,90, int(100*alpha)))
    elif content_type==1:
        # list style
        for i in range(4):
            y = content_y + i*int(32*scale)
            draw.rounded_rectangle([pad, y, pad+int(36*scale), y+int(36*scale)], radius=6, fill=(55,58,72, int(170*alpha)))
            draw.rounded_rectangle([pad+int(46*scale), y+int(6*scale), tw-pad-int(20*scale), y+int(12*scale)], radius=2, fill=(80,84,104, int(120*alpha)))
            draw.rounded_rectangle([pad+int(46*scale), y+int(18*scale), tw-pad-int(40*scale), y+int(22*scale)], radius=2, fill=(60,64,80, int(100*alpha)))
    elif content_type==2:
        # gallery 2x2
        for row in range(2):
            for col in range(2):
                cw = (tw - pad*2 - int(10*scale))//2
                ch = int(48*scale)
                x1 = pad + col*(cw+int(10*scale))
                y1 = content_y + row*(ch+int(10*scale))
                draw.rounded_rectangle([x1,y1,x1+cw,y1+ch], radius=8, fill=(42,44,56, int(190*alpha)))
    # rotate window: use affine
    if abs(rotation) > 0.001:
        win = win.rotate(rotation, resample=Image.BICUBIC, expand=True)
        tw, th = win.size
    # paste onto img at cx,cy centered
    x0 = int(cx - tw//2)
    y0 = int(cy - th//2)
    img.alpha_composite(win, dest=(x0,y0))
    return img

# 3D helpers
def rot_x(p, a):
    x,y,z = p
    ca, sa = math.cos(a), math.sin(a)
    return (x, y*ca - z*sa, y*sa + z*ca)
def rot_y(p, a):
    x,y,z = p
    ca, sa = math.cos(a), math.sin(a)
    return (x*ca + z*sa, y, -x*sa + z*ca)
def rot_z(p, a):
    x,y,z = p
    ca, sa = math.cos(a), math.sin(a)
    return (x*ca - y*sa, x*sa + y*ca, z)

def project(p, fov=900, cx=W//2, cy=H//2, cam_z=-800, scale_factor=1.0):
    x,y,z = p
    # camera at cam_z looking at origin, fov
    zc = z - cam_z
    if zc <= 1: zc = 1
    s = fov / zc
    return (cx + x*s*scale_factor, cy + y*s*scale_factor, s)

# Precompute 3D models
# Octahedron vertices
OCTAHEDRON_VERTS = [(0,1,0),(1,0,0),(0,0,1),(-1,0,0),(0,0,-1),(0,-1,0)]
OCTAHEDRON_FACES = [(0,1,2),(0,2,3),(0,3,4),(0,4,1),(5,2,1),(5,3,2),(5,4,3),(5,1,4)]
# Ring points
def ring_points(n=64, rx=1, ry=1, rz=0):
    pts=[]
    for i in range(n):
        ang = 2*math.pi*i/n
        pts.append((math.cos(ang)*rx, math.sin(ang)*ry, 0))
    return pts

RING1 = ring_points(90, 1.0, 1.0)
RING2 = ring_points(90, 0.95, 0.95)
RING3 = ring_points(90, 1.05, 1.05)

# Scene rendering functions per time t in seconds (0-DURATION)
def render_scene_01(img, t_local, t_global, progress):
    # t_local 0-5
    # progress 0-1
    draw = ImageDraw.Draw(img)
    # 3D object
    center_x, center_y = W//2, H//2 + 20
    # time-based rotation
    # object scale: starts small point, expands
    s = ease_out_expo(clamp(progress*1.3,0,1))  # scale 0->1
    # extra morph: at 0.5-0.9 rings expand and fade
    # rotations
    rotY = t_global*0.6
    rotX = 0.35 + math.sin(t_global*0.4)*0.2
    # draw rings behind octahedron
    # rings: 3 orientations
    rings = [
        (RING1, 0.0, math.pi*0.35, rotY),
        (RING2, math.pi/2, 0.0, rotY*1.2),
        (RING3, math.pi/3, math.pi/3, rotY*0.8),
    ]
    # camera params animate dolly: fov 700->1100, cam_z -900 -> -500
    fov = lerp(800, 1100, ease_in_out_cubic(progress))
    cam_z = lerp(-1100, -650, ease_in_out_cubic(progress))
    obj_scale = lerp(40, 220, s)  # base size
    # inner glow
    # draw soft glow behind object
    glow_radius = int(obj_scale*2.2)
    glow_alpha = int(18 + 12*math.sin(t_global*2))
    glow_layer = Image.new("RGBA", (W,H), (0,0,0,0))
    gdl = ImageDraw.Draw(glow_layer)
    gdl.ellipse([center_x - glow_radius, center_y - glow_radius, center_x + glow_radius, center_y + glow_radius], fill=(216,183,130, glow_alpha))
    img.alpha_composite(glow_layer.filter(ImageFilter.GaussianBlur(40)))
    # draw rings as lines
    for ring_pts, rx, ry, rz in rings:
        pts3d=[]
        for p in ring_pts:
            # scale
            x,y,z = p[0]*obj_scale, p[1]*obj_scale, p[2]*obj_scale
            # rotations
            x,y,z = rot_x((x,y,z), rx + rotX*0.3)
            x,y,z = rot_y((x,y,z), ry)
            x,y,z = rot_z((x,y,z), rz)
            # project
            px, py, sc = project((x,y,z), fov=fov, cx=center_x, cy=center_y, cam_z=cam_z)
            pts3d.append((px,py,sc,z))
        # draw ring as polyline with depth-based opacity and thickness
        # split into segments
        for i in range(len(pts3d)-1):
            p1 = pts3d[i]; p2 = pts3d[i+1]
            # depth fade: z more negative (behind) fainter
            # average z
            avg_z = (p1[3]+p2[3])/2
            # normalize depth to opacity
            # z ranges -obj_scale .. obj_scale
            depth_factor = (avg_z + obj_scale) / (2*obj_scale)  # 0 front behind? Actually.
            alpha = int(lerp(40, 180, 0.5+0.5*math.sin(avg_z*0.01+rotY))* (0.7+0.3*depth_factor))
            width = max(1, int(lerp(1,3, p1[2]/2)* (0.6+0.4*depth_factor)))
            col = (248,246,241, alpha)
            # glow ring color gold hint
            if i% 12 ==0:
                col = (216,183,130, alpha)
            draw.line([p1[0], p1[1], p2[0], p2[1]], fill=col, width=width)
    # draw octahedron wireframe
    verts_proj=[]
    for v in OCTAHEDRON_VERTS:
        x,y,z = v[0]*obj_scale*0.55, v[1]*obj_scale*0.55, v[2]*obj_scale*0.55
        x,y,z = rot_x((x,y,z), rotX)
        x,y,z = rot_y((x,y,z), rotY)
        x,y,z = rot_z((x,y,z), rotY*0.4)
        px, py,_ = project((x,y,z), fov=fov, cx=center_x, cy=center_y, cam_z=cam_z)
        verts_proj.append((px,py,z))
    for face in OCTAHEDRON_FACES:
        a,b,c = face
        pa, pb, pc = verts_proj[a], verts_proj[b], verts_proj[c]
        # draw triangle edges
        for p1,p2 in [(pa,pb),(pb,pc),(pc,pa)]:
            # depth
            avg_z = (p1[2]+p2[2])/2
            alpha = int(clamp(90 + avg_z*0.15 + 50*ease_out_expo(s), 0, 180))
            draw.line([p1[0],p1[1],p2[0],p2[1]], fill=(255,255,255, alpha), width=2)
        # inner face fill with low alpha when facing camera (simple: average z >0 front)
        # compute face normal roughly via z? skip
    # central bright core point
    core_alpha = int(lerp(255, 160, progress*0.5))
    core_r = int(lerp(4, 14, s))
    core_glow = Image.new("RGBA", (W,H), (0,0,0,0))
    cdl = ImageDraw.Draw(core_glow)
    cdl.ellipse([center_x-core_r*3, center_y-core_r*3, center_x+core_r*3, center_y+core_r*3], fill=(255,255,255, 70))
    img.alpha_composite(core_glow.filter(ImageFilter.GaussianBlur(12)))
    draw.ellipse([center_x-core_r, center_y-core_r, center_x+core_r, center_y+core_r], fill=(255,255,255, core_alpha))
    # At ~2.2s object transforms to reveal MARK
    # progress threshold 0.45
    if progress > 0.42:
        reveal_p = clamp((progress-0.42)/0.28,0,1)  # 0.42->0.70
        e = ease_out_expo(reveal_p)
        # MARK text appears with extrusion and light sweep
        # scale and position: center
        # add light sweep bar moving across text
        font_mark = get_font("syne", 210)
        # we want MARK huge
        text = "MARK"
        # compute bbox to center
        # extrusion: draw multiple layers offset for depth (isometric)
        extrude_depth = int(14 * (1-e)*0.8)  # Actually depth shrinks as it comes forward? Keep constant then
        # For cinematic, draw back-to-front extrusion with darker shades
        # We'll draw 10 layers behind with decreasing opacity and offset (dx,dy)
        # Use dark gold for depth
        # Center for text
        tx, ty = W//2, H//2 + 15
        # Draw extrusion layers first
        # Create temporary layer for extrusion to handle alpha properly? We'll draw directly onto img with layers
        # Offset direction: slightly down-right for 3D effect
        for i in range(10, 0, -1):
            offset = i*1.6
            alpha_layer = int(lerp(12, 70, i/10) * e)
            shade = int(lerp(30, 90, i/10))
            col = (shade+60, shade+50, shade+30, alpha_layer)
            # use slightly darker
            draw_text_centered(draw, text, font_mark, (tx+offset, ty+offset), fill=col)
        # Draw main text with glow
        # Light sweep: create gradient sweeping bar across text bounding box
        # First draw glow
        glow_alpha2 = int(lerp(0, 60, e))
        # we can use draw_glow_text manually? Use glow layer
        # Draw main text via helper but need light sweep effect: we'll composite sweep after
        # For sweep, we compute sweep position x from left to right
        sweep_t = clamp((progress-0.52)/0.22,0,1)
        sweep_e = ease_in_out_cubic(sweep_t)
        # measure text width for sweep mask
        bbox_w, bbox_h = text_bbox(font_mark, text)
        # draw main text solid
        # We'll create text mask for sweep
        # Create text image to get precise mask
        text_mask = Image.new("L", (W,H), 0)
        mdraw = ImageDraw.Draw(text_mask)
        draw_text_centered(mdraw, text, font_mark, (tx,ty), fill=(255,))
        # sweep bar: white soft bar moving
        sweep_x = lerp(tx - bbox_w*0.7, tx + bbox_w*0.7, sweep_e)
        sweep_w = bbox_w*0.35
        # create sweep gradient image
        sweep_img = Image.new("RGBA", (W,H), (0,0,0,0))
        sdraw = ImageDraw.Draw(sweep_img)
        # draw vertical bar with gradient alpha (center bright, edges fade)
        for o in range(int(sweep_w)):
            alpha_bar = int( 130 * (1 - abs(o - sweep_w/2)/(sweep_w/2)) * clamp(sweep_t*3,0,1) * (1-clamp((sweep_t-0.7)/0.3,0,1)*1) )
            if alpha_bar>0:
                x = int(sweep_x - sweep_w/2 + o)
                # skewed bar for cinematic: slight tilt
                sdraw.line([(x, ty - bbox_h*0.7), (x-30, ty + bbox_h*0.7)], fill=(255,255,255, alpha_bar), width=1)
        # apply sweep only where text exists (multiply with mask)
        # Create sweep masked: sweep_img alpha * mask
        sweep_arr = np.array(sweep_img)
        mask_arr = np.array(text_mask)
        # sweep alpha modulated by mask
        sweep_arr[:,:,3] = (sweep_arr[:,:,3].astype(float) * (mask_arr/255) * 0.9).astype(np.uint8)
        sweep_final = Image.fromarray(sweep_arr)
        # Now draw main text: first glow
        # glow layer
        glow_layer2 = Image.new("RGBA", (W,H), (0,0,0,0))
        gdraw2 = ImageDraw.Draw(glow_layer2)
        draw_text_centered(gdraw2, text, font_mark, (tx,ty), fill=(216,183,130,255))
        glow_blur = glow_layer2.filter(ImageFilter.GaussianBlur(22))
        # reduce alpha
        g_arr = np.array(glow_blur)
        g_arr[:,:,3] = (g_arr[:,:,3]*0.42*e).astype(np.uint8)
        img.alpha_composite(Image.fromarray(g_arr))
        # main text
        draw_text_centered(draw, text, font_mark, (tx,ty), fill=(248,246,241, int(255*e)))
        # composite sweep on top
        img.alpha_composite(sweep_final)
        # subtle reflection under text (mirror fade)
        if e > 0.5:
            refl_alpha = int(lerp(0, 28, ease_out_cubic((e-0.5)*2)))
            refl = Image.new("RGBA", (W,H), (0,0,0,0))
            rdraw = ImageDraw.Draw(refl)
            # flip vertically: draw text upside down with gradient alpha
            # We'll create flipped text image then composite with gradient mask
            txt_img = Image.new("RGBA", (W,H), (0,0,0,0))
            tdraw = ImageDraw.Draw(txt_img)
            draw_text_centered(tdraw, text, font_mark, (tx, ty+ bbox_h*0.78), fill=(248,246,241, refl_alpha))
            # flip vertical
            txt_img = txt_img.transpose(Image.FLIP_TOP_BOTTOM)
            # crop to reflection area? Keep as is but mask with vertical fade
            # create vertical gradient mask
            grad_mask = Image.new("L", (W,H), 0)
            gmdraw = ImageDraw.Draw(grad_mask)
            # gradient from ty+bbox_h*0.3 down to ty+bbox_h*0.9 fades out
            for y in range(int(ty + bbox_h*0.25), int(ty + bbox_h*0.95)):
                alpha_g = int( 255 * (1 - (y - (ty+bbox_h*0.25))/(bbox_h*0.7)) * refl_alpha/60 )
                gmdraw.line([(0,y),(W,y)], fill=alpha_g)
            txt_arr = np.array(txt_img)
            mask_arr2 = np.array(grad_mask)
            txt_arr[:,:,3] = (txt_arr[:,:,3].astype(float) * (mask_arr2/255)).astype(np.uint8)
            txt_img2 = Image.fromarray(txt_arr)
            img.alpha_composite(txt_img2.filter(ImageFilter.GaussianBlur(1)))
    else:
        # still show subtle hint text "MARK" very faint behind object for depth? Not needed
        pass
    # vignette already applied elsewhere, but add top label
    if progress > 0.75:
        label_p = clamp((progress-0.75)/0.25,0,1)
        le = ease_out_expo(label_p)
        mono_font = get_font("mono", 13)
        # top bar: "01 — THE BEGINNING" at top center with tracking
        # draw subtle line
        line_y = 78
        line_alpha = int(lerp(0, 90, le))
        draw.line([(W//2 - 400*le, line_y), (W//2 + 400*le, line_y)], fill=(255,255,255, line_alpha), width=1)
        label = "01  —  THE BEGINNING"
        lw, lh = text_bbox(mono_font, label)
        draw_text_centered(draw, label, mono_font, (W//2, line_y - 18), fill=(200,202,210, int(lerp(0,255,le))), tracking=2)
    # film dust particles subtle moving
    # draw few drifting particles in dark space
    random.seed(42)
    for i in range(18):
        px = (W*0.5 + math.sin(t_global*0.3 + i*1.7)*W*0.45 + i*73) % W
        py = (H*0.5 + math.cos(t_global*0.2 + i*1.3)*H*0.45 + i*47) % H
        # parallax move slowly
        alpha_p = int(30 + 20*math.sin(t_global + i))
        size_p = 1 + (i%3)
        draw.ellipse([px-size_p, py-size_p, px+size_p, py+size_p], fill=(255,255,255, alpha_p))
    return img

def render_scene_02(img, t_local, t_global, progress):
    # local 0..5.5 (5.0-10.5)
    # progress 0-1
    draw = ImageDraw.Draw(img)
    # background grid subtle
    # draw perspective ground grid with animated scroll
    grid_opacity = lerp(0.0, 0.45, ease_out_cubic(clamp(progress*1.8,0,1))) * (1 - clamp((progress-0.85)/0.15,0,1))
    img = draw_grid(img, t_global, opacity=grid_opacity)
    # Add horizon glow line
    horizon_y = H*0.58
    glow_h = 120
    horizon = Image.new("RGBA", (W,H), (0,0,0,0))
    hdraw = ImageDraw.Draw(horizon)
    for y in range(int(horizon_y - glow_h), int(horizon_y + 1)):
        alpha = int( (1 - abs(y - horizon_y)/glow_h) * 22 * grid_opacity)
        hdraw.line([(0,y),(W,y)], fill=(216,183,130, alpha))
    img.alpha_composite(horizon.filter(ImageFilter.GaussianBlur(6)))
    # Top label "02 — WHO AM I?"
    mono = get_font("mono", 13)
    mono_big = get_font("mono", 11)
    # label fade in
    label_a = int(clamp(progress/0.15,0,1)*200)
    if label_a>0:
        draw_text_centered(ImageDraw.Draw(img), "02  —  WHO AM I?", mono, (W//2, 78), fill=(200,202,210, label_a), tracking=2)
        # thin line under label
        la = int(label_a*0.6)
        draw_line_alpha = ImageDraw.Draw(img)
        draw_line_alpha.line([(W//2-380, 98),(W//2+380,98)], fill=(255,255,255, la//3), width=1)
    # Two phases: 0-0.45 => "MY NAME IS MARK." ; 0.45-1 => "14 YEARS OLD."
    # Actually we overlap with transition
    # For first text block, we animate each word with kinetic perspective
    # Use large Syne font for display
    # Helper to draw kinetic text line with perspective shear and scale
    def draw_kinetic_line(text, font, center, prog, direction=1, shear=0.0, scale_y=1.0, opacity=1.0, gold=False):
        # prog 0-1 entrance
        # direction: 1 from left, -1 from right?
        # animate x offset and scale
        e = ease_out_expo(clamp(prog,0,1))
        eo = ease_out_cubic(clamp(prog,0,1))
        # offset
        offset_x = lerp(120*direction, 0, e)
        scale = lerp(0.88, 1.0, e)
        alpha = int(255*opacity*clamp(prog*3,0,1) * (1-clamp((prog-0.85)/0.15,0,1) if prog>0.85 else 1))
        # create temp image for shear/scale effect
        # We'll render text to temp image then transform with affine
        bbox_w, bbox_h = text_bbox(font, text)
        # add padding
        pad = 100
        tmp = Image.new("RGBA", (bbox_w+pad*2, bbox_h+pad*2), (0,0,0,0))
        tmp_draw = ImageDraw.Draw(tmp)
        tmp_center = (tmp.width//2, tmp.height//2)
        col = GOLD if gold else WHITE
        draw_text_centered(tmp_draw, text, font, tmp_center, fill=col+(255,))
        # apply shear via affine transform: shear X
        # PIL affine: (a,b,c,d,e,f) => x' = a*x + b*y + c, y' = d*x + e*y + f
        # shear: b = shear
        # scale_y applied via e
        # also scale uniform
        a = scale
        b = shear*0.4
        c = tmp.width//2 - tmp.width//2*a - tmp.height//2*b + offset_x
        d = 0
        e2 = scale*scale_y
        f = tmp.height//2 - tmp.height//2*e2
        # transform
        skewed = tmp.transform((bbox_w+pad*2, bbox_h+pad*2), Image.AFFINE, (a,b,c,d,e2,f), resample=Image.BICUBIC)
        # composite onto main at center
        x0 = int(center[0] - skewed.width//2)
        y0 = int(center[1] - skewed.height//2)
        # adjust alpha
        if alpha <255:
            arr = np.array(skewed)
            arr[:,:,3] = (arr[:,:,3].astype(float)*alpha/255).astype(np.uint8)
            skewed = Image.fromarray(arr)
        img.alpha_composite(skewed, dest=(x0, y0))
        return bbox_w, bbox_h

    # First phrase: MY NAME IS / MARK.
    # Split timing
    # t_local mapping: 0-5.5
    # 0.0-0.25: MY NAME IS appears
    # 0.15-0.45: MARK. appears bigger
    # 0.45-0.7: transition out
    # Let's compute per text
    p1_in = clamp((progress - 0.00)/0.22,0,1)  # MY NAME IS
    p1_stay = 1.0 if progress <0.55 else clamp(1 - (progress-0.55)/0.18,0,1) # fade out after
    p2_in = clamp((progress - 0.12)/0.28,0,1) # MARK.
    p2_stay = 1.0 if progress <0.62 else clamp(1 - (progress-0.62)/0.20,0,1)

    # perspective camera move: slight rotation over time
    cam_shear = lerp(-0.18, 0.12, progress)
    cam_scale_y = lerp(0.92, 1.04, ease_in_out_cubic(progress))

    syne_big = get_font("syne", 118)
    syne_huge = get_font("syne", 168) # for MARK.
    # Also need smaller for MY NAME IS
    syne_mid = get_font("syne", 92)

    center_main = (W//2, H//2 - 20)
    if p1_in >0 and p1_stay>0:
        # MY NAME IS
        # draw with stagger per word? Simplify two lines
        # MY NAME IS at y-80
        op = p1_stay * clamp(p1_in*1.2,0,1)
        # add slit mask reveal: use alpha gradient left to right
        draw_kinetic_line("MY NAME IS", syne_mid, (center_main[0], center_main[1]-68), p1_in, direction=-1, shear=cam_shear, scale_y=cam_scale_y, opacity=op)
        # subtle underline
        if progress >0.18 and progress<0.58:
            underline_p = clamp((progress-0.18)/0.20,0,1)
            ue = ease_out_expo(underline_p)
            ux1 = W//2 - 520*ue
            ux2 = W//2 + 520*ue
            uy = center_main[1] - 12
            ua = int(120 * (1-clamp((progress-0.5)/0.08,0,1)))
            draw.line([(ux1, uy),(ux2, uy)], fill=(216,183,130, ua), width=2)
            # second thin line
            draw.line([(ux1+20, uy+6),(ux2-20, uy+6)], fill=(255,255,255, ua//3), width=1)
    if p2_in>0 and p2_stay>0:
        # MARK.
        # huge, with gold dot
        # We'll split MARK and . for gold accent
        # draw MARK and . separately? Simpler draw "MARK." then overlay . in gold
        op2 = p2_stay * clamp(p2_in*1.1,0,1)
        # Determine if we should use shear with stronger effect for drama
        shear2 = lerp(0.22, -0.08, progress)
        draw_kinetic_line("MARK.", syne_huge, (center_main[0]+4, center_main[1]+72), p2_in, direction=1, shear=shear2, scale_y=lerp(0.90,1.08, ease_in_out_cubic(clamp((progress-0.12)/0.5,0,1))), opacity=op2)
        # add gold glow behind dot? Simulate by drawing dot separately
        # The dot in MARK. will be gold - we can overlay gold dot at calculated position
        # Estimate dot position: near right edge
        # To find exact dot, we can render text and measure: easier approximate: text width * ~0.92
        bbox_w,_ = text_bbox(syne_huge, "MARK.")
        dot_x = W//2 + bbox_w*0.46
        dot_y = center_main[1]+72 + 32
        dot_alpha = int(220*op2*clamp(p2_in*2,0,1))
        if dot_alpha>10:
            # glow behind dot
            glow = Image.new("RGBA", (W,H), (0,0,0,0))
            gdraw = ImageDraw.Draw(glow)
            gdraw.ellipse([dot_x-24, dot_y-24, dot_x+24, dot_y+24], fill=(216,183,130, int(dot_alpha*0.25)))
            img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(12)))
            # dot itself is gold - we need to erase white dot and draw gold. Our kinetic drew white, so draw gold over
            draw.ellipse([dot_x-6, dot_y-10, dot_x+6, dot_y+2], fill=(216,183,130, dot_alpha))

    # Second part: 14 YEARS OLD.
    # appears 0.50-1.0
    p3_in = clamp((progress - 0.48)/0.28,0,1)  # for "14"
    p4_in = clamp((progress - 0.58)/0.24,0,1)  # for "YEARS OLD"
    # background large "14" watermark faint behind? Add
    if p3_in>0:
        # big 14 huge behind
        watermark_font = get_font("syne", 620)
        wm_alpha = int(lerp(0, 14, ease_out_cubic(p3_in)))
        if wm_alpha>0:
            # draw watermark centered, very low opacity
            tmp_wm = Image.new("RGBA", (W,H), (0,0,0,0))
            wmdraw = ImageDraw.Draw(tmp_wm)
            draw_text_centered(wmdraw, "14", watermark_font, (W//2+30, H//2+90), fill=(255,255,255, wm_alpha))
            # blur slightly
            tmp_wm = tmp_wm.filter(ImageFilter.GaussianBlur(2))
            img.alpha_composite(tmp_wm)
        # main "14" huge left side
        syne_14 = get_font("syne", 340)
        inter_years = get_font("space", 58)
        mono_14label = get_font("mono", 14)
        # 14 position left
        op14 = clamp(p3_in*1.4,0,1)
        e14 = ease_out_expo(p3_in)
        # 14 at (W*0.38, H*0.52)
        cx14 = lerp(W*0.5+120, W*0.42, e14)
        cy14 = H*0.56
        # draw 14 with extrusion similar to MARK scene
        # extrusion
        for i in range(12,0,-1):
            off = i*1.4
            alphe = int(lerp(10, 50, i/12)*op14)
            col = (40,42,52, alphe)
            dd = ImageDraw.Draw(img)
            draw_text_centered(dd, "14", syne_14, (cx14+off, cy14+off), fill=col)
        # glow
        glow14 = Image.new("RGBA", (W,H), (0,0,0,0))
        gd14 = ImageDraw.Draw(glow14)
        draw_text_centered(gd14, "14", syne_14, (cx14, cy14), fill=(216,183,130, 255))
        gb = glow14.filter(ImageFilter.GaussianBlur(26))
        arr = np.array(gb)
        arr[:,:,3] = (arr[:,:,3]*0.30*op14).astype(np.uint8)
        img.alpha_composite(Image.fromarray(arr))
        draw_text_centered(ImageDraw.Draw(img), "14", syne_14, (cx14, cy14), fill=(248,246,241, int(255*op14)))
        # YEARS OLD stacked to right of 14
        if p4_in>0:
            ep = ease_out_expo(p4_in)
            opy = clamp(p4_in*1.2,0,1)
            # position
            years_x = lerp(W*0.78, W*0.70, ep)
            years_y1 = H*0.50
            years_y2 = H*0.66
            # YEARS
            draw_text_centered(ImageDraw.Draw(img), "YEARS", inter_years, (years_x, years_y1), fill=(248,246,241, int(255*opy)))
            # OLD with gold?
            # OLD
            # We'll make OLD slightly larger and track
            outfit_old = get_font("syne", 92)
            draw_text_centered(ImageDraw.Draw(img), "OLD", outfit_old, (years_x, years_y2), fill=(216,183,130, int(255*opy)))
            # underline under OLD
            if p4_in>0.6:
                up = clamp((p4_in-0.6)/0.22,0,1)
                ue = ease_out_expo(up)
                uw = lerp(0, 220, ue)
                uy = years_y2 + 52
                draw.line([(years_x - uw//2, uy),(years_x + uw//2, uy)], fill=(216,183,130, int(160*opy)), width=2)
                draw.line([(years_x - uw//2+10, uy+7),(years_x + uw//2-10, uy+7)], fill=(255,255,255, int(40*opy)), width=1)
            # label "14 YEARS OLD — BORN TO CREATE" maybe small mono below
            mono_a = int(160*opy*clamp((p4_in-0.3)/0.4,0,1))
            if mono_a>0:
                draw_text_centered(ImageDraw.Draw(img), "FOURTEEN  —  BORN TO CREATE  —  2025", mono_14label, (years_x, years_y2+82), fill=(180,182,190, mono_a), tracking=1)
        # dot accent near 14
        if p3_in>0.4:
            da = clamp((p3_in-0.4)/0.3,0,1)
            draw.ellipse([cx14+118*ease_out_expo(da), cy14+48, cx14+128*ease_out_expo(da), cy14+58], fill=(216,183,130, int(200*da)))

    # frame number bottom left
    frame_a = int(clamp(progress/0.1,0,1)*140)
    if frame_a>0:
        small_mono = get_font("mono", 11)
        draw_text_centered(ImageDraw.Draw(img), "SCENE 02  •  05.0S — 10.5S", small_mono, (W*0.14, H-36), fill=(160,162,170, frame_a), tracking=1)
        draw_text_centered(ImageDraw.Draw(img), "1920×1080  •  60 FPS", small_mono, (W*0.86, H-36), fill=(160,162,170, frame_a), tracking=1)

    return img

def render_scene_03(img, t_local, t_global, progress):
    # progress 0-1 for scene 03, local 0..8 (10.5-18.5)
    draw = ImageDraw.Draw(img)
    # background: subtle tech grid + floating browser windows
    # windows orbit around camera
    # define windows configurations: 6 windows
    # Each window has orbit radius and angle speed
    # We'll compute per window transform based on t_global
    # progress drives windows fly-in: at start windows far (z large, small scale), move in
    # Use 3D-like placement: place windows on circle around center, with depth z
    num_windows = 6
    base_angles = [i * (360/num_windows) for i in range(num_windows)]
    for i in range(num_windows):
        base_ang = base_angles[i] * math.pi/180
        # orbit speed
        speed = 0.18 + (i%3)*0.05
        ang = base_ang + t_global*speed
        # radius varies per window for depth layers
        radius = 360 + (i%3)*120
        # z depth simulation via scale: windows with larger radius also further?
        # Use depth = sin(ang) for front/back
        depth_factor = math.sin(ang)  # -1 back, 1 front
        # scale based on depth
        scale = lerp(0.62, 1.08, (depth_factor+1)/2)
        # fly-in effect: progress 0-0.3 windows scale from 0.2 to scale with stagger
        stagger = i*0.06
        fly_p = clamp((progress - stagger)/0.34,0,1)
        fly_e = ease_out_expo(fly_p)
        scale *= lerp(0.25, 1.0, fly_e)
        # position
        cx = W//2 + math.cos(ang)*radius*1.1
        # vertical offset: add slight sine vertical orbit
        cy = H//2 + math.sin(ang*1.3)*90 - 30 + math.sin(t_global*0.9 + i)*14
        # depth ordering: draw back to front sorted by depth_factor, but we are looping; we will draw after sorting
        # Instead collect and sort
        pass  # we will collect

    # Better: collect window params and sort
    windows=[]
    for i in range(num_windows):
        base_ang = base_angles[i]*math.pi/180
        speed = 0.18 + (i%3)*0.05
        ang = base_ang + t_global*speed*0.7
        radius = 360 + (i%3)*110
        depth_factor = math.sin(ang)
        scale = lerp(0.62, 1.08, (depth_factor+1)/2)
        stagger = i*0.07
        fly_p = clamp((progress - stagger)/0.34,0,1)
        fly_e = ease_out_expo(fly_p)
        scale *= lerp(0.45, 1.0, fly_e)
        # opacity also depth based + fly
        alpha = lerp(0.45, 1.0, (depth_factor+1)/2) * fly_e
        # clamp min visible
        alpha = max(0.0, alpha)
        cx = W//2 + math.cos(ang)*radius*1.15
        cy = H//2 + math.sin(ang*0.9)*95 - 18 + math.sin(t_global*0.7+i)*10
        w = 380 + (i%2)*40
        h = 230 + (i%3)*18
        rot = math.sin(ang)*4 + math.cos(t_global*0.5+i)*2
        ct = i % 3
        windows.append((depth_factor, cx, cy, w, h, scale, rot, alpha, ct, fly_e))

    windows.sort(key=lambda x: x[0]) # back first
    for depth_factor, cx, cy, w, h, scale, rot, alpha, ct, fly_e in windows:
        if alpha <0.05: continue
        # add motion blur for fast moving? not needed
        img = draw_browser_window(img, cx, cy, w, h, scale=scale, rotation=rot, alpha=alpha, content_type=ct, t=t_global)

    # connecting lines between windows: subtle particle lines
    # draw lines between window centers with low opacity, only for front windows depth_factor>0
    front_windows = [w for w in windows if w[0] > -0.2]
    if len(front_windows)>1:
        line_layer = Image.new("RGBA", (W,H), (0,0,0,0))
        ldraw = ImageDraw.Draw(line_layer)
        for i in range(len(front_windows)-1):
            w1 = front_windows[i]
            w2 = front_windows[i+1]
            # interpolate line with dash
            x1, y1 = w1[1], w1[2]
            x2, y2 = w2[1], w2[2]
            # dashed
            dist = math.hypot(x2-x1, y2-y1)
            if dist < 30 or dist>800: continue
            # opacity
            a = int(18 * (1 - dist/800) * progress)
            ldraw.line([(x1,y1),(x2,y2)], fill=(123,225,255, a), width=1)
            # small dot moving along line
            t_d = (t_global*0.6 + i*0.7) % 1.0
            mx = lerp(x1, x2, t_d)
            my = lerp(y1, y2, t_d)
            ldraw.ellipse([mx-2, my-2, mx+2, my+2], fill=(123,225,255, a*2))
        img.alpha_composite(line_layer)

    # Top label
    mono = get_font("mono", 13)
    label_a = int(clamp(progress/0.12,0,1)*200)
    if label_a>0:
        draw_text_centered(ImageDraw.Draw(img), "03  —  WHAT I CREATE", mono, (W//2, 78), fill=(200,202,210, label_a), tracking=2)
        draw.line([(W//2-380,98),(W//2+380,98)], fill=(255,255,255, int(label_a*0.3)), width=1)

    # Center typography: I DESIGN. / I CREATE. / I INSPIRE.
    # Each appears sequentially with glitch/chromatic
    # timings within scene: 0.10-0.35 DESIGN, 0.35-0.60 CREATE, 0.60-0.90 INSPIRE (stay a bit overlapping)
    syne = get_font("syne", 132)
    mono_small = get_font("mono", 12)
    # We'll define 3 phrases
    phrases = [
        ("I DESIGN.", 0.08, 0.28),
        ("I CREATE.", 0.33, 0.53),
        ("I INSPIRE.", 0.58, 0.90),
    ]
    for text, t_start, t_end in phrases:
        # progress relative
        p_in = clamp((progress - t_start)/0.18,0,1)
        p_out = clamp((progress - t_end)/0.16,0,1)
        if p_in <=0: continue
        if p_out >=1: continue # fully out
        # opacity: in then hold then out
        opacity = clamp(p_in*2.2,0,1) * (1 - ease_in_out_cubic(p_out))
        if opacity <0.01: continue
        e_in = ease_out_expo(p_in)
        e_out = ease_in_out_cubic(p_out)
        # scale and y offset
        # Entrance: scale from 0.82 + slide up
        scale = lerp(0.86, 1.0, e_in) * lerp(1.0, 0.92, e_out)
        y_offset = lerp(42, 0, e_in) + lerp(0, -38, e_out)
        # center y: adjust per phrase to create stacking? Actually we want same center, one at a time
        center = (W//2, H//2 - 10 + y_offset)
        # glitch effect for 0.05s after entrance: random offsets
        glitch = 0
        if p_in >0.15 and p_in <0.28:
            glitch = (random.random()-0.5)*6 * (1-p_in/0.28)
        # chromatic amount
        chroma = 0
        if p_in >0.05 and p_in <0.22:
            chroma = lerp(0.9, 0.0, clamp((p_in-0.05)/0.17,0,1))
        # draw with offset for glitch: duplicate R/B offset
        # Create temp text image to apply effects
        bbox_w, bbox_h = text_bbox(syne, text)
        pad=80
        tmp = Image.new("RGBA", (bbox_w+pad*2, bbox_h+pad*2), (0,0,0,0))
        tmp_draw = ImageDraw.Draw(tmp)
        tmp_center = (tmp.width//2, tmp.height//2)
        # draw text in white with glow
        # For gold accent on verb? Make DESIGN/CREATE/INSPIRE gold? Actually "I" white, verb gold
        # Split text into "I " and verb
        parts = text.split(" ")
        # We'll draw "I" white and verb gold
        # Measure I part
        i_part = parts[0]+" "
        verb = parts[1]
        font_i = syne
        # Measure widths
        wi, hi = text_bbox(font_i, i_part)
        wv, hv = text_bbox(font_i, verb)
        total_w = wi + wv
        # draw I
        # need to center total
        x_i = tmp_center[0] - total_w//2
        y_base = tmp_center[1]
        # draw I
        tmp_draw.text((x_i, y_base - hi//2 - font_i.getbbox(i_part)[1] - 10), i_part, font=font_i, fill=(248,246,241,255))
        tmp_draw.text((x_i+wi, y_base - hv//2 - font_i.getbbox(verb)[1] - 10), verb, font=font_i, fill=(216,183,130,255))
        # apply scale via transform? We'll scale tmp via resize with factor
        # Instead of affine, we scale via resized image
        # scale tmp
        if abs(scale-1.0)>0.001:
            nw = int(tmp.width * scale)
            nh = int(tmp.height * scale)
            tmp = tmp.resize((nw, nh), Image.BICUBIC)
        # glitch offset: split channels
        if chroma>0.01 or abs(glitch)>0.1:
            # create glitch by offsetting R and B channels
            r,g,b,a = tmp.split()
            # offset
            off = int(glitch + chroma*3)
            if off!=0:
                r = Image.new("L", tmp.size, 0)
                b = Image.new("L", tmp.size, 0)
                # we need to offset existing channels: we have original r,g,b ; we shift copies
                orig_r, orig_g, orig_b, _ = tmp.split()
                r_off = np.array(orig_r); g_off = np.array(orig_g); b_off = np.array(orig_b)
                # roll
                r_rolled = np.roll(r_off, off, axis=1)
                b_rolled = np.roll(b_off, -off, axis=1)
                r = Image.fromarray(r_rolled)
                b = Image.fromarray(b_rolled)
                g = orig_g
                tmp = Image.merge("RGBA", (r,g,b,a))
                # add scanline
                if chroma>0.3:
                    arr = np.array(tmp)
                    # add horizontal distortion lines
                    for y in range(0, tmp.height, 12):
                        if random.random()<0.15:
                            arr[y:y+1, :, 0] = np.clip(arr[y:y+1, :, 0].astype(int)+40,0,255)
                    tmp = Image.fromarray(arr)
        # glow behind
        glow_tmp = tmp.copy()
        # tint glow gold
        # blur
        glow_blurred = glow_tmp.filter(ImageFilter.GaussianBlur(18))
        arr = np.array(glow_blurred)
        arr[:,:,3] = (arr[:,:,3]*0.32*opacity).astype(np.uint8)
        glow_img = Image.fromarray(arr)
        # composite glow and tmp onto main
        x0 = int(center[0] - tmp.width//2 + glitch)
        y0 = int(center[1] - tmp.height//2)
        # adjust opacity of tmp
        if opacity <1:
            arr2 = np.array(tmp)
            arr2[:,:,3] = (arr2[:,:,3]*opacity).astype(np.uint8)
            tmp = Image.fromarray(arr2)
        img.alpha_composite(glow_img, dest=(x0,y0))
        img.alpha_composite(tmp, dest=(x0,y0))
        # subtle reflection
        # add small mono label under each phrase
        if p_in>0.4 and p_out<0.6:
            sub_op = int(140*opacity)
            if sub_op>0:
                label_map = {
                    "I DESIGN.": "WIREFRAMES  •  SYSTEMS  •  AESTHETICS",
                    "I CREATE.": "CODE  •  MOTION  •  INTERACTION",
                    "I INSPIRE.": "EXPERIENCES  •  EMOTIONS  •  FUTURE",
                }
                sub = label_map.get(text, "")
                draw_text_centered(ImageDraw.Draw(img), sub, mono_small, (W//2, center[1]+ 88), fill=(160,162,170, sub_op), tracking=1)

    # bottom frame info
    small_mono = get_font("mono", 11)
    fa = int(clamp(progress/0.1,0,1)*140 * (1-clamp((progress-0.92)/0.08,0,1)))
    if fa>0:
        draw_text_centered(ImageDraw.Draw(img), "SCENE 03  •  10.5S — 18.5S", small_mono, (W*0.14, H-36), fill=(160,162,170, fa), tracking=1)
        draw_text_centered(ImageDraw.Draw(img), "INTERFACES  •  3D  •  MOTION", small_mono, (W*0.86, H-36), fill=(160,162,170, fa), tracking=1)

    return img

def render_scene_04(img, t_local, t_global, progress):
    # most climactic, multi-layer
    draw = ImageDraw.Draw(img)
    # background: large soft gradient orb behind text, volumetric beams
    # orb
    orb_layer = Image.new("RGBA", (W,H), (0,0,0,0))
    odraw = ImageDraw.Draw(orb_layer)
    # orb at center behind text
    orb_cx, orb_cy = W//2, H//2 + 10
    orb_r = int(lerp(420, 520, ease_in_out_cubic(progress)))
    # draw radial gradient via ellipses with decreasing alpha
    for i in range(orb_r, 0, -20):
        alpha = int( (1 - i/orb_r) * 28 * clamp(progress*1.5,0,1) * (1 - progress*0.2))
        # color blend gold to cyan
        # inner gold, outer subtle blue
        # lerp color based on i
        tcol = i/orb_r
        rcol = int(lerp(216, 30, tcol*0.3))
        gcol = int(lerp(183, 32, tcol*0.3))
        bcol = int(lerp(130, 50, tcol*0.4))
        odraw.ellipse([orb_cx - i, orb_cy - i, orb_cx + i, orb_cy + i], fill=(rcol,gcol,bcol, alpha))
    img.alpha_composite(orb_layer.filter(ImageFilter.GaussianBlur(28)))
    # beams: 5 light beams converging to center top
    beam_layer = Image.new("RGBA", (W,H), (0,0,0,0))
    bdraw = ImageDraw.Draw(beam_layer)
    for i in range(5):
        ang = math.radians(-50 + i*25 + math.sin(t_global*0.4 + i)*4)
        length = 900
        x0 = orb_cx + math.cos(ang)*length
        y0 = orb_cy + math.sin(ang)*length
        # beam width varies with progress
        width_beam = int(lerp(40, 120, ease_in_out_cubic(progress))* (0.6 + 0.4*math.cos(t_global*0.5+i)))
        # create polygon beam from orb_cx, orb_cy to x0,y0 with width
        # perpendicular
        perp_ang = ang + math.pi/2
        dx = math.cos(perp_ang)*width_beam/2
        dy = math.sin(perp_ang)*width_beam/2
        poly=[(orb_cx+dx*0.15, orb_cy+dy*0.15),(x0+dx, y0+dy),(x0-dx, y0-dy),(orb_cx-dx*0.15, orb_cy-dy*0.15)]
        bdraw.polygon(poly, fill=(216,183,130, 6))
    img.alpha_composite(beam_layer.filter(ImageFilter.GaussianBlur(12)))

    # top label
    mono = get_font("mono", 13)
    label_a = int(clamp(progress/0.14,0,1)*200)
    if label_a>0:
        draw_text_centered(ImageDraw.Draw(img), "04  —  MY PHILOSOPHY", mono, (W//2, 78), fill=(200,202,210, label_a), tracking=2)
        draw.line([(W//2-380,98),(W//2+380,98)], fill=(255,255,255, int(label_a*0.3)), width=1)

    # Main phrase: I CREATE WEBSITES / THAT INSPIRE.
    # Split into 3 lines? For impact: line1 "I CREATE", line2 "WEBSITES", line3 "THAT INSPIRE."
    # Animation per word staggered
    # progress timeline: 0.0-0.25 entrance, 0.25-0.80 hold with subtle parallax, 0.80-1.0 exit transition to next
    # We'll create 3 lines centered vertically
    # Fonts:
    syne_thin = get_font("syne", 96)  # for I CREATE
    syne_big = get_font("syne", 132) # for WEBSITES
    syne_mid = get_font("syne", 98) # for THAT INSPIRE
    # We'll also draw extrusion layers for depth: 8 layers per line offset in Z
    lines = [
        ("I CREATE", syne_thin, -112),
        ("WEBSITES", syne_big, 10),
        ("THAT INSPIRE.", syne_mid, 128),
    ]
    # overall entrance
    overall_in = clamp(progress/0.22,0,1)
    overall_e = ease_out_expo(overall_in)
    # subtle camera orbit
    cam_shear = math.sin(t_global*0.35)*0.06
    # For each line, add staggered entrance
    for idx, (text, font, y_off_base) in enumerate(lines):
        stagger = idx*0.07
        p_in = clamp((progress - stagger)/0.24,0,1)
        if p_in <=0: continue
        e_in = ease_out_expo(p_in)
        # opacity with hold
        p_out = clamp((progress - 0.82)/0.18,0,1)
        opacity = (1 - ease_in_out_cubic(p_out)) * clamp(p_in*1.3,0,1) * overall_e
        if opacity <0.005: continue
        center = (W//2 + cam_shear*120, H//2 + y_off_base + lerp(40, 0, e_in))
        # scale
        scale = lerp(0.84, 1.0, e_in) * lerp(1.0, 0.96, p_out)
        # extrusion depth: 10 layers behind with depth fading
        # Use gold tint for extrusion? Deep layers darker
        # We'll draw extrusion first
        extrude_depth = 12
        for d in range(extrude_depth, 0, -1):
            off_x = d*1.2 + cam_shear*d*0.6
            off_y = d*1.2
            alpha_layer = int(lerp(10, 60, d/extrude_depth) * opacity * 0.55)
            # shade darker for deeper (near-black extrusion for premium depth)
            shade = int(lerp(6, 26, d/extrude_depth))
            col = (shade, shade, shade + 4, alpha_layer)
            # need to scale font size via offset? Instead draw with same font but offset position
            # To simulate depth, we also scale slightly smaller for deeper layers
            s_factor = 1 - d*0.008
            # create temp image for scaled text to keep quality
            # Simplify: draw directly with offset, ignore scale diff for performance
            draw_text_centered(ImageDraw.Draw(img), text, font, (center[0]+off_x, center[1]+off_y), fill=col)
        # glow behind
        # create glow layer for this line
        glow = Image.new("RGBA", (W,H), (0,0,0,0))
        gdraw = ImageDraw.Draw(glow)
        draw_text_centered(gdraw, text, font, center, fill=(216,183,130,255))
        glow_blur = glow.filter(ImageFilter.GaussianBlur(24))
        arr = np.array(glow_blur)
        arr[:,:,3] = (arr[:,:,3]*0.28*opacity).astype(np.uint8)
        img.alpha_composite(Image.fromarray(arr))
        # main text: determine color per line for emphasis
        if idx==1: # WEBSITES gold
            col_main = (216,183,130, int(255*opacity))
        elif idx==2 and "INSPIRE" in text:
            # INSPIRE part gold, THAT white: split
            # We'll handle split rendering
            # Draw "THAT " white and "INSPIRE." gold separately
            # Measure
            part1 = "THAT "
            part2 = "INSPIRE."
            w1, _ = text_bbox(font, part1)
            w2, _ = text_bbox(font, part2)
            total_w = w1 + w2
            cx = center[0]
            cy = center[1]
            # create temp for accurate positioning
            # Draw part1 white
            # Estimate x positions
            x1 = cx - total_w/2
            x2 = x1 + w1
            # We need to draw centered correctly: easiest to draw via two draw calls with offset
            # But our draw_text_centered centers each part. So we need custom.
            # We'll create temporary image for combined
            bbox_w, bbox_h = total_w, 110
            tmp = Image.new("RGBA", (bbox_w+80, bbox_h+40), (0,0,0,0))
            tmp_draw = ImageDraw.Draw(tmp)
            tmp_center = (tmp.width//2, tmp.height//2)
            # draw THAT white
            # need offsets to center parts: shift part1 left by w2/2, part2 right by w1/2
            tmp_draw.text((tmp_center[0] - total_w//2 - font.getbbox(part1)[0], tmp_center[1] - 10 - font.getbbox(part1)[1]), part1, font=font, fill=(248,246,241, int(255*opacity)))
            tmp_draw.text((tmp_center[0] - total_w//2 + w1 - font.getbbox(part2)[0], tmp_center[1] - 10 - font.getbbox(part2)[1]), part2, font=font, fill=(216,183,130, int(255*opacity)))
            # composite tmp at center
            x0 = int(cx - tmp.width//2)
            y0 = int(cy - tmp.height//2)
            img.alpha_composite(tmp, dest=(x0, y0))
            # skip default drawing
            # also add extra glow for inspire part already done? we already did glow for full text in gold, but we split. It's okay.
            # continue to next line (without default)
            # But we still need to add reflection later
            # For reflection we need to handle separately
            # We'll do reflection after loop via separate logic
            # So continue
            # still need to handle light sweep for this line
            # light sweep
            sweep_p = clamp((progress - 0.28 - idx*0.05)/0.32,0,1)
            if sweep_p>0 and sweep_p<1 and opacity>0.5:
                sweep_e = ease_in_out_cubic(sweep_p)
                bbox_w2,_ = text_bbox(font, text)
                sweep_x = lerp(center[0]-bbox_w2*0.6, center[0]+bbox_w2*0.6, sweep_e)
                sweep_w = bbox_w2*0.32
                sweep_layer = Image.new("RGBA", (W,H), (0,0,0,0))
                sdraw = ImageDraw.Draw(sweep_layer)
                for o in range(int(sweep_w)):
                    alpha_s = int(90 * (1 - abs(o - sweep_w/2)/(sweep_w/2)) * (1 - sweep_p*0.6))
                    x = int(sweep_x - sweep_w/2 + o)
                    sdraw.line([(x, center[1]-70),(x-28, center[1]+70)], fill=(255,255,255, alpha_s), width=1)
                # mask with text
                mask = Image.new("L", (W,H), 0)
                mdraw = ImageDraw.Draw(mask)
                draw_text_centered(mdraw, text, font, center, fill=(255,))
                sweep_arr = np.array(sweep_layer)
                mask_arr = np.array(mask)
                sweep_arr[:,:,3] = (sweep_arr[:,:,3].astype(float) * (mask_arr/255) * 0.85).astype(np.uint8)
                img.alpha_composite(Image.fromarray(sweep_arr))
            continue
        else:
            col_main = (248,246,241, int(255*opacity))
        draw_text_centered(ImageDraw.Draw(img), text, font, center, fill=col_main)
        # light sweep across text
        sweep_p = clamp((progress - 0.28 - idx*0.05)/0.32,0,1)
        if sweep_p>0 and sweep_p<1 and opacity>0.5:
            sweep_e = ease_in_out_cubic(sweep_p)
            bbox_w,_ = text_bbox(font, text)
            sweep_x = lerp(center[0]-bbox_w*0.6, center[0]+bbox_w*0.6, sweep_e)
            sweep_w = bbox_w*0.32
            sweep_layer = Image.new("RGBA", (W,H), (0,0,0,0))
            sdraw = ImageDraw.Draw(sweep_layer)
            for o in range(int(sweep_w)):
                alpha_s = int(90 * (1 - abs(o - sweep_w/2)/(sweep_w/2)) * (1 - sweep_p*0.6))
                x = int(sweep_x - sweep_w/2 + o)
                sdraw.line([(x, center[1]-70),(x-28, center[1]+70)], fill=(255,255,255, alpha_s), width=1)
            mask = Image.new("L", (W,H), 0)
            mdraw = ImageDraw.Draw(mask)
            draw_text_centered(mdraw, text, font, center, fill=(255,))
            sweep_arr = np.array(sweep_layer)
            mask_arr = np.array(mask)
            sweep_arr[:,:,3] = (sweep_arr[:,:,3].astype(float) * (mask_arr/255) * 0.85).astype(np.uint8)
            img.alpha_composite(Image.fromarray(sweep_arr))

    # reflection under text group (simple fade-down mirror, drawn below)
    if progress >0.32 and progress<0.88:
        refl_p = clamp((progress-0.32)/0.18,0,1) * (1-clamp((progress-0.78)/0.10,0,1))
        refl_a = int(26 * refl_p)
        if refl_a>0:
            refl_layer = Image.new("RGBA", (W,H), (0,0,0,0))
            rdraw = ImageDraw.Draw(refl_layer)
            for idx, (text, font, y_off_base) in enumerate(lines):
                p_in = clamp((progress - idx*0.07)/0.24,0,1)
                if p_in<=0: continue
                # stacked fake-mirror block below the main type
                center_refl = (W//2, 880 + idx*74)
                draw_text_centered(rdraw, text, font, center_refl, fill=(216,183,130, refl_a))
            # apply vertical gradient mask (alpha fades with depth)
            grad_mask = Image.new("L", (W,H), 0)
            gmdraw = ImageDraw.Draw(grad_mask)
            top_y = H//2 + 280
            bot_y = H//2 + 540
            for y in range(top_y, bot_y):
                alpha_g = int(255 * (1 - (y - top_y)/(bot_y - top_y)) * refl_p)
                gmdraw.line([(0,y),(W,y)], fill=alpha_g)
            arr = np.array(refl_layer)
            mask_arr = np.array(grad_mask)
            arr[:,:,3] = (arr[:,:,3].astype(float) * (mask_arr/255)).astype(np.uint8)
            img.alpha_composite(Image.fromarray(arr).filter(ImageFilter.GaussianBlur(2)))

    # subtle particles floating
    p_layer = Image.new("RGBA", (W,H), (0,0,0,0))
    pdraw = ImageDraw.Draw(p_layer)
    for i in range(24):
        px = (W*0.5 + math.sin(t_global*0.15 + i*0.9)*W*0.48 + i*40) % W
        py = (H*0.5 + math.cos(t_global*0.12 + i*1.1)*H*0.42 + i*33) % H
        sz = 1 + (i%2)
        # compute reflection progress for particles safely
        refl_p_particles = clamp((progress-0.32)/0.18,0,1) * (1-clamp((progress-0.78)/0.10,0,1)) if progress>0.32 else 0
        alpha_p = int( (28 + 18*math.sin(t_global+i)) * refl_p_particles if progress>0.3 else 22)
        pdraw.ellipse([px-sz, py-sz, px+sz, py+sz], fill=(255,255,255, alpha_p))
    img.alpha_composite(p_layer)

    # bottom info
    small_mono = get_font("mono", 11)
    fa = int(clamp(progress/0.1,0,1)*140 * (1-clamp((progress-0.88)/0.12,0,1)))
    if fa>0:
        draw_text_centered(ImageDraw.Draw(img), "SCENE 04  •  18.5S — 26.0S", small_mono, (W*0.14, H-36), fill=(160,162,170, fa), tracking=1)
        draw_text_centered(ImageDraw.Draw(img), "PHILOSOPHY  •  IMPACT", small_mono, (W*0.86, H-36), fill=(160,162,170, fa), tracking=1)

    return img

def render_scene_05(img, t_local, t_global, progress):
    # final minimal screen 26-32 (6 sec)
    # progress 0-1
    draw = ImageDraw.Draw(img)
    # top label
    mono = get_font("mono", 13)
    label_a = int(clamp(progress/0.18,0,1)*200 * (1 - clamp((progress-0.90)/0.10,0,1)*0.5))
    if label_a>0:
        draw_text_centered(ImageDraw.Draw(img), "05  —  FINAL", mono, (W//2, 78), fill=(200,202,210, label_a), tracking=2)
        draw.line([(W//2-380,98),(W//2+380,98)], fill=(255,255,255, int(label_a*0.28)), width=1)

    # Animated minimal assembly: MARK large centered, lines, sub titles
    # Timeline: 0-0.25 MARK fade in upward, 0.25-0.45 lines draw, 0.45-0.75 subtitles, 0.75-1 cinematic fade out
    syne_mark = get_font("syne", 188)
    space_sub = get_font("space", 16)
    mono_bottom = get_font("mono", 12)
    mono_creative = get_font("mono", 14)

    # MARK
    p_mark = clamp(progress/0.32,0,1)
    e_mark = ease_out_expo(p_mark)
    mark_y = lerp(H//2 - 6 + 34, H//2 - 6, e_mark)
    mark_alpha = int(lerp(0,255, e_mark) * (1 - clamp((progress-0.88)/0.12,0,1)))
    # scale
    mark_scale = lerp(0.92, 1.0, e_mark)
    # draw MARK with subtle gold glow, and slight letter-spacing
    # For final, MARK huge, white, with thin gold underline? Actually keep clean
    center_mark = (W//2, mark_y)
    # glow
    if mark_alpha>10:
        glow = Image.new("RGBA", (W,H), (0,0,0,0))
        gdraw = ImageDraw.Draw(glow)
        draw_text_centered(gdraw, "MARK", syne_mark, center_mark, fill=(216,183,130,255))
        glow_blur = glow.filter(ImageFilter.GaussianBlur(22))
        arr = np.array(glow_blur)
        arr[:,:,3] = (arr[:,:,3]*0.20*e_mark*(mark_alpha/255)).astype(np.uint8)
        img.alpha_composite(Image.fromarray(arr))
        draw_text_centered(ImageDraw.Draw(img), "MARK", syne_mark, center_mark, fill=(248,246,241, mark_alpha))

    # lines above and below MARK: thin horizontal lines that expand from center
    line_y_top = mark_y - 96
    line_y_bot = mark_y + 96
    p_line = clamp((progress-0.20)/0.30,0,1)
    e_line = ease_out_expo(p_line)
    line_alpha = int(110 * e_line * (1 - clamp((progress-0.92)/0.08,0,1)))
    if line_alpha>0:
        line_w_top = lerp(0, 620, e_line)
        line_w_bot = lerp(0, 420, e_line)
        # top line longer, bottom shorter? Make both 560 for symmetry
        line_w_top = lerp(0, 560, e_line)
        line_w_bot = lerp(0, 560, e_line)
        draw.line([(W//2 - line_w_top//2, line_y_top),(W//2 + line_w_top//2, line_y_top)], fill=(216,183,130, line_alpha), width=1)
        draw.line([(W//2 - line_w_bot//2, line_y_bot),(W//2 + line_w_bot//2, line_y_bot)], fill=(255,255,255, line_alpha//2), width=1)
        # small diamonds at ends
        if p_line>0.6:
            diamond_a = int(line_alpha*0.9)
            for x in [W//2 - line_w_top//2, W//2 + line_w_top//2]:
                draw.polygon([(x, line_y_top),(x-4, line_y_top-4),(x, line_y_top-8),(x+4, line_y_top-4)], fill=(216,183,130, diamond_a))
            # bottom line ends subtle
            draw.ellipse([W//2 - line_w_bot//2 -2, line_y_bot-2, W//2 - line_w_bot//2 +2, line_y_bot+2], fill=(255,255,255, line_alpha//2))
            draw.ellipse([W//2 + line_w_bot//2 -2, line_y_bot-2, W//2 + line_w_bot//2 +2, line_y_bot+2], fill=(255,255,255, line_alpha//2))

    # subtitle: CREATIVE WEB DESIGNER
    p_sub = clamp((progress-0.36)/0.28,0,1)
    e_sub = ease_out_cubic(p_sub)
    sub_alpha = int(255 * e_sub * (1 - clamp((progress-0.92)/0.08,0,1)))
    sub_y = lerp(line_y_bot + 28, line_y_bot + 18, e_sub)
    if sub_alpha>5:
        # gold, tracking spaced
        draw_text_centered(ImageDraw.Draw(img), "CREATIVE  WEB  DESIGNER", space_sub, (W//2, sub_y), fill=(216,183,130, sub_alpha), tracking=3)
        # small line under? Not needed

    # bottom tagline: DIGITAL EXPERIENCES THAT INSPIRE.
    p_tag = clamp((progress-0.48)/0.28,0,1)
    e_tag = ease_out_cubic(p_tag)
    tag_alpha = int(210 * e_tag * (1 - clamp((progress-0.95)/0.05,0,1)))
    tag_y = lerp(H//2 + 148, H//2 + 138, e_tag)
    if tag_alpha>5:
        draw_text_centered(ImageDraw.Draw(img), "DIGITAL  EXPERIENCES  THAT  INSPIRE.", mono_bottom, (W//2, tag_y), fill=(180,182,190, tag_alpha), tracking=2)
        # thin line above tag? subtle
        tag_line_w = lerp(0, 260, e_tag)
        draw.line([(W//2 - tag_line_w//2, tag_y - 18),(W//2 + tag_line_w//2, tag_y - 18)], fill=(255,255,255, int(tag_alpha*0.25)), width=1)

    # corner details: minimal frame corners
    p_corners = clamp((progress-0.55)/0.30,0,1)
    e_corners = ease_out_expo(p_corners)
    corner_alpha = int(50 * e_corners * (1 - clamp((progress-0.92)/0.08,0,1)))
    if corner_alpha>2:
        # four corners brackets 40px
        size=22
        thickness=1
        # top-left
        x0, y0 = 52, 52
        draw.line([(x0, y0),(x0+size, y0)], fill=(255,255,255, corner_alpha), width=thickness)
        draw.line([(x0, y0),(x0, y0+size)], fill=(255,255,255, corner_alpha), width=thickness)
        # top-right
        x0, y0 = W-52, 52
        draw.line([(x0, y0),(x0-size, y0)], fill=(255,255,255, corner_alpha), width=thickness)
        draw.line([(x0, y0),(x0, y0+size)], fill=(255,255,255, corner_alpha), width=thickness)
        # bottom-left
        x0, y0 = 52, H-52
        draw.line([(x0, y0),(x0+size, y0)], fill=(255,255,255, corner_alpha), width=thickness)
        draw.line([(x0, y0),(x0, y0-size)], fill=(255,255,255, corner_alpha), width=thickness)
        # bottom-right
        x0, y0 = W-52, H-52
        draw.line([(x0, y0),(x0-size, y0)], fill=(255,255,255, corner_alpha), width=thickness)
        draw.line([(x0, y0),(x0, y0-size)], fill=(255,255,255, corner_alpha), width=thickness)

    # subtle grain already, but add final vignette stronger at end
    # final fade to black in last 0.5 sec
    if progress >0.85:
        fade_p = clamp((progress-0.85)/0.15,0,1)
        fade_a = int(ease_in_out_cubic(fade_p)*255)
        fade_overlay = Image.new("RGBA", (W,H), (0,0,0, fade_a))
        img.alpha_composite(fade_overlay)

    # bottom small copyright
    cp_a = int(90 * clamp((progress-0.65)/0.20,0,1) * (1-clamp((progress-0.90)/0.10,0,1)))
    if cp_a>0:
        small = get_font("mono", 10)
        draw_text_centered(ImageDraw.Draw(img), "©  2025  MARK  •  CRAFTED WITH PASSION  •  EST. 2025", small, (W//2, H-32), fill=(120,122,130, cp_a), tracking=1)

    return img

# Transition helper: cross dissolve with light leak
def apply_transition(img_prev, img_next, t): # t 0-1 transition
    # light leak: add warm wash
    # simple alpha blend plus light streak
    alpha = ease_in_out_cubic(t)
    blended = Image.blend(img_prev, img_next, alpha)
    # add light streak at midpoint
    if 0.15 < t < 0.85:
        leak_strength = math.sin((t-0.15)/0.70 * math.pi)  # 0->1->0
        leak = Image.new("RGBA", (W,H), (0,0,0,0))
        ldraw = ImageDraw.Draw(leak)
        # horizontal streak
        y = H//2 + math.sin(t*6)*14
        for dy in range(-70, 71):
            a = int( (1 - abs(dy)/70) * 45 * leak_strength)
            ldraw.line([(0, y+dy),(W, y+dy)], fill=(255,242,200, a))
        # also warm radial
        rad = Image.new("RGBA", (W,H), (0,0,0,0))
        rdraw = ImageDraw.Draw(rad)
        rdraw.ellipse([W//2-900, H//2-500, W//2+900, H//2+500], fill=(216,183,130, int(18*leak_strength)))
        blended.alpha_composite(rad.filter(ImageFilter.GaussianBlur(40)))
        blended.alpha_composite(leak.filter(ImageFilter.GaussianBlur(6)))
        # chromatic slight
        blended = add_scanlines_and_chromatic(blended, amount=leak_strength*0.18)
    return blended

# Main render loop
def get_scene_for_time(t):
    # returns scene index and local time
    # scene definitions with transitions overlapping 0.4 sec
    # Scenes: 0: 0-5, 1:5-10.5, 2:10.5-18.5, 3:18.5-26, 4:26-32
    # We have transitions of 0.35 sec between scenes (cross dissolve)
    # So for simplicity, we define hard cuts with transition blending
    scenes = [
        (0.0, 5.0, 0),
        (5.0, 10.5, 1),
        (10.5, 18.5, 2),
        (18.5, 26.0, 3),
        (26.0, 32.0, 4),
    ]
    TRANS = 0.45
    for start, end, idx in scenes:
        if start <= t < end:
            # check if in transition from previous
            if t < start + TRANS and idx>0:
                # transition period
                prev_start, prev_end, prev_idx = scenes[idx-1]
                # t within [start, start+TRANS)
                trans_t = (t - start) / TRANS
                return ("transition", prev_idx, idx, trans_t, t - start, t)
            else:
                local = t - start
                # adjust progress for scene excluding transition offset?
                # progress should be 0-1 over full scene duration
                progress = (t - start) / (end - start)
                return ("scene", idx, local, progress, t)
    # after end
    return ("scene", 4, t-26.0, 1.0, t)

def render_frame(frame_idx):
    t = frame_idx / FPS
    spec = get_scene_for_time(t)
    # base background
    bg_img = make_background_frame(t)
    # We'll render appropriate scene(s) onto bg_img
    if spec[0] == "scene":
        _, idx, local, progress, t_global = spec
        if idx==0:
            bg_img = render_scene_01(bg_img, local, t_global, progress)
        elif idx==1:
            bg_img = render_scene_02(bg_img, local, t_global, progress)
        elif idx==2:
            bg_img = render_scene_03(bg_img, local, t_global, progress)
        elif idx==3:
            bg_img = render_scene_04(bg_img, local, t_global, progress)
        elif idx==4:
            bg_img = render_scene_05(bg_img, local, t_global, progress)
    elif spec[0]=="transition":
        _, prev_idx, next_idx, trans_t, local_trans, t_global = spec
        # render both scenes at their edge progress and blend
        # For transition, we need to render prev scene at its end progress (approx 0.95) and next at its start (0.05)
        # Compute progress for each
        # prev scene duration
        scene_durs = [5.0, 5.5, 8.0, 7.5, 6.0]
        prev_dur = scene_durs[prev_idx]
        next_dur = scene_durs[next_idx]
        # prev local near end
        prev_local = prev_dur - (0.45 - local_trans)  # local_trans 0-0.45, prev_local from prev_dur-0.45 to prev_dur
        prev_progress = prev_local / prev_dur
        next_local = local_trans
        next_progress = next_local / next_dur
        # render both onto separate bg images then blend
        img_prev = make_background_frame(t_global - trans_t*0.2)
        img_next = make_background_frame(t_global)
        # render scenes
        if prev_idx==0: img_prev = render_scene_01(img_prev, prev_local, t_global, prev_progress)
        elif prev_idx==1: img_prev = render_scene_02(img_prev, prev_local, t_global, prev_progress)
        elif prev_idx==2: img_prev = render_scene_03(img_prev, prev_local, t_global, prev_progress)
        elif prev_idx==3: img_prev = render_scene_04(img_prev, prev_local, t_global, prev_progress)
        elif prev_idx==4: img_prev = render_scene_05(img_prev, prev_local, t_global, prev_progress)

        if next_idx==0: img_next = render_scene_01(img_next, next_local, t_global, next_progress)
        elif next_idx==1: img_next = render_scene_02(img_next, next_local, t_global, next_progress)
        elif next_idx==2: img_next = render_scene_03(img_next, next_local, t_global, next_progress)
        elif next_idx==3: img_next = render_scene_04(img_next, next_local, t_global, next_progress)
        elif next_idx==4: img_next = render_scene_05(img_next, next_local, t_global, next_progress)

        bg_img = apply_transition(img_prev, img_next, trans_t)
    else:
        pass

    # Post-processing per frame: vignette, grain, slight chromatic on transitions
    # vignette
    # apply vignette with alpha composite via multiply
    # Use apply_vignette helper
    bg_img = apply_vignette(bg_img)
    # subtle letterbox? add black bars 6px top/bottom for cinema?
    # Add 14px letterbox bars for premium feel
    # We'll add bars that are always there
    # Create letterbox overlay
    # Bars height 48px each (2.5%)
    # For now, keep full without bars to ensure text not cut per requirement, but we can add thin bars
    # We'll add 18px bars
    bar_h = 18
    draw = ImageDraw.Draw(bg_img)
    draw.rectangle([0,0,W,bar_h], fill=(0,0,0,255))
    draw.rectangle([0,H-bar_h,W,H], fill=(0,0,0,255))
    # add timecode small top right for studio feel? optional
    # We'll add subtle top-right timecode for first 2 sec only? skip
    # Grain
    bg_img = add_grain(bg_img, frame_idx, strength=0.045)
    # Convert to RGB (remove alpha) for video encoding - blend with black
    # Composite onto black background
    final = Image.new("RGB", (W,H), BG)
    final.paste(bg_img, mask=bg_img.split()[3])
    return final

# Audio generation
def generate_audio():
    sr = 48000
    duration = DURATION
    n_samples = int(sr*duration)
    t = np.linspace(0, duration, n_samples, endpoint=False)
    audio = np.zeros(n_samples, dtype=np.float32)

    # Pad drone: low frequency 55Hz (A1) with slow swell
    # Use two detuned sines for richness
    pad = 0.18 * np.sin(2*np.pi*55*t) * (0.5 + 0.5*np.sin(2*np.pi*0.07*t))
    pad += 0.12 * np.sin(2*np.pi*110*t + 0.3*np.sin(2*np.pi*0.05*t))
    # low-pass: already low, add envelope swell
    swell = 0.6 + 0.4 * np.sin(2*np.pi*0.04*t + 1.2)
    pad *= swell
    audio += pad * 0.55

    # Pads harmonic layer: 220Hz subtle
    audio += 0.07 * np.sin(2*np.pi*220*t) * (0.7 + 0.3*np.sin(2*np.pi*0.03*t))

    # Risers at transitions: 5.0,10.5,18.5,26.0
    trans_times = [5.0, 10.5, 18.5, 26.0]
    for tr in trans_times:
        # white noise riser 0.8 sec before transition
        start = tr - 0.8
        end = tr + 0.15
        idx0 = int(max(0, start*sr))
        idx1 = int(min(n_samples, end*sr))
        if idx1 <= idx0: continue
        length = idx1 - idx0
        # noise with bandpass sweep: increasing frequency
        # generate noise envelope
        envelope = np.linspace(0, 1, length)**1.5
        # for second half after hit, decay
        hit_point = int(0.8/(0.95) * length)
        # Actually envelope: rise then fall
        # Use exponential
        noise = np.random.randn(length).astype(np.float32) * 0.05
        # filter via simple moving average for sweep? just add sweep tone
        sweep_freq = np.linspace(180, 1400, length)
        phase = np.cumsum(2*np.pi*sweep_freq / sr)
        tone = 0.18 * np.sin(phase) * envelope * (1 - np.linspace(0,1,length)*0.3)
        audio[idx0:idx1] += (noise*envelope*0.5 + tone) * 1.0

    # Impacts at transitions: sub bass hit + click
    for tr in trans_times:
        idx = int(tr*sr)
        # sub hit 80Hz decaying
        hit_len = int(0.45*sr)
        hit_t = np.arange(hit_len)/sr
        hit_env = np.exp(-hit_t*12)
        hit = 0.9 * np.sin(2*np.pi*48*hit_t) * hit_env
        # add high click
        click_len = int(0.02*sr)
        click = 0.5 * np.random.randn(click_len) * np.exp(-np.arange(click_len)/ (0.004*sr))
        # place
        if idx+hit_len < n_samples:
            audio[idx:idx+hit_len] += hit * 0.85
            audio[idx:idx+click_len] += click*0.6

    # Pulse rhythm: 100 BPM = 0.6 sec per beat, 4/4, subtle sidechain
    bpm = 96
    beat_len = 60/bpm
    # Kick on every beat with low volume except transitions
    for i in range(int(duration/beat_len)+2):
        beat_t = i*beat_len
        idx = int(beat_t*sr)
        if idx >= n_samples: break
        # skip if too close to transition impacts (within 0.25s)
        if any(abs(beat_t - tr) <0.25 for tr in trans_times):
            continue
        # soft kick: 60Hz
        k_len = int(0.12*sr)
        k_t = np.arange(k_len)/sr
        k_env = np.exp(-k_t*28)
        kick = 0.35 * np.sin(2*np.pi*56*k_t) * k_env
        if idx+k_len < n_samples:
            audio[idx:idx+k_len] += kick * (0.45 + 0.15* (i%4==0))

    # Hi-hat ticks on off-beats for energy in middle section (10.5-26)
    for i in range(int(duration/beat_len*2)+2):
        tick_t = i*beat_len/2
        if not (10.5 <= tick_t <= 26.5): continue
        idx = int(tick_t*sr)
        hat_len = int(0.028*sr)
        if idx+hat_len>=n_samples: continue
        hat = 0.09 * np.random.randn(hat_len) * np.exp(-np.arange(hat_len)/(0.006*sr))
        # high-pass via simple
        audio[idx:idx+hat_len] += hat * 0.6

    # Master: soft clip and normalize
    # Apply gentle sidechain ducking around kicks? Simplified: compress peaks
    # Normalize to 0.88 peak
    peak = np.max(np.abs(audio))
    if peak>0:
        audio = audio / peak * 0.88
    # Add subtle tape saturation: tanh
    audio = np.tanh(audio*1.05) * 0.92
    # Convert to stereo
    stereo = np.stack([audio, audio], axis=1)
    # Slight stereo width: add tiny delay to right channel for space (10 samples = 0.2ms)
    stereo[10:,1] = stereo[:-10,1]*0.98 + stereo[10:,1]*0.02 # not needed
    return stereo, sr

def main():
    os.makedirs("output", exist_ok=True)
    os.makedirs("assets", exist_ok=True)
    print(f"Rendering {TOTAL_FRAMES} frames at {W}x{H} {FPS}fps")
    # Prepare audio
    print("Generating audio...")
    stereo, sr = generate_audio()
    # Save temp wav
    import wave, struct
    wav_path = "/tmp/mark_audio.wav"
    with wave.open(wav_path, "w") as wf:
        wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(sr)
        # convert float32 to int16
        ints = (stereo * 32767).astype(np.int16)
        wf.writeframes(ints.tobytes())
    # Prepare video writer via ffmpeg directly
    # Use imageio_ffmpeg subprocess
    # We'll write frames to pipe
    fps = FPS
    out_mp4 = OUT_MP4
    out_mov = OUT_MOV
    # Build ffmpeg command for mp4
    # Use pipe for video frames as rawvideo
    ffmpeg_exe = FFMPEG
    print(f"Using ffmpeg: {ffmpeg_exe}")
    # Command: ffmpeg -y -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 60 -i - -i audio.wav -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest out.mp4
    # We need to ensure audio sync: video duration 32s, audio 32s
    cmd_mp4 = [
        ffmpeg_exe, "-y",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-video_size", f"{W}x{H}", "-r", str(fps), "-i", "-",
        "-i", wav_path,
        "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k",
        "-shortest", "-movflags", "+faststart",
        out_mp4
    ]
    import subprocess, threading
    # Drain stderr to avoid deadlock, log to file
    proc = subprocess.Popen(cmd_mp4, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, bufsize=10**8)

    # stderr reader thread
    stderr_log = []
    def _reader():
        try:
            for line in iter(proc.stderr.readline, b''):
                stderr_log.append(line.decode(errors='ignore'))
                # optionally print
                # print(line.decode(errors='ignore').strip())
        except:
            pass
    t_reader = threading.Thread(target=_reader, daemon=True)
    t_reader.start()

    # Render frames loop
    try:
        for idx in range(TOTAL_FRAMES):
            if idx % 60 == 0:
                print(f"Frame {idx}/{TOTAL_FRAMES} ({idx/fps:.1f}s)", flush=True)
            img = render_frame(idx)
            # convert to rgb24 bytes
            arr = np.array(img, dtype=np.uint8)  # (H,W,3)
            try:
                proc.stdin.write(arr.tobytes())
            except BrokenPipeError:
                print("ffmpeg pipe broken at", idx)
                # print stderr logs
                print(''.join(stderr_log[-20:]))
                break
            # optional preview save at key moments
            if idx in [0, 150, 300, 630, 1110, 1560, 1800]:
                img.save(f"output/preview_{idx:04d}.jpg", quality=92)
        proc.stdin.close()
        proc.wait(timeout=120)
        t_reader.join(timeout=2)
        print("ffmpeg mp4 done returncode", proc.returncode)
        if proc.returncode !=0:
            print("ffmpeg error tail:", ''.join(stderr_log[-40:])[:4000])
        else:
            print(''.join(stderr_log[-20:])[-4000:])
    except Exception as e:
        print("Render error", e)
        proc.terminate()
        raise

    # Export MOV version (ProRes-like but use qtrle or prores if available? Use libx264 mov)
    # Simple copy mp4 to mov with different container: same encoding
    cmd_mov = [
        ffmpeg_exe, "-y", "-i", out_mp4,
        "-c", "copy",
        out_mov
    ]
    print("Creating MOV...")
    subprocess.run(cmd_mov, check=True)
    print("MOV done")

    # Verify outputs
    for p in [out_mp4, out_mov]:
        if os.path.exists(p):
            print(f"{p} size {os.path.getsize(p)/1024/1024:.2f} MB")
        else:
            print(f"MISSING {p}")

    print("Done")

if __name__=="__main__":
    main()

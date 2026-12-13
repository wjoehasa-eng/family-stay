from PIL import Image, ImageDraw

S = 2048
EMERALD = (14, 159, 110, 255)   # #0E9F6E
WHITE = (255, 255, 255, 255)
CORAL = (255, 107, 74, 255)     # #FF6B4A


def build(scale=1.0):
    """scale shrinks the symbol for maskable safe area."""
    img = Image.new("RGBA", (S, S), EMERALD)
    d = ImageDraw.Draw(img)

    def P(x, y):
        cx, cy = S / 2, S / 2
        return (cx + (x - cx) * scale, cy + (y - cy) * scale)

    # location pin: circle + taper
    circle = [P(504, 320), P(1544, 1360)]
    d.ellipse(circle, fill=WHITE)
    d.polygon([P(640, 1140), P(1408, 1140), P(1024, 1800)], fill=WHITE)

    # tent inside the pin (coral)
    d.polygon([P(1024, 620), P(690, 1190), P(1358, 1190)], fill=CORAL)
    # door opening (white)
    d.polygon([P(1024, 880), P(934, 1190), P(1114, 1190)], fill=WHITE)
    # ridge highlight: thin emerald line from apex down? keep flat, no outlines.
    return img


def save(img, size, name):
    img.convert("RGB").resize((size, size), Image.LANCZOS).save("work/family-stay/" + name)
    print("wrote", name, size)


main = build(1.0)
save(main, 1024, "icon-1024-src.png")
save(main, 512, "icon-512.png")
save(main, 192, "icon-192.png")
save(main, 180, "apple-touch-icon.png")
save(build(0.78), 512, "icon-maskable-512.png")

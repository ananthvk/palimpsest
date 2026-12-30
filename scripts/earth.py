"""Packs the real Earth into src/sim/earth-data.ts. Run it only to change the source or the resolution.

Usage: python3 scripts/earth.py <folder of tiles> <folder of Natural Earth files>
  tiles: 3-<x>-<y>.png from https://elevation-tiles-prod.s3.amazonaws.com/terrarium/3/<x>/<y>.png
  files: ne_50m_land.json, ne_50m_lakes.json, ne_50m_rivers_lake_centerlines.json
         from https://github.com/nvkelso/natural-earth-vector (public domain)

The map uses the Gall stereographic projection, cut at 75 north and 56 south, which makes it twice as wide as it is high.
Each sample becomes one small number: 0 to 3 is sea from deep to shore, 4 and up is land from low to high. The numbers are
predicted from their neighbours and the surprises are packed with an adaptive range coder. earth.ts unpacks them.
"""
import base64, json, math, sys
import numpy as np
from PIL import Image, ImageDraw

W, H = 1000, 500
NORTH, SOUTH, WEST = 75.0, -56.0, -169.3
LAKES = {"Lake Superior", "Lake Michigan", "Lake Huron", "Lake Erie", "Lake Ontario", "Lake Victoria", "Lake Baikal",
         "Lake Tanganyika", "Great Bear Lake", "Great Slave Lake", "Lake Winnipeg", "Lake Ladoga", "Aral Sea", "North Aral Sea", "South Aral Sea",
         "Lake Malawi", "Lake Nyasa", "Caspian Sea", "Lago Titicaca", "Lake Onega"}
RIVERS = ["Nile", "Rosetta Branch", "Victoria Nile", "Albert Nile", "Bahr el Jebel", "El Bahr el Abyad", "El Bahr el Azraq",
          "Abay", "Amazonas", "Braco Menor", "Ucayali", "Negro", "Madeira", "Tocantins", "Mississippi", "Missouri", "Ohio",
          "Chang Jiang", "Yangtze", "Jinsha", "Huang", "Indus", "Ganges", "Brahmaputra", "Dihang", "Yarlung", "Mekong",
          "Lancang", "Salween", "Nu", "Ayeyarwady", "Irrawaddy Delta", "Danube", "Donau", "Borcea", "Bratul Chillia", "Volga",
          "Rhine", "Rhein", "Rhin", "Waal", "Elbe", "Congo", "Lualaba", "Ubangi", "Niger", "Benue", "Zambezi", "Orange",
          "Orinoco", "Magdalena", "Paraná", "São  Francisco", "Murray", "Darling", "Tigris", "Dicle", "Euphrates", "Firat",
          "Al Furat", "Shatt al Arab", "Ob", "Irtysh", "Ertis", "Yenisey", "Verkhniy Yenisey", "Angara", "Lena",
          "Bykovskaya Protoka", "Amur", "Heilong Jiang", "Mackenzie", "Slave", "Yukon", "St. Lawrence", "Colorado", "Rio Grande",
          "Dnipro", "Dnepre", "Don", "Columbia", "Sénégal", "Xi", "Ural", "Rhône", "Po", "Tejo"]

gall = lambda lat: math.tan(math.radians(lat) / 2)
TOP, BOTTOM = gall(NORTH), gall(SOUTH)
px = lambda lon: ((lon - WEST) % 360) / 360
py = lambda lat: (TOP - gall(max(-89, min(89, lat)))) / (TOP - BOTTOM)


def heights(folder):
    """Metres at every sample, averaged from the Mercator tiles."""
    big = np.zeros((2048, 2048), np.float32)
    for x in range(8):
        for y in range(8):
            a = np.asarray(Image.open(f"{folder}/3-{x}-{y}.png").convert("RGB")).astype(np.float32)
            big[y * 256:y * 256 + 256, x * 256:x * 256 + 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    out = np.zeros((H, W), np.float32)
    N = 3
    for b in range(N):
        t = TOP - (np.arange(H) + (b + 0.5) / N) / H * (TOP - BOTTOM)
        lat = 2 * np.arctan(t)
        my = (1 - np.log(np.tan(lat) + 1 / np.cos(lat)) / math.pi) / 2 * 2048
        for a in range(N):
            mx = ((np.arange(W) + (a + 0.5) / N) / W * 360 + WEST + 180) % 360 / 360 * 2048
            out += big[np.clip(my.astype(int), 0, 2047)[:, None], np.clip(mx.astype(int), 0, 2047)[None, :]]
    return out / N / N


def fill(path, keep):
    """Share of each sample covered by the polygons that `keep` accepts."""
    K = 4
    im = Image.new("L", (W * K, H * K), 0)
    d = ImageDraw.Draw(im)
    for f in json.load(open(path))["features"]:
        if not keep(f["properties"]):
            continue
        g = f["geometry"]
        for poly in g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]:
            for n, ring in enumerate(poly):
                # The cut runs through the Bering Strait, so rings that cross it are drawn once on each side.
                xs, last = [], None
                for lon, _ in ring:
                    x = px(lon)
                    if last is not None:
                        x += round(last - x)
                    xs.append(x)
                    last = x
                for shift in (-1, 0, 1):
                    pts = [((x + shift) * W * K, py(lat) * H * K) for x, (_, lat) in zip(xs, ring)]
                    d.polygon(pts, fill=0 if n else 255)
    return np.asarray(im).reshape(H, K, W, K).mean((1, 3)) / 255


class Coder:
    """Binary range coder with adaptive chances, as in LZMA."""

    def __init__(self):
        self.low, self.range, self.cache, self.size, self.out, self.p = 0, 0xFFFFFFFF, 0, 1, bytearray(), {}

    def shift(self):
        if self.low < 0xFF000000 or self.low >= 1 << 32:
            c = self.low >> 32
            t = self.cache
            while self.size:
                self.out.append((t + c) & 255)
                t = 255
                self.size -= 1
            self.cache = (self.low >> 24) & 255
        self.size += 1
        self.low = (self.low << 8) & 0xFFFFFFFF

    def bit(self, ctx, b):
        p = self.p.get(ctx, 2048)
        bound = (self.range >> 12) * p
        if b:
            self.low += bound
            self.range -= bound
            self.p[ctx] = p - (p >> 5)
        else:
            self.range = bound
            self.p[ctx] = p + ((4096 - p) >> 5)
        while self.range < 1 << 24:
            self.range = (self.range << 8) & 0xFFFFFFFF
            self.shift()

    def end(self):
        for _ in range(5):
            self.shift()
        return bytes(self.out)


def pack(q):
    c = Coder()
    for y in range(H):
        for x in range(W):
            l = int(q[y, x - 1]) if x else 0
            u = int(q[y - 1, x]) if y else 0
            k = int(q[y - 1, x - 1]) if x and y else 0
            r = int(q[y - 1, x + 1]) if y and x < W - 1 else u
            v = int(q[y, x])
            guess = min(l, u) if k >= max(l, u) else max(l, u) if k <= min(l, u) else l + u - k
            busy = min(5, (abs(l - k) + abs(u - k) + abs(r - u) + 1) // 2)
            ctx = busy * 3 + (0 if guess < 4 else 1 if guess < 8 else 2)
            d = v - guess
            c.bit((ctx, 0), d != 0)
            if not d:
                continue
            c.bit((ctx, 1), d < 0)
            for n in range(1, 40):
                c.bit((ctx, 1 + min(n, 9)), abs(d) > n)
                if abs(d) == n:
                    break
    return c.end()


def simplify(p, e):
    if len(p) < 3:
        return p
    (x0, y0), (x1, y1) = p[0], p[-1]
    dx, dy = x1 - x0, y1 - y0
    n = math.hypot(dx, dy) or 1e-9
    ds = [abs((x - x0) * dy - (y - y0) * dx) / n if n > 1e-6 else math.hypot(x - x0, y - y0) for x, y in p]
    k = max(range(len(p)), key=lambda i: ds[i])
    return [p[0], p[-1]] if ds[k] < e else simplify(p[:k + 1], e)[:-1] + simplify(p[k:], e)


def join(lines, level):
    """Closes the gaps where the source breaks a river at a lake or stops short of the sea."""
    links = []
    for n, l in enumerate(lines):
        for x, y in (l[0], l[-1]):
            near = min(((math.hypot((a - x) * math.cos(math.radians(y)), b - y), a, b)
                        for k, o in enumerate(lines) if k != n for a, b in o), default=(9, 0, 0))
            if near[0] < 0.05:
                continue
            high = metres[min(H - 1, max(0, int(py(y) * H))), int(px(x) * W) % W] > 700  # sources, which must stay apart
            if near[0] < 1.3 and not high and not (-70 < x < -60 and 0 < y < 5):  # the Orinoco and the Negro do nearly meet
                links.append([(x, y), near[1:]])
                continue
            cx, cy = int(px(x) * W), int(py(y) * H)
            if not (0 <= cy < H) or metres[cy, cx] > 90:
                continue
            best = None
            for dy in range(-9, 10):
                for dx in range(-9, 10):
                    yy, xx = cy + dy, (cx + dx) % W
                    if 0 <= yy < H and level[yy, xx] < 4 and (best is None or dx * dx + dy * dy < best[0]):
                        best = (dx * dx + dy * dy, xx, yy)
            if best:
                lon = (best[1] + 0.5) / W * 360 + WEST
                lat = math.degrees(2 * math.atan(TOP - (best[2] + 0.5) / H * (TOP - BOTTOM)))
                links.append([(x, y), (lon - 360 if lon > 180 else lon, lat)])
    return links


def rivers(path, level):
    out, seen = [], set()
    for f in json.load(open(path))["features"]:
        a = f["properties"]
        names = {a.get("name"), a.get("name_en")}
        lake = a.get("featurecla") == "Lake Centerline" and a.get("scalerank", 9) < 4
        if not (names & set(RIVERS) or lake) or not f["geometry"]:
            continue
        g = f["geometry"]
        for l in g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]:
            mid = l[len(l) // 2]
            under = level[min(H - 1, max(0, int(py(mid[1]) * H))), int(px(mid[0]) * W) % W] < 4
            if len(l) > 1 and -56 < l[0][1] < 75 and not (lake and under):
                seen |= names
                out.append(simplify([(x, y) for x, y in l], 0.4))
    print("no such river:", [r for r in RIVERS if r not in seen])
    joined = join(out, level)
    # The Amazon spreads over its delta, so its last stretch is given here.
    joined.append([(-52.1, -1.5), (-51.0, -0.5), (-50.0, 0.3), (-49.0, 0.8)])
    print("gaps closed", len(joined))
    return [",".join(f"{round(x * 10)},{round(y * 10)}" for x, y in l) for l in out + joined]


tiles, ne = sys.argv[1:3]
metres = heights(tiles)
land = fill(f"{ne}/ne_50m_land.json", lambda a: True) - fill(f"{ne}/ne_50m_lakes.json", lambda a: a.get("name") in LAKES)
dry = land > 0.5
q = np.where(dry, 4 + np.clip(np.sqrt(np.clip(metres, 0, 5800) / 5800) * 27, 0, 27).round(),
             np.select([metres < -3000, metres < -900, metres < -140], [0, 1, 2], 3)).astype(int)
data = pack(q)
text = base64.b64encode(data).decode()
lines = rivers(f"{ne}/ne_50m_rivers_lake_centerlines.json", q)
with open("src/sim/earth-data.ts", "w") as f:
    f.write("// Made by scripts/earth.py from Natural Earth and the open Terrain Tiles. Do not edit by hand.\n")
    f.write(f"export const EARTH_W = {W};\nexport const EARTH_H = {H};\n")
    f.write("/** Courses of the great rivers: longitude and latitude in tenths of a degree. */\nexport const RIVERS =\n  '")
    f.write(";".join(lines) + "';\n/** Land and sea, packed. See earth.ts. */\nexport const GROUND =\n  '" + text + "';\n")
print("packed", len(data), "text", len(text), "rivers", len(lines), sum(map(len, lines)), "land", dry.mean())

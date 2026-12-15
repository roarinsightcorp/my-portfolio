from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "images"
OUT.mkdir(exist_ok=True)
LOGO = Path(__file__).resolve().parents[1] / "roarinsight-frontend" / "public" / "images" / "logo.png"

BG = "#F4F4EC"
INK = "#103C32"
TEAL = "#19B8C7"
GOLD = "#F4B632"
WHITE = "#FFFFFF"
MUTED = "#50645D"


def font(size, bold=False):
    options = [
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
    ]
    for path in options:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            pass
    return ImageFont.load_default()


def rr(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def base(title, eyebrow, subtitle, filename, draw_art):
    im = Image.new("RGB", (1200, 900), BG)
    d = ImageDraw.Draw(im)
    # Header with supplied company mark.
    rr(d, (55, 48, 151, 144), 22, INK)
    logo = Image.open(LOGO).convert("RGB")
    logo.thumbnail((82, 82), Image.Resampling.LANCZOS)
    im.paste(logo, (62 + (82-logo.width)//2, 55 + (82-logo.height)//2))
    d.text((176, 64), "RoarInsightCorp", font=font(31, True), fill=INK)
    d.text((176, 107), "TECHNOLOGY FOR BETTER OPERATIONS", font=font(14, True), fill=MUTED)
    rr(d, (55, 190, 1145, 837), 34, WHITE)
    d.text((95, 239), eyebrow.upper(), font=font(19, True), fill="#167C73")
    d.multiline_text((95, 287), title, font=font(48, True), fill=INK, spacing=5)
    d.multiline_text((95, 418), subtitle, font=font(25), fill=MUTED, spacing=7)
    draw_art(d)
    d.line((95, 775, 1105, 775), fill="#DDE5DE", width=2)
    d.text((95, 797), "Lagos, Nigeria  ·  roarinsightcorp.com", font=font(18, True), fill=INK)
    im.save(OUT / filename, "PNG", optimize=True)


def workflow(d):
    # Connected process tiles.
    x0, y0 = 650, 492
    tiles = [(x0, y0, "REQUEST", TEAL), (x0+165, y0-76, "ROUTE", GOLD), (x0+330, y0, "RESULT", TEAL)]
    for x, y, label, color in tiles:
        rr(d, (x, y, x+145, y+110), 20, INK)
        rr(d, (x+18, y+18, x+50, y+50), 10, color)
        d.text((x+18, y+66), label, font=font(16, True), fill=WHITE)
    d.line((790, 545, 800, 545, 800, 469, 807, 469), fill=TEAL, width=7)
    d.polygon([(807, 459), (825, 469), (807, 479)], fill=TEAL)
    d.line((955, 469, 970, 469, 970, 545, 980, 545), fill=GOLD, width=7)
    d.polygon([(979, 535), (997, 545), (979, 555)], fill=GOLD)
    d.ellipse((760, 665, 790, 695), fill=GOLD)


def software(d):
    # System components linked to a central API hub.
    rr(d, (719, 505, 875, 592), 18, "#E8F5F3", outline="#C7E5DF", width=2)
    rr(d, (972, 505, 1128, 592), 18, "#FFF4D8", outline="#F0DFAE", width=2)
    d.text((749, 534), "BUSINESS", font=font(17, True), fill=INK)
    d.text((1007, 534), "CUSTOM APP", font=font(17, True), fill=INK)
    rr(d, (857, 635, 990, 712), 20, INK)
    d.text((884, 660), "API", font=font(29, True), fill=WHITE)
    d.line((797, 592, 797, 673, 857, 673), fill=TEAL, width=6)
    d.line((1050, 592, 1050, 673, 990, 673), fill=GOLD, width=6)
    d.ellipse((776, 487, 818, 529), fill=TEAL)
    d.ellipse((1030, 487, 1072, 529), fill=GOLD)


def data_ai(d):
    # A data-to-insight graphic built from a pipeline and simple chart.
    labels = [(716, 494, "COLLECT", TEAL), (716, 594, "STRUCTURE", GOLD), (716, 694, "INSIGHT", TEAL)]
    for x, y, label, c in labels:
        rr(d, (x, y, x+178, y+67), 18, INK)
        d.ellipse((x+18, y+17, x+50, y+49), fill=c)
        d.text((x+62, y+21), label, font=font(17, True), fill=WHITE)
    d.line((805, 561, 805, 594), fill=TEAL, width=6)
    d.polygon([(796, 584), (805, 601), (814, 584)], fill=TEAL)
    d.line((805, 661, 805, 694), fill=GOLD, width=6)
    d.polygon([(796, 684), (805, 701), (814, 684)], fill=GOLD)
    rr(d, (933, 507, 1117, 728), 22, "#F3F7F4", outline="#DFE8E0", width=2)
    d.text((964, 526), "DATA VIEW", font=font(16, True), fill=MUTED)
    d.line((963, 682, 1086, 682), fill="#BDCBC2", width=2)
    d.line((963, 682, 963, 579), fill="#BDCBC2", width=2)
    bars = [(980, 642, 997, 680, TEAL), (1012, 612, 1029, 680, GOLD), (1044, 590, 1061, 680, TEAL), (1076, 562, 1093, 680, GOLD)]
    for x1, y1, x2, y2, c in bars:
        rr(d, (x1, y1, x2, y2), 7, c)


base("Automate the\nrepetitive steps", "Workflow automation", "Connect everyday tools and move\ninformation through a clearer process.", "workflow-automation.png", workflow)
base("Software built\naround your work", "Custom software and APIs", "Build or connect systems around\nreal operational requirements.", "custom-software-apis.png", software)
base("Turn data into\nuseful insight", "Data and applied AI", "Structure data workflows for better\nanalysis and practical automation.", "data-ai.png", data_ai)

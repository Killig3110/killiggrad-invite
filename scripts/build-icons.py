"""Builds the site icons from the wax-seal design (style A, Great Vibes).
Usage: python3 scripts/build-icons.py <fonts_dir> <out_dir>
fonts_dir must hold GreatVibes-Regular.ttf and Cinzel[wght].ttf from Google Fonts (OFL):
  https://github.com/google/fonts/tree/main/ofl/greatvibes  and  .../ofl/cinzel
Writes favicon.ico (16/32/48, simplified K), icon.png (512, transparent), apple-icon.png (180, kraft background)."""
import sys, importlib.util, os
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("seal", os.path.join(here, "draw-seal.py")); seal = importlib.util.module_from_spec(spec)
sys.argv = [sys.argv[0], sys.argv[1], sys.argv[2]]; spec.loader.exec_module(seal)
FD, OUT = sys.argv[1], sys.argv[2]
script = f"{FD}/GreatVibes-Regular.ttf"
seal.down(512, script=script).save(f"{OUT}/icon.png")
seal.down(180, script=script, bg=(196,161,114,255)).convert("RGB").save(f"{OUT}/apple-icon.png")
small = [seal.down(s, script=script, small=True) for s in (16, 32, 48)]
small[2].save(f"{OUT}/favicon.ico", sizes=[(16,16),(32,32),(48,48)], append_images=small[:2])

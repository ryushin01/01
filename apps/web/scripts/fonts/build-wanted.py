"""관리(/admin) 한글 글꼴 Wanted Sans(Wanted Lab, SIL OFL 1.1, 눈누 1269) 줄이기.

scripts/fonts/WantedSansVariable.woff2(가변 400–1000)에서 한글 완성형(KS X 1001 2350자) + 소스에 쓰인 비ASCII 글자만 남겨
src/shared/ui/font-files/WantedSans-ko-var.woff2를 만듭니다. 영문·숫자는 Albert Sans가 맡으므로 ASCII는 뺍니다.
OFL 예약 이름 규칙에 따라 이름표는 "Zero One Admin Sans"로 바꿉니다.

    pip install fonttools brotli
    python3 apps/web/scripts/fonts/build-wanted.py        (저장소 루트에서)
"""

import pathlib

from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parents[4]
SRC = ROOT / "apps/web/scripts/fonts/WantedSansVariable.woff2"
OUT = ROOT / "apps/web/src/shared/ui/font-files/WantedSans-ko-var.woff2"
FAMILY = "Zero One Admin Sans"

chars = set()
for hi in range(0xA1, 0xFE):
    for lo in range(0xA1, 0xFF):
        try:
            ch = bytes([hi, lo]).decode("euc_kr")
        except UnicodeDecodeError:
            continue
        if not (0x4E00 <= ord(ch) <= 0x9FFF or 0xF900 <= ord(ch) <= 0xFAFF):  # 한자는 소스에 쓰인 것만
            chars.add(ch)
for root in ("apps/web/src", "packages/catalog/src", "packages/consult/src"):
    for path in (ROOT / root).rglob("*"):
        if path.suffix in {".ts", ".tsx", ".json", ".css"}:
            chars.update(path.read_text(encoding="utf-8").replace("\n", ""))
text = "".join(sorted(c for c in chars if ord(c) > 0x7E))

opts = subset.Options()
opts.flavor = "woff2"
opts.layout_features = ["*"]
opts.notdef_outline = True
font = subset.load_font(str(SRC), opts)
sub = subset.Subsetter(opts)
sub.populate(text=text)
sub.subset(font)
for record in font["name"].names:
    if record.nameID in (1, 4, 16, 21):
        record.string = FAMILY
    elif record.nameID == 6:
        record.string = FAMILY.replace(" ", "") + "-Regular"
    elif record.nameID == 3:
        record.string = FAMILY + " subset"
subset.save_font(font, str(OUT), opts)
print(f"{OUT.relative_to(ROOT)}: {len(text)}자, {OUT.stat().st_size / 1024:.0f}KB")

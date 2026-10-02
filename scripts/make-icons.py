#!/usr/bin/env python3
"""Generate the Freally Teleprompt icon sets from the one source artwork (FT-01).

    python scripts/make-icons.py

Source: ``images/freally-main.png`` (1024x1024 RGBA) — the owner's green icon
(2026-10-01), which bakes the words "FREALLY TELEPROMPT" into the artwork, cut
out of the checkerboard baked into ``images/freally-main.jpg`` by Freally Bugs'
``icons/make_icons.py`` (which also writes the macOS, Android and iOS sets).
``images/`` is gitignored, so a clean clone falls back to the byte-identical
``src-tauri/icons/source.png``. (It used to be ``docs/freally-icon.png``; the
docs site no longer carries it — see Outputs.)

One artwork, every size
-----------------------
Every icon is the **full artwork**, scaled. Earlier versions substituted a
cropped, glyph-only "F" at 48px and below, because the wordmark baked into the
artwork only becomes readable at about 64px and turns to grey mush under it.
That was reverted deliberately (Mike, 2026-07-21): one recognisable mark
everywhere beats a legible-but-different one in the taskbar, and a small icon is
identified by its silhouette and colour, not by reading it.

The tradeoff is real and accepted: at 16-48px the "FREALLY TELEPROMPT" wordmark
is not legible. If that ever needs revisiting, restore the crop by reinstating
``GLYPH_BOX``/``GLYPH_MAX`` and the ``glyph`` argument threaded through
``render``.

Outputs
-------
``src-tauri/icons/``  the Tauri desktop set (PNGs + icon.ico + the Windows
                Store Square*Logo tiles). ``icon.icns`` for macOS is NOT written
                here — run ``npm run tauri icon`` for that.

⚠ The docs site's icons are NOT written here any more. The site carries the
owner's green icon set, derived from the owner's masters in the Freally Bugs
site-kit (``site-kit/icons/teleprompt``) and copied into ``docs/`` as-is, so
this script never touches ``docs/`` — running it can no longer put another
icon on the site.

Re-run this whenever the source artwork changes. It only writes files, never
deletes, and is safe to run repeatedly.
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
# `images/` is gitignored (planning assets), so a clean clone falls back to the
# byte-identical copy kept beside the outputs — the script stays reproducible there.
SOURCES = (ROOT / "images" / "freally-main.png", ROOT / "src-tauri" / "icons" / "source.png")

def source_path() -> Path:
    for path in SOURCES:
        if path.exists():
            return path
    raise SystemExit("missing source artwork: tried " + ", ".join(str(p) for p in SOURCES))


def load(path: Path) -> Image.Image:
    """The source artwork."""
    return Image.open(path).convert("RGBA")


def render(full: Image.Image, size: int) -> Image.Image:
    """The artwork resampled to size x size."""
    return full.resize((size, size), Image.LANCZOS)


def write_png(full: Image.Image, path: Path, size: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    render(full, size).save(path, "PNG")
    print(f"  {path.relative_to(ROOT)}  ({size}px)")


def write_ico(full: Image.Image, path: Path, sizes: list[int]) -> None:
    """A multi-resolution .ico, every layer the same artwork at its own size."""
    path.parent.mkdir(parents=True, exist_ok=True)
    # Pillow drops any requested size LARGER than the image it saves from, so the
    # base must be the biggest layer; `append_images` supplies the rest, each
    # resampled at its own size rather than left to the viewer to scale.
    ordered = sorted(sizes, reverse=True)
    layers = [render(full, s) for s in ordered]
    layers[0].save(path, "ICO", sizes=[(s, s) for s in ordered], append_images=layers[1:])
    print(f"  {path.relative_to(ROOT)}  ({', '.join(f'{s}px' for s in sizes)})")


def main() -> None:
    path = source_path()
    print(f"source: {path.relative_to(ROOT)}")
    full = load(path)

    print("src-tauri/icons/ — desktop app")
    icons = ROOT / "src-tauri" / "icons"
    write_png(full, icons / "32x32.png", 32)
    write_png(full, icons / "64x64.png", 64)
    write_png(full, icons / "128x128.png", 128)
    write_png(full, icons / "128x128@2x.png", 256)
    write_png(full, icons / "icon.png", 512)
    write_ico(full, icons / "icon.ico", [16, 24, 32, 48, 64, 128, 256])
    # Windows Store tiles (the sizes Tauri's bundler expects).
    for name, size in [
        ("Square30x30Logo", 30),
        ("Square44x44Logo", 44),
        ("Square71x71Logo", 71),
        ("Square89x89Logo", 89),
        ("Square107x107Logo", 107),
        ("Square142x142Logo", 142),
        ("Square150x150Logo", 150),
        ("Square284x284Logo", 284),
        ("Square310x310Logo", 310),
        ("StoreLogo", 50),
    ]:
        write_png(full, icons / f"{name}.png", size)

    print("\nDone. icon.icns (macOS) is not written here — run `npm run tauri icon`.")


if __name__ == "__main__":
    main()

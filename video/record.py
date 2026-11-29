"""Records fresh demo footage from the local Christmas After Dark build (mock server on :8789, simulated players).
Phone-sized viewport, a visible finger dot for every touch. Writes raw/<clip>.webm and raw/marks.json (seconds into each clip).
usage: py record.py [clip ...]"""
import asyncio, json, pathlib, shutil, sys, time
from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).parent
RAW = HERE / "raw"
BASE = "http://localhost:8789"
DAY = "2026-12-09"
USER = "jolly_detective"
W, H = 390, 844

FINGER = """
(() => {
  const d = document.createElement('div');
  d.id = '__finger';
  Object.assign(d.style, { position: 'fixed', width: '44px', height: '44px', margin: '-22px 0 0 -22px', borderRadius: '50%',
    background: 'rgba(255,255,255,.28)', border: '3px solid rgba(255,255,255,.95)', boxShadow: '0 4px 14px rgba(0,0,0,.45)',
    pointerEvents: 'none', zIndex: 99999, opacity: '0', transition: 'opacity .15s, transform .12s' });
  const add = () => document.body && !document.getElementById('__finger') && document.body.appendChild(d);
  document.addEventListener('DOMContentLoaded', add); add();
  addEventListener('pointermove', (e) => { d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; }, true);
  addEventListener('pointerdown', (e) => { d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; d.style.opacity = '1'; d.style.transform = 'scale(.85)'; }, true);
  addEventListener('pointerup', () => { d.style.opacity = '0'; d.style.transform = 'scale(1)'; }, true);
  try { localStorage.setItem('afterdark:sound', '0'); } catch {}
})();
"""

MARKS = json.loads((RAW / "marks.json").read_text()) if (RAW / "marks.json").exists() else {}


class Clip:
    def __init__(self, name):
        self.name, self.t0, self.marks = name, None, {}

    def mark(self, k):
        self.marks[k] = round(time.monotonic() - self.t0, 2)
        print(f"  {self.name}.{k} = {self.marks[k]}")


async def touch(pg, loc, wait=700):
    b = await loc.bounding_box()
    x, y = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
    await pg.mouse.move(x, y, steps=10)
    await pg.wait_for_timeout(220)
    await pg.mouse.down(); await pg.wait_for_timeout(90); await pg.mouse.up()
    await pg.wait_for_timeout(wait)


async def text(pg, t, wait=700, exact=False):
    await touch(pg, pg.get_by_text(t, exact=exact).first, wait)


async def spot(pg, label, wait=1600):
    await touch(pg, pg.locator(f'g[aria-label="Inspect: {label}"] circle').nth(1), wait)


async def place(pg, short, wait=900):
    await touch(pg, pg.get_by_role("tab", name=short), wait)


async def record(browser, name, fn):
    ctx = await browser.new_context(viewport={"width": W, "height": H}, device_scale_factor=2, color_scheme="dark",
                                    record_video_dir=str(RAW / "_tmp"), record_video_size={"width": W, "height": H})
    await ctx.add_init_script(FINGER)
    pg = await ctx.new_page()
    c = Clip(name)
    c.t0 = time.monotonic()
    await fn(pg, c)
    path = await pg.video.path()
    await ctx.close()
    shutil.move(path, RAW / f"{name}.webm")
    MARKS[name] = c.marks
    print("recorded", name)


async def splash(pg, c):
    await pg.goto(f"{BASE}/splash.html?mock&day={DAY}&user={USER}")
    await pg.wait_for_selector("text=Open the case file", timeout=60000)
    c.mark("ready")
    await pg.wait_for_timeout(4000)
    await text(pg, "Open the case file", 600)
    c.mark("tap")


async def play(pg, c):
    await pg.goto(f"{BASE}/game.html?mock&day={DAY}&user={USER}")
    await pg.wait_for_selector("text=Start investigating", timeout=60000)
    c.mark("brief")
    await pg.wait_for_timeout(4200)
    await text(pg, "Start investigating", 1200)
    c.mark("square")
    await spot(pg, "Snowman", 2400); c.mark("clue_red")
    await place(pg, "Toy Store"); c.mark("toys")
    await spot(pg, "Front door", 2200); c.mark("clue_station")
    await spot(pg, "Shop window", 2600); c.mark("collectible")
    await place(pg, "Train Station"); c.mark("station")
    await spot(pg, "Platform bench", 2200); c.mark("clue_glitter")
    await place(pg, "Bridge"); c.mark("bridge")
    await spot(pg, "Lantern post", 2200); c.mark("clue_zigzag")
    await place(pg, "Workshop"); c.mark("workshop")
    await spot(pg, "Sled", 2200); c.mark("clue_bobble")
    await text(pg, "Close", 1800, exact=True); c.mark("all_found")
    # suspects: rule out, hunch, meter
    await text(pg, "🕵️ Suspects", 1300, exact=True); c.mark("suspects")
    for who in ["Otto", "Mabel", "Rosa", "Ingrid"]:
        await touch(pg, pg.get_by_role("button", name=f"Rule out {who}"), 650)
    c.mark("ruled_out")
    await pg.wait_for_timeout(600)
    hunch = pg.get_by_role("button", name="hunch", exact=True).nth(2)  # Clara's row (third suspect)
    await touch(pg, hunch, 2200); c.mark("hunch")
    # board: private tip + share
    await touch(pg, pg.get_by_role("tab", name="Board"), 1800); c.mark("board")
    await text(pg, "Share my tip on the Investigation Board", 2600); c.mark("tip_shared")
    # accuse: one wrong, then right
    await touch(pg, pg.get_by_role("tab", name="Accuse", exact=False).nth(0), 1000); c.mark("accuse")
    acc = pg.locator('button[aria-pressed]')
    await touch(pg, pg.get_by_role("button", name="Clara", exact=True).first, 500)
    await touch(pg, pg.get_by_role("button", name="Train Station").first, 700)
    await touch(pg, pg.get_by_role("button", name="Clara, at"), 2800); c.mark("wrong")
    await touch(pg, pg.get_by_role("button", name="Clara", exact=True).first, 500)
    await touch(pg, pg.get_by_role("button", name="Frozen Bridge").first, 700)
    await touch(pg, pg.get_by_role("button", name="Clara, at"), 200); c.mark("solve")
    await pg.wait_for_timeout(4200); c.mark("reveal_full")
    for _ in range(14):
        await pg.mouse.move(195, 600)
        await pg.mouse.wheel(0, 70)
        await pg.wait_for_timeout(140)
    await pg.wait_for_timeout(1500); c.mark("scrolled")
    for _ in range(14):
        await pg.mouse.wheel(0, 70)
        await pg.wait_for_timeout(140)
    await pg.wait_for_timeout(2200); c.mark("end")
    del acc


async def splash_done(pg, c):
    await pg.goto(f"{BASE}/splash.html?mock&day={DAY}&user={USER}")
    await pg.wait_for_selector("text=See the truth", timeout=60000)
    c.mark("ready")
    await pg.wait_for_timeout(3500)


async def main():
    only = sys.argv[1:]
    async with async_playwright() as pw:
        b = await pw.chromium.launch(channel="chrome")
        for name, fn in [("splash", splash), ("play", play), ("splash_done", splash_done)]:
            if only and name not in only: continue
            await record(b, name, fn)
        await b.close()
    (RAW / "marks.json").write_text(json.dumps(MARKS, indent=1))

asyncio.run(main())

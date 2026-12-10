from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
import sys

directory = sys.argv[1] if len(sys.argv) > 1 else "."
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=directory))
Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/"

def command(page, text):
    page.locator("#input").fill(text)
    page.locator("#input").press("Enter")

def checks(page, mobile):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base)
    shortcuts = page.get_by_role("navigation", name="Portfolio shortcuts")
    expect(shortcuts.get_by_role("link", name="Resume (PDF)")).to_have_attribute("href", "resume.pdf")
    page.locator("#input").press("Tab")
    expect(shortcuts.get_by_role("link", name="About")).to_be_focused()
    shortcuts.get_by_role("link", name="Experience").click()
    expect(page.locator("#vi-content")).to_contain_text("IBM Db2")
    page.goto(base)
    command(page, "test")
    expect(page.locator("#screen")).to_contain_text("15/15 passed")
    command(page, "ls")
    expect(page.locator("#screen")).to_contain_text("Projects")
    assert page.locator(".caret").count() == 1
    assert page.locator("[contenteditable]:not([contenteditable=false])").count() == 1
    page.locator("#input").fill("vi Pro")
    page.locator("#input").press("Tab")
    expect(page.locator("#input")).to_have_text("vi Projects/")
    page.locator("#input").fill("vi Projects/Vec")
    page.locator("#input").press("Tab")
    expect(page.locator("#input")).to_have_text("vi Projects/VectorQuery.md")
    page.locator("#input").fill("draft")
    page.locator("#input").press("ArrowUp")
    expect(page.locator("#input")).to_have_text("ls")
    page.locator("#input").press("ArrowDown")
    expect(page.locator("#input")).to_have_text("draft")
    command(page, "cd Home")
    command(page, "vi welcome.txt")
    page.wait_for_url("**/vi.html?*")
    expect(page.locator("#status")).to_contain_text("NORMAL")
    expect(page.locator("#vi-content")).to_contain_text("Hi, I'm Aadi.")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    if mobile:
        page.locator('[data-key="i"]').tap()
    else:
        page.keyboard.press("i")
    page.locator("#editor").fill("test edit\n" + "\n".join(f"line {i}" for i in range(100)))
    if mobile:
        page.locator('[data-key="Escape"]').tap()
        page.locator('[data-key="G"]').tap()
    else:
        page.keyboard.press("Escape")
        page.keyboard.press("G")
    assert page.locator("#screen").evaluate("(e) => e.scrollTop > 0")
    if mobile:
        page.locator('[data-key="gg"]').tap()
        page.locator('[data-key=":q"]').tap()
    else:
        page.keyboard.press("g")
        page.keyboard.press("g")
        assert page.locator("#screen").evaluate("(e) => e.scrollTop === 0")
        page.keyboard.press(":")
        page.locator("#vi-cmd").fill("q")
        page.locator("#vi-cmd").press("Enter")
    expect(page.locator("#status")).to_contain_text("No write since last change")
    if mobile:
        page.locator('[data-key=":q!"]').tap()
    else:
        page.keyboard.press(":")
        page.locator("#vi-cmd").fill("q!")
        page.locator("#vi-cmd").press("Enter")
    page.wait_for_url("**/#Home")
    page.locator("#input").wait_for()
    expect(page.locator("#screen")).to_contain_text("15/15 passed")
    page.locator("#input").press("ArrowUp")
    expect(page.locator("#input")).to_have_text("vi welcome.txt")
    page.reload()
    expect(page.locator("#screen")).to_contain_text("15/15 passed")
    command(page, "vi welcome.txt")
    expect(page.locator("#vi-content")).to_contain_text("Hi, I'm Aadi.")
    assert "test edit" not in page.locator("#vi-content").inner_text()
    # Saving must download a text file and persist it locally.
    if mobile:
        page.locator('[data-key="i"]').tap()
    else:
        page.keyboard.press("i")
    page.locator("#editor").fill("saved local edit")
    if mobile:
        page.locator('[data-key="Escape"]').tap()
        with page.expect_download() as downloaded:
            page.locator('[data-key=":wq"]').tap()
    else:
        page.keyboard.press("Escape")
        page.keyboard.press(":")
        page.locator("#vi-cmd").fill("wq")
        with page.expect_download() as downloaded:
            page.locator("#vi-cmd").press("Enter")
    assert downloaded.value.suggested_filename == "welcome.txt"
    page.wait_for_url("**/#Home")
    command(page, "vi welcome.txt")
    expect(page.locator("#vi-content")).to_have_text("saved local edit")
    page.goto(base + "vi.html?p=Resume.pdf")
    expect(page.locator("#vi-content a")).to_have_attribute("href", "resume.pdf")
    assert page.request.get(base + "resume.pdf").ok
    page.goto(base + "vi.html?p=Blog%2Fhello-terminal.md")
    expect(page.locator("#status")).to_contain_text("NORMAL")
    expect(page.locator("#vi-content h1")).to_have_text("Terminal portfolio")
    page.goto(base)
    command(page, "clear")
    page.reload()
    assert "15/15 passed" not in page.locator("#screen").inner_text()
    assert not errors, errors

with sync_playwright() as p:
    for name, engine, options in [
        ("desktop Chromium", p.chromium, {"viewport":{"width":1280,"height":800}}),
        ("Pixel 7 emulation", p.chromium, p.devices["Pixel 7"]),
        ("iPhone 13 emulation (WebKit)", p.webkit, p.devices["iPhone 13"]),
    ]:
        browser = engine.launch()
        ctx = browser.new_context(**options)
        checks(ctx.new_page(), "emulation" in name)
        print(name + ": PASS")
        browser.close()
server.shutdown()

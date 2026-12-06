from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread

server = ThreadingHTTPServer(("127.0.0.1", 0), SimpleHTTPRequestHandler)
Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/"

def command(page, text):
    page.locator("#input").fill(text)
    page.locator("#input").press("Enter")

def checks(page, mobile):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base)
    command(page, "test")
    expect(page.locator("#screen")).to_contain_text("15/15 passed")
    command(page, "ls")
    expect(page.locator("#screen")).to_contain_text("Projects")
    assert page.locator(".caret").count() == 1
    assert page.locator("[contenteditable]:not([contenteditable=false])").count() == 1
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
    command(page, "vi welcome.txt")
    expect(page.locator("#vi-content")).to_contain_text("Hi, I'm Aadi.")
    assert "test edit" not in page.locator("#vi-content").inner_text()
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

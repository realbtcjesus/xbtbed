"""End-to-end check of Phase 1 in a real browser.
Needs the dev server on http://localhost:3000 and the test data loaded.
Run: python3 tests/e2e_phase1.py
"""
import os
import re
import sys
import time
import uuid

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:3000")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.environ.get("SHOTS_DIR", os.path.join(ROOT, "tests", "screenshots"))
LINKS = os.path.join(ROOT, ".dev-sign-in-links.log")
os.makedirs(SHOTS, exist_ok=True)

results = []


def check(name, fn):
    try:
        fn()
        results.append((name, True, ""))
        print(f"PASS  {name}")
    except Exception as e:  # noqa: BLE001
        results.append((name, False, str(e).splitlines()[0][:200]))
        print(f"FAIL  {name}: {e}")


def cards(page):
    return page.locator("article[data-listing-id]")


def sign_in(page, email):
    page.goto(f"{BASE}/signin?callbackUrl=/host")
    before = open(LINKS).read() if os.path.exists(LINKS) else ""
    page.fill("#email", email)
    page.click("text=Email me a sign-in link")
    page.wait_for_url(re.compile(r"/signin/check-email"))
    link = None
    for _ in range(30):
        text = open(LINKS).read() if os.path.exists(LINKS) else ""
        new = text[len(before):]
        m = re.findall(rf"{re.escape(email)} (\S+)", new)
        if m:
            link = m[-1]
            break
        time.sleep(0.2)
    assert link, "no sign-in link was logged"
    page.goto(link)
    page.wait_for_url(re.compile(r"/host"))


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    desktop = browser.new_context(viewport={"width": 1366, "height": 900})
    page = desktop.new_page()

    def home():
        page.goto(BASE)
        expect(page.get_by_role("heading", name=re.compile("Stays across the US"))).to_be_visible()
        assert cards(page).count() == 12, cards(page).count()
        page.screenshot(path=f"{SHOTS}/01-home-desktop.png", full_page=False)

    def search_all():
        page.goto(f"{BASE}/search")
        expect(page.get_by_text("14 places in the United States")).to_be_visible()
        page.screenshot(path=f"{SHOTS}/02-search-desktop.png")

    def search_location():
        page.goto(f"{BASE}/search?location=Austin%2C+TX")
        expect(page.get_by_text("1 place in Austin, TX")).to_be_visible()
        page.goto(f"{BASE}/search?location=CA")
        assert cards(page).count() == 2, cards(page).count()

    def search_filters():
        page.goto(f"{BASE}/search?pay=XBT")
        assert cards(page).count() == 7, f"XBT: {cards(page).count()}"
        page.goto(f"{BASE}/search?type=CABIN&type=TINY_HOME")
        assert cards(page).count() == 3, f"types: {cards(page).count()}"
        page.goto(f"{BASE}/search?amenities=hot_tub,ski_in_out")
        assert cards(page).count() == 2, f"amenities: {cards(page).count()}"
        page.goto(f"{BASE}/search?guests=8")
        assert cards(page).count() == 1, f"guests: {cards(page).count()}"
        page.goto(f"{BASE}/search?maxPrice=150")
        # USD listings at $149 and $135, plus crypto listings (no rate set -> not filtered out)
        texts = cards(page).all_inner_texts()
        assert not any("$285" in t for t in texts), "price filter let a $285 place through"
        # map area: a box around Colorado and Utah
        page.goto(f"{BASE}/search?bbox=-112.5,38.5,-105,41.5")
        assert cards(page).count() == 2, f"bbox: {cards(page).count()}"

    def search_dates():
        # Every test listing is blocked 10-13 days from today (offset by its index).
        import datetime as dt
        t = dt.date.today()
        ci, co = t + dt.timedelta(days=10), t + dt.timedelta(days=12)
        page.goto(f"{BASE}/search?checkIn={ci}&checkOut={co}")
        n = cards(page).count()
        assert 0 < n < 14, f"date filter returned {n}"
        page.goto(f"{BASE}/search?checkIn={co}&checkOut={ci}")
        expect(page.locator("h1")).to_have_text("14 places in the United States")  # invalid dates ignored

    def listing_page():
        page.goto(f"{BASE}/search?location=Santa+Monica")
        cards(page).first.locator("a").last.click()
        page.wait_for_url(re.compile(r"/rooms/"))
        expect(page.get_by_role("heading", name="Bright beach bungalow steps from the sand")).to_be_visible()
        expect(page.get_by_text("What this place offers")).to_be_visible()
        expect(page.get_by_text("Cancellation policy: Moderate")).to_be_visible()
        page.screenshot(path=f"{SHOTS}/03-listing-desktop.png")
        # 2027-03-04 (Thu) to 03-07: Thu $285, Fri $340, Sat $340 = $965; +$90 cleaning = $1,055; +14% tax = $147.70
        url = page.url.split("?")[0]
        page.goto(f"{url}?checkIn=2027-03-04&checkOut=2027-03-07&guests=2")
        box = page.get_by_test_id("price-breakdown")
        expect(box).to_contain_text("$965")
        expect(box).to_contain_text("$90")
        expect(box).to_contain_text("$147.70")
        expect(box).to_contain_text("$1,202.70")
        box.scroll_into_view_if_needed()
        page.screenshot(path=f"{SHOTS}/04-listing-price.png")
        page.goto(f"{url}?checkIn=2027-03-04&checkOut=2027-03-05&guests=9")
        expect(page.get_by_text("This place allows up to 4 guests.")).to_be_visible()

    def exact_address_hidden():
        html = page.content()
        assert "Main Street" not in html, "street address leaked on public page"

    def host_requires_signin():
        page.goto(f"{BASE}/host")
        page.wait_for_url(re.compile(r"/signin"))

    email = f"test-{uuid.uuid4().hex[:8]}@example.com"

    def signin():
        sign_in(page, email)
        expect(page.get_by_role("heading", name="Your listings")).to_be_visible()

    created = {}

    def create_listing():
        page.goto(f"{BASE}/host/listings/new")
        page.fill("#title", "Short")
        page.click("text=Save and add photos")
        expect(page.get_by_text("Please fix the highlighted fields.")).to_be_visible()
        expect(page.get_by_text("Use at least 10 characters.")).to_be_visible()
        assert page.input_value("#title") == "Short", "form lost what was typed"
        page.screenshot(path=f"{SHOTS}/05-form-errors.png")

        page.fill("#title", "Test prairie farmhouse with porch")
        page.fill("#description", "A roomy farmhouse with a wide porch, big kitchen and quiet prairie views. Great for families.")
        page.select_option("#propertyType", "HOUSE")
        page.fill("#maxGuests", "6")
        page.fill("#bedrooms", "3")
        page.fill("#beds", "4")
        page.fill("#bathrooms", "2")
        page.fill("#street", "400 Prairie Road")
        page.fill("#city", "Lawrence")
        page.select_option("#state", "KS")
        page.fill("#postalCode", "66044")
        page.fill("#manualLatitude", "38.9717")
        page.fill("#manualLongitude", "-95.2353")
        page.check("input[name=amenities][value=wifi]")
        page.check("input[name=amenities][value=pets_allowed]")
        page.select_option("#priceCurrency", "BTC")
        page.fill("#basePrice", "0.0012")
        page.fill("#cleaningFee", "0.0003")
        page.fill("#taxRate", "7.5")
        page.check("input[name=acceptsBTC]")
        page.check("input[name=acceptsXBT]")
        page.check("input[name=cancellationPolicy][value=FLEXIBLE]")
        page.click("text=Save and add photos")
        page.wait_for_url(re.compile(r"/host/listings/.+/edit\?step=photos"))
        created["id"] = page.url.split("/host/listings/")[1].split("/")[0]
        expect(page.get_by_text("Add 5 more photos to publish")).to_be_visible()
        assert page.get_by_role("button", name="Publish listing").is_disabled()

    def upload_photos():
        seed = os.path.join(ROOT, "public", "seed")
        files = [os.path.join(seed, f"listing-09-{j}.jpg") for j in range(5)]
        page.set_input_files("[data-testid=photo-input]", files)
        expect(page.get_by_text("Ready to publish")).to_be_visible(timeout=20000)
        assert page.locator("figure").count() == 5
        # move the 3rd photo to cover
        before = page.locator("figure img").nth(2).get_attribute("src")
        page.locator("figure").nth(2).get_by_role("button", name="Make cover photo").click()
        expect(page.locator("figure img").first).to_have_attribute("src", before, timeout=10000)
        page.screenshot(path=f"{SHOTS}/06-photos.png")

    def publish_and_find():
        page.get_by_role("button", name="Publish listing").click()
        expect(page.get_by_text("Your listing is live")).to_be_visible()
        page.goto(f"{BASE}/search?location=Lawrence%2C+KS")
        assert cards(page).count() == 1
        expect(cards(page).first).to_contain_text("0.0012 BTC")
        expect(cards(page).first).to_contain_text("BTC · XBT")

    def edit_listing():
        page.goto(f"{BASE}/host/listings/{created['id']}/edit")
        assert page.input_value("#basePrice") == "0.0012"
        assert page.input_value("#taxRate") == "7.5"
        page.fill("#basePrice", "0.0015")
        page.click("text=Save changes")
        expect(page.get_by_text("Changes saved.")).to_be_visible()
        page.goto(f"{BASE}/rooms/{created['id']}?checkIn=2027-01-05&checkOut=2027-01-07&guests=2")
        box = page.get_by_test_id("price-breakdown")
        expect(box).to_contain_text("0.003 BTC")  # 2 nights
        # 0.003 + 0.0003 cleaning = 0.0033; tax 7.5% = 0.0002475 -> total 0.0035475
        expect(box).to_contain_text("0.0035475 BTC")

    def other_user_cannot_edit():
        ctx = browser.new_context()
        pg = ctx.new_page()
        sign_in(pg, f"other-{uuid.uuid4().hex[:6]}@example.com")
        resp = pg.goto(f"{BASE}/host/listings/{created['id']}/edit")
        assert resp.status == 404, resp.status
        ctx.close()

    def unlist():
        page.goto(f"{BASE}/host/listings/{created['id']}/edit")
        page.get_by_role("button", name="Unlist").click()
        expect(page.get_by_text("Ready to publish")).to_be_visible()
        ctx = browser.new_context()
        pg = ctx.new_page()
        resp = pg.goto(f"{BASE}/rooms/{created['id']}")
        assert resp.status == 404, f"unlisted listing visible to public: {resp.status}"
        ctx.close()
        page.goto(f"{BASE}/host")
        page.screenshot(path=f"{SHOTS}/07-host-dashboard.png")

    for name, fn in [
        ("Home page shows newest listings", home),
        ("Search shows all published listings", search_all),
        ("Search by place name", search_location),
        ("Search filters: pay with, type, amenities, guests, price, map area", search_filters),
        ("Search hides listings booked on the chosen dates", search_dates),
        ("Listing page and price breakdown", listing_page),
        ("Exact address hidden on public page", exact_address_hidden),
        ("Host dashboard needs sign-in", host_requires_signin),
        ("Sign in with email link", signin),
        ("Create a listing (with validation)", create_listing),
        ("Upload and reorder photos", upload_photos),
        ("Publish, then find it in search", publish_and_find),
        ("Edit price and see new breakdown", edit_listing),
        ("Another user can't edit someone else's listing", other_user_cannot_edit),
        ("Unlist hides it from guests", unlist),
    ]:
        check(name, fn)

    # Phone-size screenshots
    phone = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    m = phone.new_page()
    for path, shot in [("/", "08-home-phone"), ("/search", "09-search-phone"), ("/search?view=map", "10-map-phone")]:
        m.goto(BASE + path)
        m.screenshot(path=f"{SHOTS}/{shot}.png")
    m.goto(f"{BASE}/search?location=Breckenridge")
    m.locator("article[data-listing-id] a").last.click()
    m.wait_for_url(re.compile(r"/rooms/"))
    m.screenshot(path=f"{SHOTS}/11-listing-phone.png")
    m.goto(m.url.split("?")[0] + "?checkIn=2027-02-01&checkOut=2027-02-04&guests=2#book")
    m.wait_for_timeout(300)
    m.screenshot(path=f"{SHOTS}/12-listing-price-phone.png")
    browser.close()

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)} of {len(results)} checks passed")
sys.exit(1 if failed else 0)

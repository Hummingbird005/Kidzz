import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const email = process.env.E2E_ADMIN_EMAIL!;
const password = process.env.E2E_ADMIN_PASSWORD!;
const stamp = Date.now().toString(36);

const publicPages = ["/", "/despre-noi", "/grupe", "/grupe/grupa-albinutelor", "/galerie", "/noutati", "/noutati/inscrieri-pentru-noul-an",
  "/program-zilnic", "/programa-educationala", "/evenimente", "/contact", "/politica-de-confidentialitate", "/politica-cookies"];

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(`${m.text()} ${m.location().url}`));
  return errors;
}

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`)).toEqual([]);
}

async function signIn(page: Page, user = email, pass = password) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(user);
  await page.getByLabel("Parolă").fill(pass);
  await page.getByRole("button", { name: "Intră în cont" }).click();
  await expect(page.getByRole("navigation", { name: "Meniu administrativ" })).toBeVisible();
}

const dialog = (page: Page) => page.getByRole("dialog").last();

test("public pages render, are accessible and fit a phone screen", async ({ page }) => {
  const errors = watchErrors(page);
  for (const path of publicPages) {
    const response = await page.goto(path);
    expect(response!.status(), path).toBe(200);
    await expect(page.locator("h1"), path).toHaveCount(1);
    // Scroll so that reveal-on-scroll content is measured in its final state.
    for (let y = 0; y < 8000; y += 600) await page.mouse.wheel(0, 600);
    await page.waitForTimeout(500);
    await expectAccessible(page);
  }
  await page.setViewportSize({ width: 360, height: 760 });
  for (const path of publicPages) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }
  await page.goto("/");
  await page.getByRole("button", { name: "Deschide meniul" }).click();
  await page.getByRole("navigation", { name: "Meniu mobil" }).getByRole("link", { name: "Grupe", exact: true }).click();
  await expect(page).toHaveURL(/\/grupe$/);
  expect(errors).toEqual([]);
});

test("SEO endpoints and unknown pages", async ({ page, request }) => {
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/grupe/grupa-albinutelor");
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
  await page.goto("/noutati/inscrieri-pentru-noul-an");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/noutati\/inscrieri-pentru-noul-an$/);
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  await page.goto("/grupe/nu-exista");
  await expect(page.getByRole("heading", { name: "Pagina nu a fost găsită" })).toBeVisible();
  expect((await page.goto("/ceva/ce-nu-exista"))!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Pagina nu a fost găsită" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Meniu principal" })).toBeVisible();
  await expectAccessible(page);
});

test("contact form validates, sends and reaches the CMS", async ({ page }) => {
  await page.goto("/contact");
  await page.getByRole("button", { name: "Trimite mesajul" }).click();
  await expect(page.getByText("Introduceți numele.")).toBeVisible();
  await page.getByLabel("Nume").fill(`Vizitator ${stamp}`);
  await page.getByLabel("Email").first().fill("vizitator@example.com");
  await page.getByLabel("Mesaj").fill("Aș dori să programez o vizită săptămâna viitoare.");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Trimite mesajul" }).click();
  await expect(page.getByRole("heading", { name: "Mesajul a fost trimis" })).toBeVisible();
  await signIn(page);
  await page.goto("/admin/mesaje");
  await expect(page.getByText(`Vizitator ${stamp}`)).toBeVisible();
});

test("admin area requires sign-in and every module opens", async ({ page }) => {
  await page.goto("/admin/grupe");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expectAccessible(page);
  await signIn(page);
  const errors = watchErrors(page);
  for (const path of ["/admin", "/admin/grupe", "/admin/galerii", "/admin/media", "/admin/anunturi", "/admin/orar", "/admin/programa",
    "/admin/evenimente", "/admin/documente", "/admin/mesaje", "/admin/utilizatori", "/admin/setari", "/admin/audit", "/admin/cont"]) {
    await page.goto(path);
    await expect(page.locator("main h1"), path).toBeVisible();
    await expect(page.locator(".skeleton"), path).toHaveCount(0);
    await expect(page.locator('main [role="alert"]'), path).toHaveCount(0);
    await expectAccessible(page);
  }
  expect(errors).toEqual([]);
});

test("group and announcement are created in the CMS and appear on the site", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/grupe");
  await page.getByRole("button", { name: "Adaugă grupă" }).click();
  await dialog(page).getByLabel("Numele grupei").fill(`Grupa Steluțelor ${stamp}`);
  await dialog(page).getByLabel("Personaj").selectOption("Bunny");
  await dialog(page).getByLabel("Stare").selectOption("Published");
  await dialog(page).getByRole("button", { name: "Salvează" }).click();
  await expect(page.getByRole("cell", { name: `Grupa Steluțelor ${stamp}`, exact: true })).toBeVisible();

  await page.goto("/admin/anunturi");
  await page.getByRole("button", { name: "Adaugă anunț" }).click();
  await dialog(page).getByRole("button", { name: "Salvează" }).click();
  await expect(dialog(page).getByText("Câmp obligatoriu.").first()).toBeVisible();
  await dialog(page).getByLabel("Titlu", { exact: false }).first().fill(`Serbare ${stamp}`);
  await dialog(page).getByLabel("Descriere scurtă").fill("Vă invităm la serbare.");
  await dialog(page).getByRole("textbox", { name: "Conținut" }).fill("Serbarea are loc vineri.");
  await dialog(page).getByLabel("Stare").selectOption("Published");
  await dialog(page).getByRole("button", { name: "Salvează" }).click();
  await expect(page.getByText(`Serbare ${stamp}`)).toBeVisible();

  await page.goto(`/grupe/grupa-stelutelor-${stamp}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Grupa Steluțelor ${stamp}`);
  await page.goto(`/noutati/serbare-${stamp}`);
  await expect(page.getByText("Serbarea are loc vineri.")).toBeVisible();
});

test("a photo becomes public only after approval and consent", async ({ page, browser }) => {
  await signIn(page);
  await page.goto("/admin/galerii");
  await page.getByRole("button", { name: "Adaugă galerie" }).click();
  await dialog(page).getByLabel("Titlu", { exact: false }).first().fill(`Atelier ${stamp}`);
  await dialog(page).getByLabel("Categorie").fill("Ateliere");
  await dialog(page).getByLabel("Stare").selectOption("Published");
  await dialog(page).getByRole("button", { name: "Salvează" }).click();
  await page.getByRole("link", { name: `Atelier ${stamp}` }).click();

  // A generated test picture, not a photograph of anyone.
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200; canvas.height = 800;
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#bfe8d4"; g.fillRect(0, 0, 1200, 800);
    g.fillStyle = "#5b4bb7"; g.beginPath(); g.arc(600, 400, 200, 0, 7); g.fill();
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.getByRole("button", { name: "Adaugă fotografii" }).click();
  await dialog(page).locator('input[type="file"]').setInputFiles({ name: `desen-${stamp}.png`, mimeType: "image/png", buffer: Buffer.from(png, "base64") });
  await dialog(page).getByRole("button", { name: "Adaugă (1)" }).click();
  await expect(page.getByText("Blocată: aprobare/consimțământ")).toBeVisible();

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`/galerie/atelier-${stamp}`);
  await expect(visitor.getByRole("button", { name: /Deschide fotografia/ })).toHaveCount(0);

  await page.goto("/admin/media");
  await page.getByRole("tab", { name: "Consimțăminte" }).click();
  await page.getByRole("button", { name: "Adaugă consimțământ" }).click();
  await dialog(page).getByLabel("Cod intern copil").fill(`C-${stamp}`);
  await dialog(page).getByLabel("Părinte / tutore").fill("Părinte de test");
  await dialog(page).getByLabel("Acoperire").selectOption("PublicWebsite");
  await dialog(page).getByLabel("Acordat la").fill("2025-01-01");
  await dialog(page).getByRole("button", { name: "Salvează" }).click();
  await expect(page.getByRole("cell", { name: `C-${stamp}`, exact: true })).toBeVisible();

  await page.getByRole("tab", { name: "Fotografii și videoclipuri" }).click();
  await page.getByRole("button", { name: `Detalii desen-${stamp}` }).click();
  await dialog(page).getByLabel(`C-${stamp} – Părinte de test`).check();
  await dialog(page).getByRole("button", { name: "Salvează" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("checkbox", { name: `Selectează desen-${stamp}` }).check();
  await page.getByRole("button", { name: "Aprobă" }).click();
  await expect(page.getByRole("listitem").filter({ has: page.getByRole("checkbox", { name: `Selectează desen-${stamp}` }) }).getByText("Publicabil", { exact: true })).toBeVisible();

  await visitor.goto(`/galerie/atelier-${stamp}`);
  await visitor.getByRole("button", { name: /Deschide fotografia/ }).click();
  await expect(visitor.getByRole("dialog")).toBeVisible();
  await visitor.keyboard.press("Escape");
  await expect(visitor.getByRole("dialog")).toHaveCount(0);
  await visitor.goto("/galerie?categorie=Ateliere");
  await expect(visitor.getByRole("link", { name: `Atelier ${stamp}` })).toBeVisible();
});

test("schedule, settings and editor permissions", async ({ page, browser }) => {
  await signIn(page);
  await page.goto("/admin/orar");
  await page.getByRole("link", { name: "Programul zilnic" }).click();
  await page.getByRole("button", { name: "Adaugă activitate" }).click();
  await dialog(page).getByLabel("Titlu").fill(`Povești ${stamp}`);
  await dialog(page).getByLabel("Ora de început").fill("11:15");
  await dialog(page).getByRole("button", { name: "Salvează" }).click();
  await expect(page.getByText(`Povești ${stamp}`)).toBeVisible();
  await page.goto("/program-zilnic");
  await expect(page.getByRole("heading", { name: `Povești ${stamp}` })).toBeVisible();

  await page.goto("/admin/setari");
  await page.getByLabel("Slogan").fill(`Slogan ${stamp}`);
  await page.getByRole("button", { name: "Salvează (1)" }).click();
  await expect(page.getByText("Setările au fost salvate.")).toBeVisible();
  await page.goto("/");
  await expect(page).toHaveTitle(new RegExp(`Slogan ${stamp}`));

  await page.goto("/admin/utilizatori");
  await page.getByRole("button", { name: "Adaugă utilizator" }).click();
  await dialog(page).getByLabel("Nume afișat").fill("Editor Test");
  await dialog(page).getByLabel("Email").fill(`editor-${stamp}@test.local`);
  await dialog(page).getByLabel("Parolă").fill(password);
  await dialog(page).getByLabel("Anunțuri").check();
  await dialog(page).getByRole("button", { name: "Salvează" }).click();
  await expect(page.getByRole("cell", { name: `editor-${stamp}@test.local` })).toBeVisible();

  const editor = await (await browser.newContext()).newPage();
  await signIn(editor, `editor-${stamp}@test.local`);
  const menu = editor.getByRole("navigation", { name: "Meniu administrativ" });
  await expect(menu.getByRole("link", { name: "Anunțuri" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Utilizatori" })).toHaveCount(0);
  await expect(menu.getByRole("link", { name: "Grupe" })).toHaveCount(0);
  await editor.getByRole("button", { name: "Deconectare" }).click();
  await expect(editor).toHaveURL(/\/admin\/login/);
});

test("files above 10 MB pass through the website proxy intact", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/media");
  const video = Buffer.alloc(14 * 1024 * 1024);
  video.write("ftypisom", 4);
  await page.locator('input[type="file"]').setInputFiles({ name: `clip-${stamp}.mp4`, mimeType: "video/mp4", buffer: video });
  await expect(page.getByRole("button", { name: `Detalii clip-${stamp}` })).toBeVisible({ timeout: 30_000 });
});

test("Romanian letters come from the brand fonts", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  // One heading and one paragraph containing every Romanian diacritic.
  await page.evaluate(() => {
    document.querySelector("h1")!.textContent = "Grădiniță: ăâîșț ĂÂÎȘȚ";
    document.querySelector("h1 ~ p")!.textContent = "Învățăm și creștem: ăâîșț ĂÂÎȘȚ";
  });
  // The new letters may need another font subset, which is fetched on demand.
  await page.waitForTimeout(500);
  await page.evaluate(() => document.fonts.ready);
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  for (const [selector, family] of [["h1", "Gabarito"], ["h1 ~ p", "Figtree"]]) {
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
    const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    expect(fonts.map((f) => f.familyName), selector).toHaveLength(1);
    expect(fonts[0].familyName, selector).toContain(family);
  }
});

test("the animated day can be paused and stepped through", async ({ page }) => {
  await page.goto("/");
  const step = page.getByRole("button", { name: /^12:00 / });
  await step.scrollIntoViewIfNeeded();
  // Tests run with reduced motion, so the story waits for the visitor to start it.
  await page.getByRole("button", { name: "Pornește povestea" }).click();
  await page.getByRole("button", { name: "Oprește povestea" }).click();
  await step.click();
  await expect(step).toHaveAttribute("aria-current", "step");
  await page.waitForTimeout(4500); // longer than one scene: it must stay where it was left
  await expect(step).toHaveAttribute("aria-current", "step");
  await expect(page.getByRole("button", { name: "Pornește povestea" })).toBeVisible();
});

test("the admin panel guards unsaved work and deletions, and fits a phone", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/evenimente?nou");
  await dialog(page).getByLabel("Titlu").fill(`Excursie ${stamp}`);
  await dialog(page).getByRole("button", { name: "Renunță" }).click();
  await expect(page.getByRole("dialog", { name: "Renunțați la modificări?" })).toBeVisible();
  await dialog(page).getByRole("button", { name: "Renunță", exact: true }).click();
  await dialog(page).getByLabel("Începe").fill("2030-05-10T09:00");
  await expectAccessible(page);
  await dialog(page).getByRole("button", { name: "Salvează" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.setViewportSize({ width: 360, height: 760 });
  for (const path of ["/admin", "/admin/evenimente", "/admin/media", "/admin/setari", "/admin/utilizatori", "/admin/audit"]) {
    await page.goto(path);
    await expect(page.locator("main h1"), path).toBeVisible();
    await expect(page.locator(".skeleton"), path).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }

  await page.goto("/admin/evenimente");
  const remove = page.getByRole("button", { name: `Șterge Excursie ${stamp}` });
  await remove.click();
  await dialog(page).getByRole("button", { name: "Renunță" }).click();
  await expect(remove).toBeVisible();
  await remove.click();
  await dialog(page).getByRole("button", { name: "Șterge", exact: true }).click();
  await expect(remove).toHaveCount(0);
});

test("an event gets its album, and its photos open as a slideshow", async ({ page, browser }) => {
  await signIn(page);
  await page.goto("/admin/evenimente?nou");
  await dialog(page).getByLabel("Titlu").fill(`Carnaval ${stamp}`);
  await dialog(page).getByLabel("Începe").fill("2026-02-20T10:00");
  await dialog(page).getByLabel("Stare").selectOption("Published");
  await dialog(page).getByRole("button", { name: "Salvează" }).click();
  await page.getByRole("row", { name: new RegExp(`Carnaval ${stamp}`) }).getByRole("link", { name: "Album nou" }).click();
  await expect(dialog(page).getByLabel("Titlu").first()).toHaveValue(`Carnaval ${stamp}`);
  await expect(dialog(page).getByLabel("Eveniment").locator("option:checked")).toHaveText(`Carnaval ${stamp}`);
  await dialog(page).getByLabel("Stare").selectOption("Published");
  await dialog(page).getByRole("button", { name: "Salvează" }).click();
  await page.getByRole("link", { name: `Carnaval ${stamp}`, exact: true }).click();

  const files = await page.evaluate(() => Array.from({ length: 7 }, (_, i) => {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = i % 3 === 1 ? [600, 900] : [1200, 800];
    const g = canvas.getContext("2d")!;
    g.fillStyle = `hsl(${i * 50} 70% 75%)`; g.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png").split(",")[1];
  }));
  await page.getByRole("button", { name: "Adaugă fotografii" }).click();
  await dialog(page).getByLabel(/pot surprinde copii/).uncheck();
  await dialog(page).locator('input[type="file"]').setInputFiles(files.map((f, i) => ({ name: `decor-${i}.png`, mimeType: "image/png", buffer: Buffer.from(f, "base64") })));
  await dialog(page).getByRole("button", { name: "Adaugă (7)" }).click();
  await page.getByRole("button", { name: "Aprobă toate fotografiile din galerie" }).click();
  await expect(page.getByText("Publicabilă", { exact: true })).toHaveCount(7);

  const visitor = await (await browser.newContext()).newPage();
  const errors = watchErrors(visitor);
  await visitor.goto("/evenimente");
  await visitor.getByRole("link", { name: `Vezi 7 fotografii din albumul Carnaval ${stamp}` }).click();
  await expect(visitor.getByRole("button", { name: /Deschide fotografia/ })).toHaveCount(7);

  // The mosaic shows five photos, the slideshow all seven.
  await visitor.goto("/galerie");
  const album = visitor.getByRole("article").filter({ hasText: `Carnaval ${stamp}` });
  await expect(album.getByRole("button", { name: /Deschide fotografia/ })).toHaveCount(5);
  const opener = album.getByRole("button", { name: /Deschide fotografia 2/ });
  await opener.click();
  const show = visitor.getByRole("dialog");
  await expect(show.getByText("2 din 7")).toBeVisible();
  await expectAccessible(visitor);
  await visitor.keyboard.press("ArrowRight");
  await expect(show.getByText("3 din 7")).toBeVisible();
  await visitor.keyboard.press("End");
  await show.getByRole("button", { name: "Fotografia următoare" }).click();
  await expect(show.getByText("1 din 7")).toBeVisible();
  await show.getByRole("button", { name: "Fotografia 5" }).click();
  await expect(show.getByText("5 din 7")).toBeVisible();
  await expect.poll(() => show.locator("ul").first().evaluate((ul) => ul.scrollLeft / ul.clientWidth)).toBe(4);
  await show.getByRole("button", { name: "Redă automat" }).click();
  await expect(show.getByText("6 din 7")).toBeVisible();
  // The controls step aside while it plays and return when the mouse moves.
  const pause = show.getByRole("button", { name: "Pauză" });
  await expect(pause.locator("..")).toHaveCSS("opacity", "0");
  await visitor.mouse.move(300, 300);
  await expect(pause.locator("..")).toHaveCSS("opacity", "1");
  await pause.click();
  await visitor.keyboard.press("Escape");
  await expect(show).toHaveCount(0);
  await expect(opener).toBeFocused();
  await visitor.setViewportSize({ width: 360, height: 760 });
  expect(await visitor.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("the home page shows the presentation film", async ({ page, request }) => {
  await page.goto("/");
  const film = page.getByLabel("Film de prezentare a grădiniței");
  await expect(film).toBeVisible();
  // Range requests are what lets a browser start early and skip ahead.
  const part = await request.get((await film.getAttribute("src"))!.split("#")[0], { headers: { Range: "bytes=0-1023" } });
  expect(part.status()).toBe(206);
  expect(part.headers()["content-type"]).toBe("video/mp4");
});

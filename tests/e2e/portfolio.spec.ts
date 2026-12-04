import { expect, test, type Page } from "@playwright/test";
import {
  assetUrl,
  canonicalUrl,
  isStaging,
  productionAssetUrl,
  siteBase,
  siteOrigin,
  url,
} from "./helpers";

async function open(page: Page) {
  const response = await page.goto(url("/"), { waitUntil: "networkidle" });
  expect(response?.status(), "HTTP status").toBe(200);
}

test.describe("document and SEO", () => {
  test("serves a complete document", async ({ page }) => {
    await open(page);

    await expect(page).toHaveTitle(/حسام کسائیان/);
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /زیرساخت/,
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      canonicalUrl,
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      /حسام کسائیان/,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      productionAssetUrl("og.jpg"),
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("main#main")).toHaveCount(1);
  });

  test("publishes valid Person structured data", async ({ page }) => {
    await open(page);

    const raw = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(raw).toBeTruthy();

    const data = JSON.parse(raw!);
    expect(data["@context"]).toBe("https://schema.org");
    expect(data["@type"]).toBe("Person");
    expect(data.name).toBe("حسام کسائیان");
    expect(data.url).toBe(canonicalUrl);
    expect(data.email).toBe("mailto:info@hesamkasaeian.ir");
    expect(data.sameAs).toContain("https://github.com/hkasaeian");
    expect(Array.isArray(data.knowsAbout)).toBe(true);
    expect(data.knowsAbout.length).toBeGreaterThan(0);
  });
});

test.describe("environment guarantees", () => {
  test("staging is hidden from search engines", async ({ page }) => {
    test.skip(!isStaging, "staging-only check");

    await open(page);

    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );

    const refs = await page
      .locator("img[src], link[href], script[src]")
      .evaluateAll((elements) =>
        elements
          .map((element) => element.getAttribute("src") ?? element.getAttribute("href"))
          .filter(
            (value): value is string =>
              Boolean(value) &&
              value!.startsWith("/") &&
              !value!.startsWith("//"),
          ),
      );

    expect(refs.length).toBeGreaterThan(0);
    for (const ref of refs) {
      expect(ref.startsWith(siteBase), `${ref} should live under ${siteBase}`).toBe(
        true,
      );
    }
  });

  test("production is indexable", async ({ page }) => {
    test.skip(isStaging, "production-only check");

    await open(page);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  });
});

test.describe("assets and runtime", () => {
  test("loads every critical asset", async ({ page, request }) => {
    await open(page);

    for (const asset of [
      "favicon.svg",
      "apple-touch-icon.png",
      "fonts/Tanha.woff2",
      "fonts/Vazirmatn.woff2",
      "hesam.jpg",
      "og.jpg",
    ]) {
      const response = await request.get(assetUrl(asset));
      expect(response.status(), asset).toBe(200);
      expect((await response.body()).byteLength, asset).toBeGreaterThan(0);
    }

    const images = page.locator("img");
    for (let index = 0; index < (await images.count()); index += 1) {
      const image = images.nth(index);
      await expect
        .poll(
          () =>
            image.evaluate((element) => {
              const img = element as HTMLImageElement;
              return img.complete && img.naturalWidth > 0;
            }),
          { message: `image ${index} failed to load` },
        )
        .toBe(true);
    }

    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return {
        tanha: document.fonts.check('16px "Tanha"'),
        vazirmatn: document.fonts.check('16px "Vazirmatn"'),
      };
    });

    expect(fonts.tanha, "Tanha font").toBe(true);
    expect(fonts.vazirmatn, "Vazirmatn font").toBe(true);
  });

  test("has no console errors or broken same-origin requests", async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedRequests: string[] = [];

    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("response", (response) => {
      const responseUrl = new URL(response.url());
      if (responseUrl.origin !== siteOrigin) return;
      if (responseUrl.pathname.endsWith("/favicon.ico")) return;
      if (response.status() >= 400) {
        failedRequests.push(`${response.status()} ${response.url()}`);
      }
    });

    await open(page);
    await page.waitForLoadState("networkidle");

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });

  test("reveals sections as they enter the viewport", async ({ page }) => {
    await open(page);

    const firstReveal = page.locator("[data-reveal]").first();
    await firstReveal.scrollIntoViewIfNeeded();
    await expect(firstReveal).toHaveClass(/is-revealed/);
  });
});

test.describe("interactions", () => {
  test("theme toggle switches and persists across reloads", async ({ page }) => {
    await open(page);

    const html = page.locator("html");
    const toggle = page.locator("[data-theme-toggle]").first();
    await expect(toggle).toBeVisible();

    const initial = await html.getAttribute("data-theme");
    expect(initial).toMatch(/^(dark|light)$/);

    await toggle.click();
    await expect(html).not.toHaveAttribute("data-theme", initial!);

    const next = await html.getAttribute("data-theme");
    expect(next).toMatch(/^(dark|light)$/);
    await expect(toggle).toHaveAttribute(
      "aria-checked",
      String(next === "light"),
    );

    await page.reload({ waitUntil: "networkidle" });
    await expect(html).toHaveAttribute("data-theme", next!);
    await expect(toggle).toHaveAttribute(
      "aria-checked",
      String(next === "light"),
    );
  });

  test("navigation links point at real sections and update active state", async ({
    page,
  }) => {
    await open(page);

    const links = page.locator("[data-nav-link]");
    const count = await links.count();
    expect(count).toBeGreaterThan(0);

    for (let index = 0; index < count; index += 1) {
      const href = await links.nth(index).getAttribute("href");
      expect(href).toMatch(/^#[a-z-]+$/);
      await expect(page.locator(href!)).toHaveCount(1);
    }

    const last = links.nth(count - 1);
    const lastHref = await last.getAttribute("href");
    expect(lastHref).toBeTruthy();

    await last.click();
    await expect(last).toHaveAttribute("aria-current", "location");
    await expect(page.locator(lastHref!)).toBeInViewport();
  });

  test("all in-page anchors resolve", async ({ page }) => {
    await open(page);

    const anchors = await page
      .locator('a[href^="#"]')
      .evaluateAll((links) =>
        links.map((link) => link.getAttribute("href")).filter(Boolean),
      );

    for (const href of new Set(anchors as string[])) {
      const id = href.slice(1);
      if (!id) continue;
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
  });

  test("copies the email address and announces success", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], {
      origin: siteOrigin,
    });
    await open(page);

    const button = page.locator("[data-copy-email]");
    await expect(button).toBeVisible();

    await button.click();
    await expect(button).toHaveClass(/is-copied/);
    await expect(button.locator("[data-copy-label]")).toHaveText("کپی شد");
    await expect(page.locator("[data-copy-status]")).toHaveText(/کپی شد/);

    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toBe("info@hesamkasaeian.ir");

    await expect(button).not.toHaveClass(/is-copied/, { timeout: 5_000 });
  });
});

test.describe("responsive layout", () => {
  test("does not overflow horizontally on common viewports", async ({ page }) => {
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page);

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );

      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(
        1,
      );
    }
  });
});

test.describe("mobile navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens, closes, and closes on escape", async ({ page }) => {
    await open(page);

    const menu = page.locator("dialog[data-menu]");
    const openButton = page.locator("[data-menu-open]");

    await expect(openButton).toBeVisible();
    await expect(menu).not.toHaveAttribute("open", "");

    await openButton.click();
    await expect(menu).toHaveAttribute("open", "");
    await expect(page.locator("html")).toHaveClass(/menu-open/);

    await page.locator("[data-menu-close]").click();
    await expect(menu).not.toHaveAttribute("open", "");
    await expect(page.locator("html")).not.toHaveClass(/menu-open/);

    await openButton.click();
    await expect(menu).toHaveAttribute("open", "");
    await page.keyboard.press("Escape");
    await expect(menu).not.toHaveAttribute("open", "");
    await expect(page.locator("html")).not.toHaveClass(/menu-open/);
  });
});

test.describe("accessibility and links", () => {
  test("has the expected accessibility scaffolding", async ({ page }) => {
    await open(page);

    await expect(page.locator("a.skip-link")).toHaveAttribute("href", "#main");
    await expect(page.locator("main#main")).toHaveAttribute("tabindex", "-1");

    const images = page.locator("img");
    for (let index = 0; index < (await images.count()); index += 1) {
      await expect(images.nth(index)).toHaveAttribute("alt", /.+/);
    }

    const buttons = page.locator("button");
    for (let index = 0; index < (await buttons.count()); index += 1) {
      const button = buttons.nth(index);
      const label = (await button.getAttribute("aria-label"))?.trim();
      const text = (await button.innerText()).trim();
      expect(
        label || text,
        `button ${index} has no accessible name`,
      ).toBeTruthy();
    }

    const externalLinks = page.locator('a[target="_blank"]');
    for (let index = 0; index < (await externalLinks.count()); index += 1) {
      const rel = await externalLinks.nth(index).getAttribute("rel");
      expect(rel ?? "", `external link ${index}`).toContain("noopener");
    }
  });

  test("uses the correct contact and social links", async ({ page }) => {
    await open(page);

    const mailLinks = page.locator('a[href^="mailto:"]');
    expect(await mailLinks.count()).toBeGreaterThan(0);
    for (let index = 0; index < (await mailLinks.count()); index += 1) {
      await expect(mailLinks.nth(index)).toHaveAttribute(
        "href",
        "mailto:info@hesamkasaeian.ir",
      );
    }

    const githubLinks = page.locator('a[href="https://github.com/hkasaeian"]');
    expect(await githubLinks.count()).toBeGreaterThan(0);
  });
});

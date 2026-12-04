const root = document.documentElement;
const themeColor = document.querySelector<HTMLMetaElement>("[data-theme-color]");
const themeSwitches = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]"),
);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

type Theme = "light" | "dark";

function currentTheme(): Theme {
  return root.dataset.theme === "light" ? "light" : "dark";
}

function updateThemeControls(theme: Theme) {
  const isLight = theme === "light";

  for (const button of themeSwitches) {
    button.setAttribute("aria-checked", String(isLight));
  }

  if (themeColor) {
    themeColor.content = isLight ? "#f2eee4" : "#070b10";
  }
}

function setTheme(theme: Theme, persist = true) {
  root.dataset.theme = theme;

  if (persist) {
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* Storage can be unavailable in private modes. */
    }
  }

  updateThemeControls(theme);
}

updateThemeControls(currentTheme());

interface ViewTransitionLike {
  ready: Promise<void>;
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => ViewTransitionLike;
};

for (const button of themeSwitches) {
  button.addEventListener("click", async () => {
    const next: Theme = currentTheme() === "dark" ? "light" : "dark";
    const doc = document as ViewTransitionDocument;

    if (!doc.startViewTransition || reduceMotion.matches) {
      setTheme(next);
      return;
    }

    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const transition = doc.startViewTransition(() => setTheme(next));

    try {
      await transition.ready;

      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 560,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    } catch {
      /* A newer transition can supersede this one; the theme still changes. */
    }
  });
}

/* ---------- header state ---------- */

const header = document.querySelector<HTMLElement>("[data-site-header]");

function syncHeader() {
  header?.classList.toggle("is-stuck", window.scrollY > 8);
}

syncHeader();
window.addEventListener("scroll", syncHeader, { passive: true });

/* ---------- scroll reveals ---------- */

const revealItems = Array.from(
  document.querySelectorAll<HTMLElement>("[data-reveal]"),
);

if (revealItems.length > 0) {
  if (!("IntersectionObserver" in window) || reduceMotion.matches) {
    for (const item of revealItems) item.classList.add("is-revealed");
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-revealed");
          revealObserver.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.08 },
    );

    for (const item of revealItems) revealObserver.observe(item);
  }
}

/* ---------- active navigation ---------- */

const navLinks = new Map<string, HTMLAnchorElement>();

for (const link of document.querySelectorAll<HTMLAnchorElement>(
  "[data-nav-link]",
)) {
  const id = link.getAttribute("href")?.replace("#", "");
  if (id) navLinks.set(id, link);
}

const observedSections = Array.from(navLinks.keys())
  .map((id) => document.getElementById(id))
  .filter((section): section is HTMLElement => section !== null);

function syncActiveNav() {
  if (observedSections.length === 0) return;

  const marker = window.scrollY + window.innerHeight * 0.38;
  let activeId: string | null = null;

  for (const section of observedSections) {
    const top = section.getBoundingClientRect().top + window.scrollY;
    if (top <= marker) activeId = section.id;
  }

  if (
    window.innerHeight + window.scrollY >=
    document.documentElement.scrollHeight - 4
  ) {
    activeId = observedSections.at(-1)?.id ?? activeId;
  }

  for (const [id, link] of navLinks) {
    if (id === activeId) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

let navFrame = 0;

function requestNavSync() {
  if (navFrame) return;
  navFrame = window.requestAnimationFrame(() => {
    navFrame = 0;
    syncActiveNav();
  });
}

syncActiveNav();
window.addEventListener("scroll", requestNavSync, { passive: true });
window.addEventListener("resize", requestNavSync);

/* ---------- copy email ---------- */

const copyButton = document.querySelector<HTMLButtonElement>(
  "[data-copy-email]",
);
const copyLabel = copyButton?.querySelector<HTMLElement>("[data-copy-label]");
const copyStatus = document.querySelector<HTMLElement>("[data-copy-status]");
let copyTimer: number | undefined;

async function writeToClipboard(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const helper = document.createElement("textarea");
  helper.value = text;
  helper.setAttribute("readonly", "");
  helper.style.position = "fixed";
  helper.style.opacity = "0";
  document.body.appendChild(helper);
  helper.select();

  // Fallback for browsers without the async Clipboard API.
  const legacyExecCommand = (
    document as unknown as {
      execCommand: (commandId: string) => boolean;
    }
  ).execCommand;
  legacyExecCommand.call(document, "copy");
  helper.remove();
}

copyButton?.addEventListener("click", async () => {
  const email = copyButton.dataset.email;
  if (!email) return;

  try {
    await writeToClipboard(email);

    copyButton.classList.add("is-copied");
    if (copyLabel) {
      copyLabel.textContent =
        copyButton.dataset.copiedLabel ?? copyButton.textContent;
    }
    if (copyStatus) {
      copyStatus.textContent = copyButton.dataset.copiedStatus ?? "";
    }

    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copyButton.classList.remove("is-copied");
      if (copyLabel) {
        copyLabel.textContent = copyButton.dataset.copyLabel ?? "کپی";
      }
      if (copyStatus) copyStatus.textContent = "";
    }, 2400);
  } catch {
    if (copyStatus) {
      copyStatus.textContent = "کپی نشد. ایمیل را انتخاب و دستی کپی کنید.";
    }
  }
});

/* ---------- mobile menu ---------- */

const menu = document.querySelector<HTMLDialogElement>("[data-menu]");
const menuOpen = document.querySelector<HTMLButtonElement>("[data-menu-open]");
const menuClose = document.querySelector<HTMLButtonElement>("[data-menu-close]");
const menuLinks = document.querySelectorAll<HTMLElement>("[data-menu-link]");

menuOpen?.addEventListener("click", () => {
  if (!menu || menu.open) return;
  menu.showModal();
  root.classList.add("menu-open");
  menuClose?.focus();
});

function closeMenu() {
  if (menu?.open) menu.close();
}

menuClose?.addEventListener("click", closeMenu);

for (const link of menuLinks) {
  link.addEventListener("click", closeMenu);
}

menu?.addEventListener("close", () => {
  root.classList.remove("menu-open");
});

const desktopQuery = window.matchMedia("(min-width: 961px)");

desktopQuery.addEventListener("change", (event) => {
  if (event.matches) closeMenu();
});

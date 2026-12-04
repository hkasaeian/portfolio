
export const siteUrl = "https://hesamkasaeian.ir";

/**
 * Astro exposes the configured `base` here (always with a trailing slash).
 * Keeping every public asset behind this helper means the exact same source
 * tree can be deployed to `/new/` for staging and to `/` for production.
 */
export const basePath = import.meta.env.BASE_URL;
export const isStaging = basePath !== "/";

export function asset(path: string): string {
  return `${basePath}${path.replace(/^\/+/, "")}`;
}

export function absoluteUrl(path: string): string {
  return new URL(asset(path), siteUrl).href;
}

export const site = {
  name: "حسام کسائیان",
  email: "info@hesamkasaeian.ir",
  github: "https://github.com/hkasaeian",
  githubLabel: "github.com/hkasaeian",
  title: "حسام کسائیان؛ زیرساخت و خودکارسازی",
  description:
    "حسام کسائیان؛ فعال در زمینه زیرساخت لینوکس، کانتینرها، خودکارسازی و نگهداری سرویس‌ها.",

  nav: [
    { label: "مهارت‌ها", href: "#skills" },
    { label: "روش کار", href: "#approach" },
    { label: "درباره من", href: "#about" },
    { label: "تماس", href: "#contact" },
  ],

  hero: {
    titleLines: ["زیرساخت خوب", "کارش را درست انجام می‌دهد"],
    lead:
      "من حسام کسائیانم و بیشتر وقتم را با سرورها، کانفیگ‌ها و ابزارهای خودکارسازی می‌گذرانم. روی راه‌اندازی و نگهداری سرویس‌ها کار می‌کنم؛ از تنظیم زیرساخت و انتشار نسخه‌های جدید گرفته تا پیدا کردن مشکلاتی که گاهی فقط در لاگ‌ها خودشان را نشان می‌دهند.",
    primaryCta: "تماس با من",
    secondaryCta: "گیت‌هاب",
  },

  skills: {
    title: "مهارت‌ها و ابزارها",
    lead:
      "ابزارهایی که در پروژه‌ها و کارهای روزمره با آن‌ها کار می‌کنم. میزان استفاده از هرکدام بسته به نیاز پروژه متفاوت است.",
    groups: [
      {
        icon: "layers",
        title: "زیرساخت و ابر",
        description: "راه‌اندازی و مدیریت محیط‌های اجرایی.",
        items: ["Linux", "Docker", "Kubernetes", "Terraform", "Ansible", "AWS"],
      },
      {
        icon: "loop",
        title: "خودکارسازی و انتشار",
        description: "خودکار کردن کارهای تکراری و فرایند انتشار.",
        items: ["Git", "GitHub Actions", "GitLab CI", "Bash", "Python", "Helm"],
      },
      {
        icon: "pulse",
        title: "پایش و پایداری",
        description: "بررسی وضعیت سرویس‌ها و پیدا کردن مشکلات.",
        items: ["Prometheus", "Grafana", "Loki", "Alertmanager", "Uptime Kuma"],
      },
      {
        icon: "nodes",
        title: "شبکه، وب و داده",
        description: "پیکربندی سرویس‌های شبکه و زیرساخت داده.",
        items: ["Nginx", "HAProxy", "DNS", "TLS", "WireGuard", "PostgreSQL", "Redis"],
      },
    ],
  },

  approach: {
    title: "روش کار",
    lead: "معمولاً برای انجام هر تغییر، سه مرحله را دنبال می‌کنم.",
    items: [
      {
        icon: "eye",
        title: "بررسی",
        body:
          "قبل از دست زدن به تنظیمات، وضعیت فعلی سرویس، لاگ‌ها و وابستگی‌های آن را بررسی می‌کنم. ترجیح می‌دهم اول دلیل مشکل را پیدا کنم و بعد سراغ راه‌حل بروم.",
      },
      {
        icon: "repeat",
        title: "خودکارسازی",
        body:
          "کارهای تکراری را تا جای ممکن با اسکریپت و ابزارهای CI/CD انجام می‌دهم. این کار هم احتمال خطای انسانی را کمتر می‌کند و هم اجرای دوباره فرایندها را ساده‌تر می‌کند.",
      },
      {
        icon: "pen",
        title: "مستندسازی",
        body:
          "تغییرات مهم را مستند می‌کنم؛ از تنظیمات انجام‌شده گرفته تا دلیل تغییر و روش بازگشت به وضعیت قبلی. مستندات باید برای کسی که بعداً با سیستم کار می‌کند قابل استفاده باشند.",
      },
    ],
  },

  about: {
    title: "درباره من",
    lead: "کمی بیشتر درباره کاری که انجام می‌دهم.",
    statement:
      "به زیرساخت‌هایی علاقه دارم که نگهداری و توسعه آن‌ها ساده و قابل پیش‌بینی باشد.",
    paragraphs: [
      "کار با سرورها را از سیستم‌های لینوکسی و اسکریپت‌های Bash شروع کردم. به‌مرور وارد دنیای Docker، Kubernetes و ابزارهای خودکارسازی شدم. این روزها بیشتر روی مدیریت زیرساخت، فرایندهای انتشار و پایش سرویس‌ها تمرکز دارم. در کارم سعی می‌کنم راه‌حل‌ها تا جای ممکن ساده، قابل فهم و قابل نگهداری باشند.",
    ],
    notes: [
      {
        label: "این روزها",
        value: "کار با Kubernetes و Terraform و بهبود سیستم‌های پایش.",
      },
      {
        label: "بیرون از ترمینال",
        value: "کتاب، موسیقی و پیاده‌روی.",
      },
      {
        label: "در کار فنی",
        value: "راه‌حل ساده، مستندات روشن و کانفیگ قابل خواندن.",
      },
    ],
  },

  contact: {
    title: "در ارتباط باشیم",
    lead:
      "برای همکاری، صحبت درباره پروژه‌های فنی یا تبادل تجربه در زمینه زیرساخت و خودکارسازی می‌توانی از طریق ایمیل با من در ارتباط باشی.",
    status: "در دسترس برای ارتباط",
    note: "پیام‌ها را از طریق ایمیل دنبال می‌کنم.",
    directNote: "مستقیم از طریق ایمیل با من در ارتباط باش.",
    copyLabel: "کپی آدرس ایمیل",
    copiedLabel: "کپی شد",
    copiedStatus: "آدرس ایمیل کپی شد.",
    emailKicker: "ایمیل",
    emailBody: "برای شروع، کافی است یک ایمیل کوتاه بفرستی.",
    emailAction: "ارسال ایمیل",
    githubKicker: "گیت‌هاب",
    githubTitle: "کدها و پروژه‌ها",
    githubAction: "مشاهده پروفایل",
    topicsKicker: "موضوع گفت‌وگو",
    topicsTitle: "درباره چه چیزی بنویسم؟",
    topics: ["همکاری", "پروژه‌های فنی", "تبادل تجربه"],
    flow: ["ایمیل بفرست", "پیام را می‌خوانم", "پاسخ می‌دهم"],
  },

  footer: {
    madeWith: "ساخته شده با 🤍",
    typography: "تایپوگرافی: تنها و وزیرمتن",
    backToTop: "بازگشت به بالا",
  },
} as const;

export type Site = typeof site;

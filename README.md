# hesamkasaeian.ir

Personal portfolio built with [Astro](https://astro.build) and Tailwind CSS.
The site is fully static and is deployed to a cPanel host.

## Requirements

- Node.js 22+ (see `.nvmrc`)
- npm 10+

## Local development

```bash
npm ci
npm run dev
```

## Quality checks

```bash
npm run check                 # Astro + TypeScript diagnostics
npm run build                 # production build (base path /)
node scripts/validate-build.mjs dist /
npm run test:e2e              # Playwright, starts `astro preview` automatically
```

The Playwright suite covers metadata/SEO, structured data, every public asset,
fonts, console errors, theme persistence, mobile navigation, the copy-email
button, responsive overflow, accessibility scaffolding, and the staging /
production indexing rules.

## Base path (`/` vs `/new/`)

The same source tree is deployed to two locations:

| Environment | URL | `SITE_BASE` |
| --- | --- | --- |
| Staging | `https://hesamkasaeian.ir/new/` | `/new/` |
| Production | `https://hesamkasaeian.ir/` | `/` |

`astro.config.mjs` reads `SITE_BASE` and passes it to Astro's `base` option.
`src/data/site.ts` exposes `asset()` and `absoluteUrl()` helpers, so public
assets, font preloads, the favicon, the portrait, and social images all resolve
correctly under either path. Staging builds also emit `noindex, nofollow`.

Build staging locally with:

```bash
SITE_BASE=/new/ npm run build
node scripts/validate-build.mjs dist /new/
```

## CI/CD

### `ci.yml` — pull requests and non-`main` branches

1. type-check the project
2. build both the `/new/` and `/` artifacts
3. validate every asset, anchor, metadata tag, and base path
4. run the Playwright suite against the production build

### `deploy.yml` — pushes to `main`

1. build both artifacts once
2. deploy the staging artifact to `/new/`
3. wait for the staging URL to become healthy
4. run the full Playwright suite against staging
5. deploy the production artifact to `/` (only if staging passed)
6. wait for the production URL to become healthy
7. run the full Playwright suite against production

A manual run (`workflow_dispatch`) can deploy `both`, `staging`, or
`production`. The `production` environment can be protected with required
reviewers in **GitHub → Settings → Environments**.

## Deployment configuration

### Required repository secrets

| Secret | Description |
| --- | --- |
| `FTP_SERVER` | FTP/SFTP host, for example `hesamkasaeian.ir` |
| `FTP_USERNAME` | cPanel FTP/SFTP username |
| `FTP_PASSWORD` | cPanel FTP/SFTP password |

### Optional repository variables

| Variable | Default | Description |
| --- | --- | --- |
| `FTP_PROTOCOL` | `ftps` | `ftps` (explicit TLS), `ftp` (plain), or `sftp` |
| `FTP_PORT` | `21` | Use `22` for SFTP |
| `FTP_REMOTE_ROOT` | `auto` | Directory that maps to `https://hesamkasaeian.ir/` |

`FTP_REMOTE_ROOT` is relative to the FTP login. With the default `auto`, the
deploy action lists the FTP root and picks `public_html` when it exists,
otherwise `.`. Set it explicitly if the document root lives somewhere unusual.

Staging is always deployed to `${FTP_REMOTE_ROOT}/new`, production to
`${FTP_REMOTE_ROOT}`.

### Deploy safety

The deploy action uses `lftp` and:

- uploads incrementally, then deletes stale files (`--delete`)
- preserves `php.ini`, `.htaccess`, `.well-known`, `cgi-bin`, and cPanel
  metadata
- prefers explicit FTPS; plain FTP is available only for hosts that do not
  support TLS

## Project structure

```text
.github/
  actions/
    build/           # type-check + build both artifacts
    deploy-ftp/      # lftp mirror to cPanel
    wait-for-url/    # health check with retries
  workflows/
    ci.yml
    deploy.yml
scripts/
  validate-build.mjs # dependency-free build validator
src/
  components/
  data/site.ts       # content + base-path helpers
  layouts/Base.astro
  pages/index.astro
  scripts/main.ts
  styles/global.css
tests/e2e/
  portfolio.spec.ts
playwright.config.ts
```

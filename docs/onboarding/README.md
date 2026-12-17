# PLM extensions onboarding guide

Set up the server, adapt it to your tenant, and build on it. Three short tracks, each with checkpoints so you know you are on the right path.

## What is this?

PLM extensions is a Node.js web server that hosts a collection of applications on top of Fusion Manage and Autodesk Platform Services (APS). The browser talks to your server, and your server talks to your tenant's REST APIs. No data is stored outside of Fusion Manage, apart from caches.

```
Browser  →  UX server (Node.js, Express)  →  Fusion Manage / APS APIs
```

All applications run in the same server and share one set of building blocks (panels, menu, login, theme). That is why adapting and extending them takes little effort.

## Choose your track

| Track | Goal | Time | Start here if you… |
|---|---|---|---|
| [1. Admin setup](1-admin-setup.md) | A running, secured, updatable server | ~45 min | install or operate the server |
| [2. Configuration](2-configuration.md) | The apps fit your tenant and users | ~1 h | want to change what the apps show, without code |
| [3. Extending](3-extending.md) | Your own app or an extended existing app | ~2–3 h | want to write code on top of the framework |

Tracks build on each other. Do track 1 first, even if you only plan to read the others.

## Five rules that save you trouble

1. **Do not edit `settings.js`.** Put your changes in `settings/custom.js` or your own settings file.
2. **Do not edit `environments/template.js`.** Copy it to `environments/<name>.js`.
3. **Protect the few tracked files you do edit** (`settings/custom.js`, `public/stylesheets/custom.css`, `public/javascripts/custom.js`) with `git update-index --skip-worktree`, so updates never collide with your changes. See [track 1](1-admin-setup.md#update-the-server-later).
4. **Do not build your own panels.** Compose the existing ones. Try them in `/studio`.
5. **Put your own apps in `views/custom`.** They appear without a route entry or a restart. See [track 3](3-extending.md).

> The apps are built for standard Fusion Manage tenants. If your tenant is standard, most apps work without any configuration.

## What you need

- Node.js (current version) and npm, and Git
- A Fusion Manage tenant where you are an administrator
- An Autodesk Platform Services account (the APIs used are free of charge)
- A code editor. For track 3, basic HTML, CSS and JavaScript knowledge
- Optional: Claude Code, for AI-assisted app development (track 3)

## Pages on your running server

Once the server runs, these pages help you learn and work:

| Page | What it offers |
|---|---|
| `/` | Landing page with all applications and their setup notes |
| `/start` | The main menu |
| `/docs` | Documentation of every application and panel, plus seven tutorials |
| `/studio` | Configure and preview panels, and copy the settings |
| `/gallery` | Every panel with a range of option profiles |
| `/monitoring` | Server status, caches, storage cleanup and updates (needs the monitoring secret) |
| `/troubleshooting` | Connection and setup diagnostics |

## Reference documentation

| Document | Content |
|---|---|
| [README](../../README.md) | Overview of all applications and administration utilities |
| [claude/CONFIGURATION.md](../../claude/CONFIGURATION.md) | The configuration model in detail |
| [claude/PANELS.md](../../claude/PANELS.md) | How panels work and are configured |
| [claude/ARCHITECTURE.md](../../claude/ARCHITECTURE.md) | How the server fits together |
| [claude/ADDING-APPLICATIONS.md](../../claude/ADDING-APPLICATIONS.md) | The seven-piece pattern for contributing a new app |
| [CONTRIBUTING.md](../../CONTRIBUTING.md) | Code style and how to verify a change |

## Hosting in the cloud

The server can also run in the cloud, deployed directly from a fork of the GitHub repository (for example on Google Cloud Run). Use [environment variables](1-admin-setup.md#use-environment-variables-instead-of-the-environment-file) instead of the environment file there. A ten minute video shows the setup: <https://youtu.be/9EtlCDzmWWE>.

## For trainers: slides and offline pages

These Markdown files are the single source for the training. You do not maintain a separate presentation.

```bash
cd docs/onboarding
npm install                # once; installs the build tools only, not needed to run the server
npm run build              # builds dist/slides/*.html and dist/html/*.html
npm run present            # opens a live slide server with the files
```

- **Slides:** every `#`, `##` and `###` heading starts a new slide. Open `dist/slides/<file>.html` in a browser and press `F` for full screen. Use the arrow keys to move, and `P` for the presenter view.
- **Offline reading:** `dist/html/index.html` opens in any browser without a server or internet connection. It contains the guide plus the repository's README, `CONTRIBUTING.md` and `claude/*.md` under "Reference". Share the `dist/html` folder as it is. The README's app screenshots make the folder large (about 50 MB). Use `npm run build:html:small` to link them to GitHub instead, which needs an internet connection to show them.
- **Live demos:** run the demo in your server (`/studio`, `/docs`, your own app) instead of showing screenshots. Slides only frame the steps.
- **Keep it short:** if a section does not fit on a slide, split it with a `###` heading in the Markdown file, which also makes the guide easier to read. `npm run check:slides` lists the slides that overflow (it needs Chrome or Edge).
- **Look and feel:** colors and fonts for slides and pages are defined once in `brand.css` (Autodesk palette; Artifakt if installed, otherwise Arial). Slide layout is in `theme.css`, the page layout in `build-html.mjs`. Do not add Artifakt font files to the repository, and add no logo before the brand team has approved its use.

After editing a file, run `npm run build` again.

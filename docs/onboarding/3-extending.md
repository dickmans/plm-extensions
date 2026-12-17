# Track 3: extending

Build your own application on the framework, and extend the existing ones, without touching shared code.

**Time:** about 2–3 hours  
**You need:** a running server (Track 1), a code editor, and basic knowledge of HTML, CSS and JavaScript. Pug and jQuery are used throughout, and both are easy to pick up from the examples.

> There is **no build step**. Edit a file, refresh the browser. Restart the server only after changing something the server loads at startup (`app.js`, `routes/`, `settings.js`, your settings file).

## What an application is

An application is three files, plus panels that you reuse:

| File | Purpose |
|---|---|
| `.pug` | The static page: header and one container per panel |
| `.js` | The logic: mounts panels, reacts to clicks |
| `.css` | Styling specific to your app |

Everything else comes from the framework: login, theme, header, menu, and the **panels** (search, BOM tree, item details, attachments, 3D viewer, and many more). A panel is a function such as `insertBOM(link)` that draws a complete, themed, working component into a container.

> **The rule: do not build your own panels.** Search, lists, details, BOMs, grids and workflow history already exist, handle selection, filtering, paging and editing, and get fixed centrally. Your app composes them.

## Where your files go

| What | Where | Protected from updates? |
|---|---|---|
| Page of your app | `views/custom/<name>.pug` | Yes. The folder is ignored by Git |
| Logic of your app | `public/javascripts/custom/<name>.js` | New files are untracked, see below |
| Styles of your app | `public/stylesheets/custom/<name>.css` | New files are untracked, see below |
| Images | `public/images/custom/` | Yes. The folder is ignored by Git |

Do **not** edit the files under `framework/`, `contents/`, `routes/` or `settings.js`.

**One-time step.** Your new `.js` and `.css` files are not ignored by Git. The update from the monitoring page refuses to run while untracked files exist. Exclude them locally, once per file pattern:

```bash
echo "public/javascripts/custom/my-*" >> .git/info/exclude
echo "public/stylesheets/custom/my-*"  >> .git/info/exclude
```

Then name all your own files with a `my-` prefix (for example `my-orders`). `.git/info/exclude` works like `.gitignore` but stays on your machine.

## Tutorial: your first app in 5 minutes

Use the **hot deployment** feature: an app appears as soon as its `.pug` file exists. No route entry, no settings, no restart.

**1. Copy the template files**

| From | To |
|---|---|
| `views/tutorial/1-template.pug` | `views/custom/my-orders.pug` |
| `public/javascripts/tutorial/1-template.js` | `public/javascripts/custom/my-orders.js` |
| `public/stylesheets/tutorial/1-template.css` | `public/stylesheets/custom/my-orders.css` |

### Edit the page and open it

**2. Point the page to your files.** In `my-orders.pug`:

- Replace `myapp` with `my-orders` in the two lines under `block head`.
- Delete the two lines `script.` and `config = !{JSON.stringify(config)};`. The layout already provides `config`, and the copy in the template fails for apps that have no settings block.
- Add a title as the first line:

```pug
//- title: My orders
extends ../framework/layout
```

**3. Open it:** `http://localhost:8080/my-orders`

> **Checkpoint:** you see the standard header and a panel with your outstanding workflow tasks. The page appeared without a restart.

The app name must be lowercase letters, digits and hyphens, starting with a letter. A custom app is enabled automatically. You can still turn it off with `servicesEnabled : { 'my-orders' : false }` in your settings file.

## Step by step: the built-in tutorials

The running server has seven short tutorials at **`/docs`** (section Tutorials). Each one adds a single idea to the same app. Work through them in order, or use them as demo steps in a live session:

| # | You learn |
|---|---|
| 1 | Create a new app from the template files |
| 2 | Adjust a panel with parameters |
| 3 | Show multiple panels on one page |
| 4 | Add a header toggle that shows and hides a panel |
| 5 | Show item details and attachments |
| 6 | Build a context app that opens on a given item |
| 7 | Link the viewer and the BOM tree |

The matching example files are in `views/tutorial`, `public/javascripts/tutorial` and `public/stylesheets/tutorial`.

## How the code looks

Most app scripts are short. This is the typical shape:

```js
$(document).ready(function() {

    // Panels are mounted into containers whose id matches the panel
    insertMOW({
        headerLabel  : 'Your change responsibility',
        size         : 'xs',
        workspacesIn : ['82', '83', '84']
    });

    // Context app: opened on an item, e.g. /my-orders?wsId=57&dmsId=1234
    if(!isBlank(dmsId)) {
        let link = '/api/v3/workspaces/' + wsId + '/items/' + dmsId;
        insertBOM(link, { bomViewName : 'Details', depth : 10 });
        insertDetails(link);
        insertAttachments(link);
    }

});
```

Things you can use without importing anything (all are globals):

| Global | Content |
|---|---|
| `wsId`, `dmsId`, `descriptor`, `number` | The item the app was opened on (from the URL) |
| `urlParameters` | All URL parameters |
| `config` | The settings block of your app (see below) |
| `common` | Shared settings such as `common.workspaceIds` |
| `userAccount` | The signed-in user, including groups |
| `isBlank(value)` | True for `undefined`, `null` and `''` |

In the `.pug` file, every panel needs a container. Give it the panel's default id, for example `#bom`, `#details`, `#search`, or set `id` in the panel's parameters.

## Choose and configure panels

1. Open **`/studio`** and browse the panel types. Each has a description and a usage hint.
2. Set the options and click **Run** to preview with your data.
3. Copy the generated JSON into your app as the panel's parameters.

The catalog is declared in `public/javascripts/framework/registry.js`, and `claude/PANELS.md` explains how options are resolved. `/gallery` shows every panel with typical option sets.

**React to what happens in a panel** with callback options, for example `onClickItem(elemClicked)`, `afterCompletion(id)` and `afterSave(id)`. Panels also have hooks you can redefine in your own script without touching shared code: `insertBOMDone(id)` runs when the panel shell is drawn, `insertBOMDataDone(id, data)` when its data is loaded.

## Give your app settings

Static options belong in settings, so admins can change them without touching code. The server injects the settings block whose key matches your app name as the global `config`.

```js
// settings/custom.js (or your own settings file)
exports.applications = {
    'my-orders' : {
        workspaceId : 57,
        panels : { insertBOM : { bomViewName : 'Details', depth : 10 } }
    }
};
```

```js
// my-orders.js
insertBOM(link, config.panels.insertBOM);
```

### Check that your settings arrive

Restart the server after changing the settings file. Verify with `console.log(config)` in your script, and set `debugMode : true` in your environment file to see every panel's resolved settings.

> **Always define the block if your script uses `config`**, even an empty one (`'my-orders' : {}`). Without a block, `config` does not contain your settings, and any code reading `config.panels` fails. The tutorial app above does not use `config`, so it works without one.

Rules of thumb:

- Reference fields by **field ID** (`'NUMBER'`), not by display name.
- Use `null` for "decide at runtime" and add the fallback in code, for example `config.workspaceId || common.workspaceIds.items`.
- Do not hard-code tenant values in your script. They belong in the settings file.

## Extend an existing application

You do not have to copy an app to change it. Each standard app has two empty override files, loaded after the app's own files:

- `public/javascripts/custom/<app>.js`
- `public/stylesheets/custom/<app>.css`

Use them to restyle an app, redefine a panel hook, or react to events. For changes that apply to **all** apps, use `public/javascripts/custom.js` and `public/stylesheets/custom.css` (Track 2). In `custom.js` you can also override `beforeApplicationStart()`. It runs before an app starts and can adjust `config` on demand.

Prefer settings (Track 2) wherever they are enough. Use code only for what settings cannot do.

## Code style

Match the code around you. In short:

- Plain top-level `function` declarations. No classes, no modules, no build tools.
- jQuery for DOM and requests (`$.get`, `$.post`).
- Aligned assignments, and objects written as `key : value`.
- Names: `elemXxx` for DOM elements, `params` for options passed in, `link` for the API link of an item.

The full list is in `CONTRIBUTING.md`.

## Verify your work

There is no automated test suite, because apps are thin clients over a live tenant. Check manually:

| Tool | Use it for |
|---|---|
| Browser console | Errors in your script |
| `debugMode : true` | The resolved settings of every panel |
| `/studio` | Reproduce a panel problem in isolation |
| Server terminal | Requests to your tenant and their errors |
| `?theme=light` and `?theme=dark` | Check your CSS in both themes |
| Monitoring page | Clear the request caches if data looks stale rather than wrong |

## Register an app explicitly (only when needed)

Hot deployment is enough for most apps. Register an app explicitly in `routes/landing.js` only if you need to control the order of routes or want to prepare a contribution to the shared codebase. The file has a block "CUSTOM APPLICATIONS (EXPLICIT)" for this:

```js
router.get('/my-orders', async function(req, res, next) { launch('custom/my-orders', 'my-orders', 'My orders', req, res, next); });
```

`routes/landing.js` is a tracked file. Editing it needs the same `skip-worktree` protection as your custom files (Track 1), and an explicit route overrides a hot-deployed app with the same name. Restart the server afterwards.

To add an app to the shared codebase (for example as a pull request), follow the seven-piece pattern in `claude/ADDING-APPLICATIONS.md`. It adds the settings default and the enable flag in `settings.js`, which tenant-specific apps should not do.

## Optional: build with Claude Code

If you use Claude Code, the repository includes skills that follow these patterns: `appdev-1-create` scaffolds a new app and `appdev-2-coding` builds its features using the panel library. Describe the app (title, who uses it, which panels), and review the result as you would a colleague's change.

> These skills scaffold apps in the `dev` folders and register them in `routes/landing.js` and `settings.js`. That suits contributions to the framework. For an app of your own, ask for the hot-deployment approach from this track instead.

Everything in this track still applies: check the result in the browser, in both themes, and against your tenant.

## Checklist

- [ ] My files are named with the `my-` prefix and excluded locally from Git
- [ ] My first app opens at its URL without a server restart
- [ ] I worked through at least tutorials 1–4 in `/docs`
- [ ] I picked a panel in `/studio` and used its settings in my app
- [ ] My app reads its options from `config`, not from hard-coded values
- [ ] I checked my app in the light and dark theme, and the console shows no errors

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| 404 for my app | The `.pug` file name does not match the URL, or has capital letters or underscores |
| Page loads without my script or style | The file names in `block head` do not match the files in `custom/` |
| A panel stays empty | The container's id does not match the panel's id. Set `id` in the panel parameters |
| `config` is empty or has unexpected content | There is no block named like your app under `exports.applications`. Add one (even `{}`) and restart |
| Console error `Unexpected token ';'` on a copied template | Delete the `script.` / `config = ...` lines from your `.pug` file (see tutorial step 2) |
| Monitoring update refuses to run | New files are untracked. Add the `.git/info/exclude` lines from above |
| An option has no effect | It is not available for that panel type. Check `/studio`, and enable `debugMode` |

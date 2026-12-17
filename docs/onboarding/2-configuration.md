# Track 2: configuration

Adapt the applications to your tenant and your users without touching the code.

**Time:** about 1 hour  
**You need:** a running server (Track 1) and a text editor.

> The apps are built for standard Fusion Manage tenants. If your tenant is standard, **most apps work without any configuration**. Start the server, try the apps, and only change what does not fit. Every setting you do not override keeps its default, and updates keep improving those defaults for you.

## The one rule: never edit settings.js

`settings.js` holds the default configuration of every application. It changes with every release. Put **only your changes** into your own settings file instead:

- `settings/custom.js` is the file every environment uses by default. Edit it directly (Track 1 explains how to protect it from updates).
- Or copy it to `settings/<name>.js` and reference it with `exports.settings` in your environment file (one file per tenant).

At startup, the server merges your file on top of `settings.js`. Your file only needs the settings you change, with the full path to them preserved.

```js
// settings/custom.js
exports.applications = {
    portal : {
        panels : {
            insertSearch : { limit : 25 }   // one option, everything else stays default
        }
    }
};
```

Changes apply after a **server restart**.

## How to find the setting to change

1. Find the application's block in `settings.js` (`exports.applications.<app>`). Its name is the last part of the app's URL.
2. Copy the setting you want to change, **with its parents**, into your settings file.
3. Change the value, restart, check.

`settings/custom.js` already contains the empty skeleton with the commonly used top-level blocks. Keep them, and add your settings inside.

## What is merged, and what is not

Only five top-level blocks are merged: `common`, `applications`, `menu`, `server` and `chrome`. Other exports in your file are ignored.

- **Values and nested objects:** your value replaces the default, key by key.
- **Arrays of text** (for example `['TITLE', 'STATUS']`): replace the default entirely.
- **Arrays of objects:** if your array has a **different length** than the default, it replaces the default. If it has the **same length**, entries are merged one by one, which often surprises people.

> **Rule of thumb:** when you override an array of objects, always provide the complete array.

## Adapt the workspace IDs

The most common change for a new tenant. Every app looks up its workspaces in `common.workspaceIds`. Correct the IDs there once, and all apps follow:

```js
exports.common = {
    workspaceIds : {
        items    : 57,
        products : 95
        // list only what differs from the default
    }
};
```

Find a workspace ID in Fusion Manage in the address bar when you open the workspace (`...workspaceId=57`) or in the workspace settings. Leave out workspaces that do not exist in your tenant.

## Turn applications on and off

`server.servicesEnabled` has one switch per application. A disabled application returns a 404 page, and its tile disappears from the main menu automatically.

```js
exports.server = {
    landingPage     : '/portal',                 // page opened at the server's root URL
    servicesEnabled : { 'outstanding-work' : false }
};
```

## Adjust the panels of an application

Applications are built from reusable **panels** (BOM tree, item details, attachments, search, and so on). Each panel has options that control what it shows and how it behaves. They sit under `panels` in the application's block, and the key is the panel's name.

```js
exports.applications = {
    portal : {
        panels : {
            insertBOM     : { bomViewName : 'Details', depth : 10 },
            insertDetails : { expandSections : ['Basic'], editable : true }
        }
    }
};
```

Only applications with a `panels` block in `settings.js` can be adjusted this way.

**Do not guess the options. Use /studio.** See the next section.

## Find the right options with /studio

`/studio` is the Panel Configuration Studio. It lists every panel type, shows its options with descriptions, and previews the result against your tenant.

1. Open `http://localhost:8080/studio` and sign in.
2. Pick a **panel type** from the list on the left.
3. Set the options in the middle column. The search box filters long lists.
4. Click **Run** to see the panel with live data from your tenant.
5. Copy the **JSON** from the right column (button at its bottom) into your settings file under `panels.<panel name>`.
6. Restart the server and open the application.

Related pages on the running server:

| Page | Use it to |
|---|---|
| `/studio` | Build and preview panel settings |
| `/gallery` | See every panel with a range of option profiles |
| `/docs` | Read one worked page per panel and application |

If something does not take effect, set `debugMode : true` in your environment file. Every panel then logs its fully resolved settings to the browser console.

## Adjust the viewer features of an application

The 3D viewer toolbar can be tailored per application. Defaults for all applications live in `common.viewer.standardFeatures`. An application can override them with its own `viewerFeatures`, listing **only the features you want to change**:

```js
exports.applications = {
    portal : {
        viewerFeatures : {
            contextMenu : false,   // hide the viewer's right-click menu
            measure     : false,   // hide the measure tool
            explodedView : true    // show the explode slider
        }
    }
};
```

Features include `measure`, `section`, `explodedView`, `modelBrowser`, `properties`, `settings`, `fullscreen`, `markup`, `hide`, `ghosting`, `highlight`, `single`, `fitToView`, `reset`, `views`, `boundingBox` and `selectFile`. See `common.viewer.standardFeatures` in `settings.js` for the full, current list.

### Bounding box mode

With `boundingBox : true` the viewer shows a toggle button. While it is on, selecting geometry highlights all components inside the bounding box of the selection in yellow, ghosts all others, and tags the highlighted components with their part numbers. If nothing is selected when you enable the button, the next click on a component applies it. Afterwards the viewer calls `onViewerBoundingBoxDone(viewerInstance, partNumbers, selectedPartNumber)`, which applications can override. `partNumbers` holds every part number in the box including the selected one. Components count as inside when their box overlaps the selection's box; set `common.viewer.boundingBoxMatch : 'contained'` to require full containment.

### Limit a feature to certain groups

Instead of `true`, provide a list of Fusion Manage group names. Only members of these groups see the feature:

```js
viewerFeatures : { markup : ['Design Engineers', 'Reviewers'] }
```

The same works for `applicationFeatures`, which switch features of an application on or off.

To change a viewer default for **all** applications, override it under `common.viewer.standardFeatures`. The same block also controls viewer behavior such as background color and lighting.

## Adjust the main menu

The main menu (also available at `/start`) is defined in `exports.menu` as **columns**, each containing **categories**, each containing **commands**:

```js
{
    label      : 'Business Applications',   // category
    adminsOnly : false,
    commands   : [{
        icon     : 'icon-3d',
        title    : 'Portal',
        subtitle : 'Quick access to all product data',
        url      : '/portal'
    }]
}
```

**Hide an application:** turn it off in `server.servicesEnabled`. Its tile disappears. This is the simplest and most robust approach.

**Add, remove or reorder commands:** override the menu in your settings file. Because the menu is a list of lists, follow the merge rules above:

- Provide the **complete column** you change, with all of its categories and commands.
- Columns are matched by position. A column you do not mention keeps its default.
- If your column has a different number of categories than the default, it replaces the default column. With the same number, categories are merged one by one.

> Menu commands must point to an application of this server (a path like `/portal` or `/dashboard?wsId=82`). The server hides commands whose application is not enabled, and that also removes commands with a full external URL.

Use `adminsOnly : true` on a category to show it only to administrators.

## Add your own styling and code

Two files are loaded on **every page**. They are delivered empty so that your edits never collide with updates:

| File | Loaded | Use it for |
|---|---|---|
| `public/stylesheets/custom.css` | After all standard styles | Colors, logo, spacing, hiding elements |
| `public/javascripts/custom.js` | After the shared framework scripts | Small behavior changes, redefining hooks, extra helpers |

Example for `custom.css`: change the header color and logo.

```css
#header.dark,
#header.dark #header-toolbar {
    background : #0b3d5c;
}
#header.dark #header-logo {
    background-image : url(/images/custom/logo.png);
    background-size  : 42px;
}
```

Put images in `public/images/custom/`. This folder is ignored by Git, so your images survive updates.

### Tips for the two custom files

- Inspect the element in your browser's developer tools to find the selector, then override it here. Do not edit the standard stylesheets.
- Reload the page after a change. No restart is needed for these two files, but your browser may cache them, so use a hard refresh.
- Your edits to these two files must be protected with `skip-worktree` (Track 1).
- Keep `custom.js` small. If you need a new page or app, use Track 3 instead.

## Chrome extension menu entries and buttons

The Chrome extension shows what the `chrome` block of your settings defines. It has two parts.

**Commands** add entries to the Fusion Manage main menu:

```js
{ id : 'monitoring', url : '/monitoring', label : 'UX Server Monitoring', icon : 'zmdi-view-dashboard', order : 110 }
```

### Buttons and rules

**Buttons** add a button to the header of items in the listed workspaces:

```js
{ id : 'compare', url : '/compare?compareWith=self&', label : 'Compare', icon : 'zmdi-compare', workspaces : ['items'] }
```

- `workspaces` uses the **names** from `common.workspaceIds` (`items`, `changeOrders`, and so on), so correct the workspace IDs first.
- `id` must be unique. `icon` is a Material Design Iconic Font name (`zmdi-...`). `order` sorts the menu entries.
- `chrome.commands` and `chrome.buttons` are arrays of objects. **Provide the complete array** when you override one, or the merge rules above can mix old and new entries.

To remove a single button, copy the complete default list into your settings file without it. Restart the server, then refresh the Fusion Manage page.

Installation and the server URL are covered in [Track 1](1-admin-setup.md#chrome-extension).

## Change a single setting without a file (advanced)

Any setting can also be overridden by an environment variable that starts with `settings_`, with the path separated by underscores. This helps in cloud deployments where you cannot edit files:

```bash
settings_server_landingPage=/portal npm start mytenant
```

Limits: keys that contain an underscore cannot be addressed, and values arrive as text (so `true` becomes the string `"true"`). For anything beyond simple values, use your settings file.

## Checklist

- [ ] I know that `settings.js` stays untouched
- [ ] My changes are in `settings/custom.js` (or my own settings file) and contain only what I changed
- [ ] `common.workspaceIds` matches my tenant
- [ ] Unused applications are turned off in `server.servicesEnabled`
- [ ] I built at least one panel configuration in `/studio` and pasted it into my settings
- [ ] I changed one viewer feature and one menu entry, and saw the result after a restart
- [ ] `custom.css` and `custom.js` are protected with `skip-worktree`

**Next:** [Track 3: extending](3-extending.md)

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| My change has no effect | Restart the server. Check that the setting sits under the same path as in `settings.js` |
| Only part of my array override applies | Same-length arrays of objects are merged. Provide the complete array |
| A panel option is ignored | The option is not available for that panel type. Check `/studio` |
| An application's menu tile is missing | The application is disabled in `server.servicesEnabled`, or the command's URL is external |
| Everything looks unstyled after a CSS change | A syntax error in `custom.css`. Check the browser's developer tools |
| Chrome buttons do not appear | Refresh the Fusion Manage page. Check the workspace names in `workspaces` and the server URL in the extension |

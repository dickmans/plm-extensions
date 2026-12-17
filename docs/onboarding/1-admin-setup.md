# Track 1: Admin setup

Get the server running against your own Fusion Manage tenant, keep it secure, and keep it up to date.

**Time:** about 45 minutes  
**You need:** Node.js (current version, from [nodejs.org](https://nodejs.org/en/download/current)) and npm, Git, a Fusion Manage tenant where you are an administrator, and an Autodesk Platform Services (APS) account. The optional BOM cache requires Node 22.13 or later.

> The apps are built for standard Fusion Manage tenants. If your tenant follows the standard setup, you can start the server and use most apps **without changing any settings**. Configuration (Track 2) is only needed to adapt to your own workspaces, fields and processes.

## What you will have at the end

- The server running on your machine and reachable at `http://localhost:8080`
- A successful login to your tenant
- A protected monitoring page
- A clear way to run more tenants, and to update the server later without losing your changes
- Optional: a Secure Service Account (SSA) for apps that need no login

## Step 1: get the code

```bash
git clone https://github.com/dickmans/plm-extensions.git
cd plm-extensions
npm install
```

Use `git clone`, not the "Download ZIP" button. A ZIP download has no Git history, so you cannot update it later with `git pull` or from the monitoring page.

## Step 2: create your APS application

The server logs users in to Fusion Manage with an APS application that you own.

1. Sign in at [aps.autodesk.com](https://aps.autodesk.com) and create an application.
2. Select the application type **Desktop, Mobile, Single-Page App** (login uses PKCE, so no client secret is needed).
3. Set the callback URL to `http://localhost:8080/callback`.
4. Copy the **Client ID**.
5. In Fusion Manage, open **General Settings** and **whitelist the Client ID** of your application. Without this, login fails.

> **Checkpoint:** you have a Client ID, a callback URL that ends in `/callback`, and the Client ID is whitelisted in your tenant.

## Step 3: create your environment file

All connection settings live in an **environment file**. Do not edit the `environment.js` in the root folder. Create your own file in `/environments` instead, so that it never collides with updates from GitHub (see [Update the server later](#update-the-server-later)).

```bash
cp environments/template.js environments/mytenant.js
```

Edit `environments/mytenant.js`:

| Setting | Value |
|---|---|
| `tenant` | Your tenant name, without `.autodeskplm360.net` |
| `clientId` | The Client ID of your APS application |
| `redirectUri` | The callback URL of your APS application. It must match **exactly** |
| `settings` | Name of your settings file in `/settings`. Keep `custom.js` for now |
| `defaultTheme` | `dark`, `light`, `black`, `fusion` or `blue` |
| `enableCache` | `true` keeps server-side caching on (recommended) |

> Seeing `400 - Invalid redirect_uri` on login? The `redirectUri` and the callback URL of your APS application differ. Check for typos, `http` vs. `https`, ports and trailing slashes.

## Step 4: start the server

```bash
npm start mytenant
```

The name is the file name in `/environments`, with or without `.js`. Without a name, the server uses `environment.js` from the root folder.

Open `http://localhost:8080`. The landing page lists all applications. Open any application and sign in with your Fusion Manage account.

> **Checkpoint:** the landing page loads, you can sign in, and an application such as the Workspace Navigator shows data from your tenant.

**Two things to check on a new tenant** (details in [Track 2](2-configuration.md#adapt-the-workspace-ids)):

- **Workspace IDs.** The apps look up workspaces by ID in `common.workspaceIds` (the top of `settings/custom.js`). The defaults match a standard tenant. Correct the numbers that differ, and leave out workspaces that do not exist.
- **BOM view `Tree Navigator`.** The apps expect a BOM view with this name in the Items workspace, containing only **Descriptor, Number and Quantity**. New tenants include it. Create it if it is missing, or BOM trees stay empty.

## Protect the monitoring page

The monitoring page at `/monitoring` shows sessions, memory, logs, caches and settings, and it can update and restart the server. It is **locked until you define a secret.**

In your environment file, set:

```js
exports.monitoringSecret = 'a-long-random-value-of-your-choice';
```

Access then requires **all three** of the following:

1. A valid Fusion Manage login
2. Membership in the **Administration [SYSTEM]** group of your tenant
3. The monitoring secret, which you enter once per browser session

If `monitoringSecret` is blank, the page stays locked for everyone. Use a different, long secret for every server, and never commit it.

> **Checkpoint:** open `/monitoring`, enter the secret, and see the server dashboard.

## Use environment variables instead of the environment file

Use environment variables when you run the server in the cloud, in a container, or anywhere editing a file is awkward. An environment variable always **overrides** the matching setting in the environment file.

| Variable | Overrides |
|---|---|
| `TENANT` | `tenant` |
| `CLIENT_ID` | `clientId` |
| `REDIRECT_URI` | `redirectUri` |
| `SETTINGS` | `settings` |
| `DEFAULT_THEME` | `defaultTheme` |
| `ENABLE_CACHE` | `enableCache` |
| `DEBUG_MODE` | `debugMode` |
| `FUSION_CONNECTED` | `fusionConnected` |
| `ADMIN_CLIENT_ID`, `ADMIN_CLIENT_SECRET` | `adminClientId`, `adminClientSecret` |
| `MONITORING_SECRET` | `monitoringSecret` |
| `SSA_ACCOUNT_ID`, `SSA_KEY_ID`, `SSA_PRIVATE_KEY` | `ssaAccountId`, `ssaKeyId`, `ssaPrivateKey` |
| `VAULT_GATEWAY`, `VAULT_NAME`, `VAULT_VIEWER` | `vaultGateway`, `vaultName`, `vaultViewer` |
| `PORT`, `PROTOCOL` | Port and protocol (otherwise taken from `redirectUri`) |

### Example and secrets

```bash
TENANT=mytenant CLIENT_ID=abc123 REDIRECT_URI=http://localhost:8080/callback \
MONITORING_SECRET=change-me npm start
```

Keep secrets in your hosting platform's secret store, not in files in the repository.

## Use a Secure Service Account (SSA)

By default, every user signs in to Fusion Manage. With an SSA, an application can run **without a login**. The SSA account then defines what the application can see and do, so give it only the permissions the application needs.

### SSA prerequisites and server settings

- An APS application **with a client secret** (a different one from the application in Step 2), set as `adminClientId` and `adminClientSecret`
- An SSA account and its key, created by following the Postman collection linked in `environments/template.js`

Configure the server in your environment file (or with the matching environment variables):

```js
exports.adminClientId     = '<client ID of the application with a secret>';
exports.adminClientSecret = '<its client secret>';
exports.ssaAccountId      = '<ssa_id from setup step 2 of the collection>';
exports.ssaKeyId          = '<keyId from setup step 3>';
exports.ssaPrivateKey     = '-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----\n';
```

The private key must be a single line with `\n` for line breaks.

### Enable the SSA per application

Set it in your settings file:

```js
exports.applications = {
    portal : { useSSA : true }   // use the settings key of your application
};
```

Only the applications that set `useSSA = true` skip the login. All others still ask for one.

> **Security:** anyone who can open an SSA-enabled application gets the SSA account's permissions. Do not expose such an application to the internet without additional protection. Keep the admin client secret and SSA key out of Git.

Related: the admin client also enables `runAs`, which runs an application in the context of a defined user without a login, and the advanced admin apps (Outstanding Work Report and User Settings Manager). Define it only where needed.

## Run several tenants with one codebase

You do not need a copy of the server per tenant. Use one environment file per tenant, and optionally one settings file per tenant.

```
environments/
  template.js      ← tracked in Git (starting file)
  tenant-a.js      ← yours, not tracked
  tenant-b.js      ← yours, not tracked
settings/
  custom.js        ← tracked in Git (starting file, default for new environments)
  tenant-a.js      ← yours, not tracked
```

### Set up another tenant

1. Copy `environments/template.js` to `environments/tenant-b.js` and fill in its tenant and Client ID.
2. Give each environment its own `redirectUri`, with a **different port** if both run at the same time, for example `http://localhost:8081/callback`. Add this URL to the callback URLs of the matching APS application.
3. Choose which settings the environment uses with `exports.settings`:
   - **Shared settings:** point several environments to the same file, for example `exports.settings = 'shared.js';`
   - **Individual settings:** copy `settings/custom.js` to `settings/tenant-b.js` and set `exports.settings = 'tenant-b.js';`
4. Start each one by name:

```bash
npm start tenant-a
npm start tenant-b
```

The files in `/environments` and `/settings` are ignored by Git, except `template.js` and `custom.js`. That is why your tenant files survive updates.

## Update the server later

Git keeps your own files out of updates in two ways. Know which of your files fall into which group.

| Your file | How it is protected |
|---|---|
| `environments/<name>.js` | Ignored by Git. **Copy** `environments/template.js` and never edit the template |
| `settings/<name>.js` | Ignored by Git |
| `settings/custom.js` | Tracked, **meant to be edited** (see below) |
| `public/stylesheets/custom.css` | Tracked, delivered empty, **meant to be edited** (see below) |
| `public/javascripts/custom.js` | Tracked, delivered empty, **meant to be edited** (see below) |

Never edit anything else, and never edit `settings.js` (see Track 2). Do not use the root `environment.js` for your connection settings.

### Protect your edits to the three tracked files (once)

Edits to a tracked file make the working tree "dirty". The update from the monitoring page refuses to run on a dirty tree, and `git pull` fails if an update changes the same file. Tell Git to leave your edits alone:

```bash
git update-index --skip-worktree settings/custom.js public/stylesheets/custom.css public/javascripts/custom.js
```

Now you can edit these files freely, and updates do not touch them. Run this once per clone.

If an update ever changes one of these files itself, Git reports a conflict. In that case, undo the protection, merge by hand, and protect again:

```bash
git update-index --no-skip-worktree settings/custom.js
git stash && git pull && git stash pop
git update-index --skip-worktree settings/custom.js
```

### Run the update

**Option A: from the command line**

```bash
git pull
npm install        # only if package.json changed
npm start mytenant
```

**Option B: from the monitoring page**

The monitoring page compares your version with the latest on GitHub, pulls the update and restarts the server. It refuses to update if the working tree has uncommitted changes, and it lists the files that are in the way.

After an update, check the release notes for new or changed settings. Copy any setting you want to change from `settings.js` into your settings file, and leave the rest alone.

## Image cache and storage cleanup

The server stores files it fetches or generates locally, so they do not have to be requested again.

| Folder | Content |
|---|---|
| `storage/images` | Image cache: images downloaded from Fusion Manage |
| `storage/downloads`, `storage/exports`, `storage/excel-export` | Generated downloads and exports |
| `storage/uploads`, `storage/imports` | Temporary files from uploads and imports |

These folders can only grow, so clean them up from time to time. You have two options:

- **Directly:** delete the files in the folder. They are re-created when needed.
- **From the monitoring page:** open the storage section to see the size per folder, then run a cleanup by folder, by age (older than _n_ days), or down to a maximum total size. The cleanup starts as a dry run so you can review what it would delete.

## Request caches

Applications can cache the responses of requests that rarely change, such as workspace definitions, so they load faster.

- **Personal cache:** each user session has its own cache. Nothing is shared between users.
- **Group cache:** if a panel has the `sharedCache` setting with the name of a Fusion Manage group (for example `'Employees'`), the members of this group share one cache. The first user fills it and everyone else benefits. A user who is not in the group falls back to the personal cache.
- **Global switch:** `enableCache` in the environment file (or `ENABLE_CACHE`) turns request caching on or off for the whole server.

Request caches live in memory, so **a server restart clears them all**. You can also clear them without a restart: open the monitoring page and clear the personal and group caches. The same page shows how much memory they use.

## BOM cache (optional)

The BOM cache keeps the multi-level BOMs of your top-level items in a local database and refreshes it on a schedule, so apps like the Impact Analysis can answer where-used questions fast. It is off by default. It needs the admin client and either an SSA or a `runAs` user. See `exports.bomCache` in `environments/template.js` and the page at `/docs/bom-cache`.

## Chrome extension

The optional Chrome extension adds buttons for the UX apps to the standard Fusion Manage user interface. It works in Chrome and Edge, and must be installed on each client.

**Install**

1. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
2. Choose **Load unpacked** and select the `/chrome` folder of this repository.

**Allow your server**

Open `chrome/manifest.json` and add your server's address to `host_permissions`, for example `"https://ux.mycompany.com/*"`. The list ships with `http://localhost:8080/*`, which is enough for a local test. Reload the extension on the extensions page afterwards.

> `manifest.json` is a tracked file. If you edit it, protect it like your custom files (see [Update the server later](#update-the-server-later)), or copy the `/chrome` folder to a place outside the repository and load it from there.

**Point the extension to your server**

1. Click the extension icon in the browser toolbar.
2. Enter the **UX Server URL** (default `http://localhost:8080`) and save.
3. Refresh the Fusion Manage page. The new URL only applies after a refresh.

**Choose what it shows**

The menu entries and item buttons come from the `chrome` section of the settings. You override them in your settings file. See [Track 2: configuration](2-configuration.md#chrome-extension-menu-entries-and-buttons).

## Checklist

- [ ] APS application created, callback URL matches `redirectUri`, Client ID whitelisted in the tenant
- [ ] Workspace IDs reviewed, BOM view `Tree Navigator` exists
- [ ] `environments/<name>.js` created, root `environment.js` untouched
- [ ] Login works, apps show data from your tenant
- [ ] `monitoringSecret` set and monitoring page unlocked
- [ ] SSA configured, if needed, and `useSSA` set only where intended
- [ ] `skip-worktree` set for `settings/custom.js` and the two custom files in `/public`
- [ ] Update path tested (`git pull` or monitoring page)
- [ ] Cleanup and cache clearing tried once on the monitoring page

**Next:** [Track 2: configuration](2-configuration.md)

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| `400 - Invalid redirect_uri` | `redirectUri` differs from the APS callback URL. Make them identical |
| Login is rejected by the tenant | The Client ID is not whitelisted in the tenant's General Settings |
| BOM panels stay empty | The `Tree Navigator` BOM view is missing in the Items workspace |
| Server says the environment file could not be found | The name after `npm start` does not match a file in `/environments` |
| Port already in use | Another instance uses the port. Change the port in `redirectUri` or stop the other one |
| `/monitoring` says no secret is configured | Set `monitoringSecret` or `MONITORING_SECRET` and restart |
| `/monitoring` says Administration [SYSTEM] is required | Your Fusion Manage user must be in that group |
| Update from the monitoring page is refused | Tracked files have local changes. Run the `skip-worktree` command from [Update the server later](#update-the-server-later) for your custom files, and undo edits to any other tracked file |
| Setting changes have no effect | Settings are read at startup. Restart the server |

/* ------------------------------------------------------------------------------
    Agent refreshing the BOM cache (lib/bom-cache.js) once a day.

    It runs inside the server process, started from bin/www once the server is
    listening. It is controlled by the setting exports.bomCache in the selected
    environment file (see environment.js for the available settings) and does
    nothing unless bomCache.enabled is true.

    PROCESS
      1. Authenticate with the Secure Service Account (SSA) of the environment file
      2. Search the top level items (i.e. end items) as defined in the settings
      3. Retrieve the multi level BOM of each of them using the BOM view defined
         in the settings and flatten it into the BOM parts list (same format as
         used by the /bom endpoint with getBOMPartsList=true)
      4. Store the BOMs in a new generation of the cache and activate it. If a BOM
         cannot be retrieved, the one of the previous generation is kept.
   ------------------------------------------------------------------------------ */

const axios  = require('axios');
const jwt    = require('jsonwebtoken');
const bomCache = require('./bom-cache');

const URL_TOKEN = 'https://developer.api.autodesk.com/authentication/v2/token';
const DAY_MS    = 24 * 60 * 60 * 1000;

const defaults = {
    enabled        : false,
    refreshTimes   : ['02:00'],
    refreshOnStart : true,
    fileName       : '',
    workspaceId    : '',
    runAs          : '',
    fieldIdItem    : '',
    fieldIdCacheDate : '',
    filter         : [],
    filterLogic    : 'AND',
    filterSkipUpdate : [],
    filterSkipLogic  : 'OR',
    expirationDays : 0,
    latestOnly     : false,
    releasedOnly   : false,
    workingOnly    : false,
    bomViewName    : '',
    bomFields      : [],
    detailsFields  : [],
    revisionBias   : 'release',
    depth          : 20,
    concurrency    : 3,
    maxRoots       : 0
};

let app        = null;
let settings   = null;
let cache      = null;
let timer      = null;
let running    = false;
let token      = { value : '', expires : 0 };
let progress   = { done : 0, total : 0, failed : 0, skipped : 0, kept : 0, excluded : 0, carriedOver : 0, dateFailed : 0 };
let viewInfos  = {};           // BOM view and its fields per workspace
let settingsChanged = false;   // the cached data was built with a different fieldIdItem than the one defined now
let state      = 'disabled';   // disabled (not enabled in the environment file), stopped (by an administrator), active
let nextRun    = null;
let run        = { kind : 'refresh', startedAt : 0, processStart : 0, lastLog : 0 };   // timing of the current or last process
let cancelRequested = false;



/* ------------------------------------------------------------------------------
    START / STOP
   ------------------------------------------------------------------------------ */
function normalize(bomCacheSettings) {

    // Settings of the environment file with defaults. The former setting refreshTime (single time) is still accepted.

    let result = Object.assign({}, defaults, bomCacheSettings || {});

    if(!bomCacheSettings || !Array.isArray(bomCacheSettings.refreshTimes)) {
        result.refreshTimes = (bomCacheSettings && bomCacheSettings.refreshTime) ? [bomCacheSettings.refreshTime] : defaults.refreshTimes.slice();
    }

    result.refreshTimes = result.refreshTimes.filter(function(time) { return /^\d{1,2}:\d{2}$/.test(String(time)); });

    if(result.refreshTimes.length === 0) result.refreshTimes = defaults.refreshTimes.slice();

    return result;

}
function start(expressApp, options) {

    app = expressApp;

    let environment = (options && options.environment) || bomCache.getEnvironment();

    settings = normalize(environment.bomCache);

    state = 'disabled';
    token = { value : '', expires : 0 };

    if(settings.enabled !== true) return;

    if(!bomCache.isAvailable()) {
        console.log('  BOM cache : disabled. ' + bomCache.getUnavailableReason());
        return;
    }

    let missing = getMissingSettings();

    if(missing.length > 0) {
        console.log('  BOM cache : disabled. Missing settings : ' + missing.join(', '));
        return;
    }

    cache = bomCache.open({ tenant : app.locals.tenant, fileName : settings.fileName, folder : options && options.folder });

    console.log('  BOM cache : enabled, refresh at ' + settings.refreshTimes.join(', ') + ', file ' + cache.file + ', running as ' + ((settings.runAs === '') ? 'Secure Service Account' : settings.runAs));

    // Data built from a different item field does not match the settings, the next refresh builds everything again
    settingsChanged = cache.hasData() && (JSON.stringify(cache.getStatus().build) !== JSON.stringify(getBuild()));

    if(settingsChanged) console.log('  BOM cache : the settings fieldIdItem, bomFields or detailsFields changed since the cache was built, it will be rebuilt with the next refresh');

    if(settings.refreshOnStart) {
        let status = cache.getStatus();
        let age    = status.lastFinished ? (Date.now() - new Date(status.lastFinished).getTime()) : Infinity;
        if(!status.hasData || (age > DAY_MS) || settingsChanged) setTimeout(refresh, 5000);
    }

    state = 'active';

    scheduleNext();

}
function stop() {

    // Stops the daily refresh and cancels a refresh in progress (previous data is kept). Manual refreshes remain possible.
    // The agent starts again with the next server start if it is enabled in the environment file.

    if(state !== 'active') return false;

    if(timer !== null) clearTimeout(timer);

    timer   = null;
    nextRun = null;
    state   = 'stopped';

    if(running) cancelRequested = true;

    console.log('  BOM cache : agent stopped');

    return true;

}
function resume() {

    if(state !== 'stopped') return false;

    state = 'active';

    scheduleNext();

    console.log('  BOM cache : agent started, next refresh ' + nextRun.toLocaleString());

    return true;

}
function clear() {

    if(cache === null) throw new Error('BOM cache is not enabled');
    if(running)        throw new Error('A refresh of the BOM cache is in progress');

    cache.clear();

    viewInfos       = {};
    settingsChanged = false;

    console.log('  BOM cache : all cached data removed');

}
function rebuild() {

    // Removes all cached data and builds it again. Unlike refresh(), the cache is empty until the new data is available.

    let startedAt = Date.now();

    clear();

    return refresh('rebuild', startedAt);

}
function formatDuration(ms) {

    // 'm:ss' or 'h:mm:ss'

    let seconds = Math.max(0, Math.round(ms / 1000));
    let hours   = Math.floor(seconds / 3600);
    let minutes = Math.floor((seconds % 3600) / 60);

    return (hours > 0) ? hours + ':' + String(minutes).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0') : minutes + ':' + String(seconds % 60).padStart(2, '0');

}
function getTiming() {

    // Processing time of the current process : elapsed, expected in total and remaining. The expectation is based on the items
    // processed so far and is not available before the first item is done. Items that are kept from the cache are processed quickly,
    // so the expectation is rough for refreshes that skip many items.

    if(!running || (run.startedAt === 0)) return { elapsedMs : 0, expectedMs : null, remainingMs : null };

    let now     = Date.now();
    let elapsed = now - run.startedAt;

    if((run.processStart === 0) || (progress.done === 0) || (progress.total === 0)) return { elapsedMs : elapsed, expectedMs : null, remainingMs : null };

    let expected = (run.processStart - run.startedAt) + ((now - run.processStart) * progress.total / progress.done);

    return { elapsedMs : elapsed, expectedMs : Math.round(expected), remainingMs : Math.max(0, Math.round(expected - elapsed)) };

}
function logProgress(force) {

    // At most every 30 seconds

    if(!force && ((Date.now() - run.lastLog) < 30000)) return;

    run.lastLog = Date.now();

    let timing = getTiming();

    console.log('  BOM cache : ' + progress.done + ' / ' + progress.total + ' items processed, time elapsed ' + formatDuration(timing.elapsedMs)
        + ((timing.expectedMs === null) ? '' : ', expected in total ' + formatDuration(timing.expectedMs) + ', remaining about ' + formatDuration(timing.remainingMs)));

}
function getBuild() {

    // The settings defining what is stored in the cache. If they change, the stored data does not match anymore.

    return {
        fieldIdItem   : settings.fieldIdItem,
        bomFields     : settings.bomFields,
        detailsFields : settings.detailsFields
    };

}
function getMissingSettings() {

    let missing = [];

    if(!app.locals.tenant)            missing.push('tenant');
    if(!app.locals.adminClientId)     missing.push('adminClientId');
    if(!app.locals.adminClientSecret) missing.push('adminClientSecret');

    // The SSA account is only needed if no user is defined to run the cache as
    if(settings.runAs === '') {
        if(!app.locals.ssaAccountId)  missing.push('ssaAccountId');
        if(!app.locals.ssaKeyId)      missing.push('ssaKeyId');
        if(!app.locals.ssaPrivateKey) missing.push('ssaPrivateKey');
    }
    if(!settings.workspaceId)         missing.push('bomCache.workspaceId');

    return missing;

}
function scheduleNext() {

    // Next of the refresh times (HH:MM, server time) of the settings

    let next = null;

    for(let time of settings.refreshTimes) {

        let parts     = String(time).split(':');
        let candidate = new Date();

        candidate.setHours(Number(parts[0]) || 0, Number(parts[1]) || 0, 0, 0);

        if(candidate.getTime() <= Date.now()) candidate.setDate(candidate.getDate() + 1);

        if((next === null) || (candidate < next)) next = candidate;

    }

    nextRun = next;

    timer = setTimeout(function() {
        refresh().finally(function() { if(state === 'active') scheduleNext(); });
    }, next.getTime() - Date.now());

    timer.unref();

}
function getCache() {
    return cache;
}
function getDefaults() {
    return Object.assign({}, defaults);
}
function getStatus() {

    if(cache === null) return { enabled : false, agent : { state : state } };

    return Object.assign({
        enabled : true,
        running : running,
        progress : Object.assign({}, progress, getTiming()),
        run     : { kind : run.kind, startedAt : run.startedAt ? new Date(run.startedAt).toISOString() : '' },
        agent   : { state : state, refreshTimes : settings.refreshTimes, nextRun : nextRun ? nextRun.toISOString() : '', cancelling : cancelRequested, fieldIdItem : settings.fieldIdItem, settingsChanged : settingsChanged }
    }, cache.getStatus());

}



/* ------------------------------------------------------------------------------
    REFRESH
   ------------------------------------------------------------------------------ */
async function refresh(kind, startedAt) {

    if(cache === null) throw new Error('BOM cache is not enabled');
    if(running) return false;

    running         = true;
    cancelRequested = false;
    run             = { kind : (kind === 'rebuild') ? 'rebuild' : 'refresh', startedAt : startedAt || Date.now(), processStart : 0, lastLog : 0 };
    progress        = { done : 0, total : 0, failed : 0, skipped : 0, kept : 0, excluded : 0, carriedOver : 0, dateFailed : 0 };

    let gen = cache.beginRefresh();

    console.log();
    console.log('  BOM cache : ' + run.kind + ' started (generation ' + gen + ')');

    try {

        let tenantLink = getTenantLink();
        let headers    = await getHeaders();

        viewInfos = {};

        // Without fieldIdItem the BOM view of the workspace of the found items is validated before anything else
        if(settings.fieldIdItem === '') await getViewInfo(tenantLink, settings.workspaceId, false);

        let roots = await getRoots(tenantLink, headers);

        progress.total   = roots.length;
        run.processStart = Date.now();
        run.lastLog      = Date.now();

        console.log('  BOM cache : ' + roots.length + ' top level items found' + ((settings.fieldIdItem === '') ? '' : ', BOMs of the items referenced in field ' + settings.fieldIdItem) + ', BOM view "' + (settings.bomViewName || 'default') + '"');

        let index  = 0;
        let worker = async function() {

            while((index < roots.length) && !cancelRequested) {

                let root = roots[index++];
                let link = '/api/v3/workspaces/' + settings.workspaceId + '/items/' + root.dmsId;

                try {

                    let action = await decideAction(tenantLink, link, root);

                    if(action === 'update') {

                        await updateRoot(tenantLink, gen, link);

                    } else {

                        // Excluded by the skip filter, or not changed since it was cached : the data of the previous refresh is taken over as it is
                        let carried = !settingsChanged && cache.carryOver(gen, link);

                        if(action === 'exclude')  progress.excluded++;
                        else if(carried)          progress.kept++;
                        else                      await updateRoot(tenantLink, gen, link);   // nothing to keep

                    }

                } catch(error) {
                    progress.failed++;
                    if(!settingsChanged && cache.carryOver(gen, link)) progress.carriedOver++;
                    console.log('  BOM cache : BOM of ' + link + ' could not be retrieved (' + describeError(error) + ')');
                }

                progress.done++;

                logProgress(false);

            }

        };

        let workers = [];
        for(let i = 0; i < Math.max(1, settings.concurrency); i++) workers.push(worker());

        await Promise.all(workers);

        if(cancelRequested) throw new Error('Refresh was cancelled');

        if((roots.length > 0) && (progress.failed === roots.length)) throw new Error('BOMs of all ' + roots.length + ' top level items failed');

        let duration = Date.now() - run.startedAt;

        cache.finishRefresh(gen, true, '', getBuild(), { kind : run.kind, durationMs : duration });

        settingsChanged = false;

        console.log('  BOM cache : ' + run.kind + ' finished in ' + formatDuration(duration) + ', ' + (progress.done - progress.failed - progress.skipped - progress.kept - progress.excluded) + ' BOMs updated, ' + progress.failed + ' failed (' + progress.carriedOver + ' kept from previous refresh)'
            + ((progress.kept > 0)       ? ', ' + progress.kept + ' unchanged and kept' : '')
            + ((progress.excluded > 0)   ? ', ' + progress.excluded + ' excluded from updates' : '')
            + ((progress.skipped > 0)    ? ', ' + progress.skipped + ' skipped without referenced item' : '')
            + ((progress.dateFailed > 0) ? ', cache date could not be stored for ' + progress.dateFailed : ''));

        return true;

    } catch(error) {

        let failedAfter = Date.now() - run.startedAt;

        cache.finishRefresh(gen, false, describeError(error), undefined, { kind : run.kind, durationMs : failedAfter });

        console.log('  BOM cache : ' + run.kind + ' failed after ' + formatDuration(failedAfter) + ' (' + describeError(error) + '), previous data is kept');

        return false;

    } finally {

        running         = false;
        cancelRequested = false;

    }

}
function getTenantLink() {
    return 'https://' + app.locals.tenant + '.autodeskplm360.net';
}
async function getViewInfo(tenantLink, workspaceId, allowFallback) {

    // BOM view and its fields per workspace, reused for 10 minutes by single item refreshes. A full refresh always reads them again.
    // allowFallback : if the workspace has no view with the name defined in the settings, its default view is used

    let cached = viewInfos[workspaceId];

    if(cached && ((Date.now() - cached.time) < 10 * 60 * 1000)) return cached;

    let viewId = await getBOMViewId(tenantLink, workspaceId, allowFallback);
    let fields = await getBOMViewFields(tenantLink, workspaceId, viewId);

    viewInfos[workspaceId] = { viewId : viewId, fields : fields, time : Date.now() };

    return viewInfos[workspaceId];

}
async function readRoot(tenantLink, link) {

    // Reads the details and the BOM of a found item (root). With fieldIdItem, the BOM is the one of the item referenced in that field of
    // the found item (first value only) and the details of both items are returned. Returns { skipped : true } if the field is empty.

    if(settings.fieldIdItem === '') {

        let view    = await getViewInfo(tenantLink, settings.workspaceId, false);
        let results = await Promise.all([get(tenantLink + link), getBOM(tenantLink, link, view)]);

        return { details : getDetails(results[0].data), bom : results[1], hit : results[0].data };

    }

    let hit     = (await get(tenantLink + link)).data;
    let refLink = getReferencedLink(hit, settings.fieldIdItem);

    if(refLink === null) return { skipped : true };

    let view    = await getViewInfo(tenantLink, refLink.split('/')[4], true);
    let results = await Promise.all([get(tenantLink + refLink), getBOM(tenantLink, refLink, view)]);

    return {
        hit       : hit,
        details   : getDetails(hit),
        bom       : results[1],
        reference : {
            title          : hit.title,
            revision       : formatVersion(hit.version),
            itemRoot       : (hit.root && hit.root.link) ? hit.root.link : link,
            bomItemDetails : getDetails(results[0].data)
        }
    };

}
async function refreshItem(link) {

    // Updates the BOM of a single top level item and leaves all other cached BOMs as they are. The item must be in the
    // workspace defined in the settings. Throws an error with property 'status' (400, 404, ...) if the BOM cannot be updated.

    if(cache === null) throw Object.assign(new Error('BOM cache is not enabled'), { status : 404 });

    let match = /^\/api\/v3\/workspaces\/(\d+)\/items\/(\d+)$/.exec(String(link));

    if(match === null)                                      throw Object.assign(new Error('Invalid item link ' + link), { status : 400 });
    if(String(match[1]) !== String(settings.workspaceId))   throw Object.assign(new Error('Item ' + link + ' is not in workspace ' + settings.workspaceId + ' of the BOM cache'), { status : 400 });
    if(settingsChanged)                                     throw Object.assign(new Error('The cached data was built with different settings (fieldIdItem, bomFields or detailsFields), run a full refresh first'), { status : 409 });

    let tenantLink = getTenantLink();
    let result     = null;

    try {
        result = await readRoot(tenantLink, link);
    } catch(error) {
        throw Object.assign(new Error('BOM could not be retrieved (' + describeError(error) + ')'), { status : (error.response && (error.response.status === 404)) ? 404 : 502 });
    }

    // The item does not reference another item (anymore): it does not belong into the cache
    if(result.skipped) {
        cache.removeBOM(link);
        console.log('  BOM cache : ' + link + ' removed, field ' + settings.fieldIdItem + ' does not reference an item');
        throw Object.assign(new Error('Field ' + settings.fieldIdItem + ' of ' + link + ' does not reference an item, it was removed from the cache'), { status : 422 });
    }

    let stored = cache.replaceBOM(link, result.bom, result.details, result.reference);

    await stampDate(tenantLink, link, result.hit);

    console.log('  BOM cache : BOM of ' + link + ' updated (' + stored.nodeCount + ' nodes)');

    return stored;

}
async function updateRoot(tenantLink, gen, link) {

    // Reads the BOM and details of a found item and stores them. Items not referencing another item (fieldIdItem) are skipped.

    let result = await readRoot(tenantLink, link);

    if(result.skipped) {
        progress.skipped++;
        if(progress.skipped <= 5) console.log('  BOM cache : ' + link + ' skipped, field ' + settings.fieldIdItem + ' does not reference an item');
        return;
    }

    cache.storeBOM(gen, link, result.bom, result.details, result.reference);

    await stampDate(tenantLink, link, result.hit);

}
function getDay(value) {

    // 'YYYY-MM-DD' of a date or timestamp value (i.e. '2026-06-25 17:29:41.092'), '' if there is none

    let match = /^(\d{4}-\d{2}-\d{2})/.exec(String(value || ''));

    return (match === null) ? '' : match[1];

}
function getToday() {

    let now = new Date();

    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');

}
async function stampDate(tenantLink, link, item) {

    // Stores the current date in the field defined by fieldIdCacheDate of the item whose BOM got cached. Failing to do so does not
    // affect the cached data, the item is simply read again with the next refresh.

    if(settings.fieldIdCacheDate === '') return;

    try {

        let field   = null;
        let section = null;

        for(let candidate of item.sections || []) {
            for(let entry of candidate.fields || []) {
                if(String(entry.__self__).split('/').pop() === settings.fieldIdCacheDate) { field = entry; section = candidate; }
            }
        }

        if(field === null) throw new Error('field ' + settings.fieldIdCacheDate + ' does not exist in the workspace');

        await patch(tenantLink + link, { sections : [{ link : section.link, fields : [{ __self__ : field.__self__, value : getToday() }] }] });

    } catch(error) {

        progress.dateFailed++;
        if(progress.dateFailed <= 3) console.log('  BOM cache : date could not be stored in field ' + settings.fieldIdCacheDate + ' of ' + link + ' (' + describeError(error) + ')');

    }

}
function getCandidates(entry) {

    // Values of a search result entry or item field (the value, its label or formatted value) a skip condition can match, lower case.
    // No value : ['']

    let values = [];

    for(let value of Array.isArray(entry) ? entry : [entry]) {

        if((value === null) || (typeof value === 'undefined')) continue;

        let text = String(value).trim().toLowerCase();

        if(text === '') continue;

        values.push(text);

        if(text === 't' || text === 'true' ) values.push('true' , 'yes');
        if(text === 'f' || text === 'false') values.push('false', 'no' );

    }

    return (values.length === 0) ? [''] : values;

}
function getValuesFromItem(item, fieldIds) {

    let values = {};

    for(let section of item.sections || []) {
        for(let field of section.fields || []) {
            let fieldId = String(field.__self__).split('/').pop();
            if(fieldIds.indexOf(fieldId) > -1) values[fieldId] = getCandidates(getFieldValue(field.value));
        }
    }

    return values;

}
function matchesSkipFilter(values) {

    // The conditions of filterSkipUpdate ({ field, value }) are combined with filterSkipLogic (OR : any, AND : all).
    // The value of a condition is compared to the value, label or formatted value of the field, '' matches fields without a value.

    let results = settings.filterSkipUpdate.map(function(condition) {
        let candidates = values[condition.field] || [''];
        return candidates.indexOf(String(condition.value).trim().toLowerCase()) > -1;
    });

    return (String(settings.filterSkipLogic).toUpperCase() === 'AND') ? results.every(Boolean) : results.some(Boolean);

}
async function decideAction(tenantLink, link, root) {

    // 'exclude' : the item matches the skip filter, its cached data (if any) is not updated
    // 'keep'    : the item was not modified after the date stored in fieldIdCacheDate and the cached data is not expired
    // 'update'  : the BOM is read again (default, and for all items not cached yet)

    let skipFilter = Array.isArray(settings.filterSkipUpdate) && (settings.filterSkipUpdate.length > 0);
    let useDate    = (settings.fieldIdCacheDate !== '');

    if(!skipFilter && !useDate) return 'update';

    let fieldIds = settings.filterSkipUpdate.map(function(condition) { return condition.field; });

    if(useDate) fieldIds.push(settings.fieldIdCacheDate);

    // The values come with the search result. If the search could not return a field, the item is read.
    let values = root.values || {};

    if(fieldIds.some(function(fieldId) { return !values.hasOwnProperty(fieldId); })) {
        values = Object.assign({}, values, getValuesFromItem((await get(tenantLink + link)).data, fieldIds));
    }

    if(skipFilter && matchesSkipFilter(values)) return 'exclude';

    if(!useDate || settingsChanged) return 'update';

    let cached = cache.getRoot(link);

    if(cached === null) return 'update';

    // Cached data older than the expiration is updated
    if(settings.expirationDays > 0) {
        if((Date.now() - new Date(cached.refreshedAt).getTime()) > settings.expirationDays * DAY_MS) return 'update';
    }

    let cacheDay    = getDay((values[settings.fieldIdCacheDate] || [''])[0]);
    let modifiedDay = getDay(root.modified);

    // Storing the date modifies the item itself, so only a modification on a later day than the cache date counts as change
    if((cacheDay === '') || (modifiedDay === '')) return 'update';

    return (modifiedDay > cacheDay) ? 'update' : 'keep';

}
function describeError(error) {

    if(error.response) return 'HTTP ' + error.response.status + ' ' + JSON.stringify(error.response.data || '').substring(0, 200);

    return error.message;

}



/* ------------------------------------------------------------------------------
    AUTHENTICATION (same grants as in routes/landing.js)
    Without runAs, the Secure Service Account (SSA) of the environment file is used. With runAs, the application
    logs in with its Admin Client ID/Secret (2-legged) and impersonates the given user (header X-user-id), so the
    cache contains the data this user has access to.
   ------------------------------------------------------------------------------ */
async function getHeaders() {

    if(Date.now() > token.expires - 60000) {

        let request = null;
        let scope   = (settings.fieldIdCacheDate !== '') ? 'data:read data:write' : 'data:read';   // writing is only needed to store the cache date

        if(settings.runAs === '') {

            let assertion = jwt.sign({
                iss   : app.locals.adminClientId,
                sub   : app.locals.ssaAccountId,
                aud   : URL_TOKEN,
                exp   : Math.floor(Date.now() / 1000) + 300,
                scope : scope.split(' ')
            }, app.locals.ssaPrivateKey, {
                algorithm : 'RS256',
                header    : { alg : 'RS256', kid : app.locals.ssaKeyId }
            });

            request = {
                grant_type : 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                scope      : scope,
                assertion  : assertion
            };

        } else {

            request = {
                grant_type : 'client_credentials',
                scope      : scope
            };

        }

        let response = await axios.post(URL_TOKEN, request, {
            headers : {
                'content-type'  : 'application/x-www-form-urlencoded',
                'Authorization' : 'Basic ' + Buffer.from(app.locals.adminClientId + ':' + app.locals.adminClientSecret).toString('base64')
            }
        });

        token = { value : response.data.access_token, expires : Date.now() + response.data.expires_in * 1000 };

    }

    let headers = {
        'Content-Type'  : 'application/json',
        'Accept'        : 'application/json',
        'X-Tenant'      : app.locals.tenant,
        'token'         : token.value,
        'Authorization' : 'Bearer ' + token.value
    };

    if(settings.runAs !== '') headers['X-user-id'] = settings.runAs;

    return headers;

}
async function get(url, extraHeaders) {

    // Retries on rate limiting, server errors and network problems. A fresh token is requested if the current one expired.

    for(let attempt = 1; ; attempt++) {

        try {

            let headers = Object.assign(await getHeaders(), extraHeaders || {});

            return await axios.get(url, { headers : headers });

        } catch(error) {

            let status = error.response ? error.response.status : 0;

            if((attempt >= 4) || ((status !== 0) && (status !== 429) && (status < 500))) throw error;

            await new Promise(function(resolve) { setTimeout(resolve, attempt * 2000); });

        }

    }

}



/* ------------------------------------------------------------------------------
    BOM VIEW, TOP LEVEL ITEMS
   ------------------------------------------------------------------------------ */
async function patch(url, body) {

    // Same retries as get()

    for(let attempt = 1; ; attempt++) {

        try {

            return await axios.patch(url, body, { headers : await getHeaders() });

        } catch(error) {

            let status = error.response ? error.response.status : 0;

            if((attempt >= 3) || ((status !== 0) && (status !== 429) && (status < 500))) throw error;

            await new Promise(function(resolve) { setTimeout(resolve, attempt * 2000); });

        }

    }

}
async function getBOMViewId(tenantLink, workspaceId, allowFallback) {

    // Returns the id of the BOM view with the name defined in the settings, or the default view if no name is defined

    let response = await get(tenantLink + '/api/v3/workspaces/' + workspaceId + '/views/5');
    let views    = [];

    for(let bomView of response.data.bomViews) views.push((await get(tenantLink + bomView.link)).data);

    if(views.length === 0) throw new Error('Workspace ' + workspaceId + ' does not have any BOM view');

    for(let view of views) {
        if(settings.bomViewName === '') { if(view.isDefault) return view.id; }
        else if(view.name === settings.bomViewName) return view.id;
    }

    if(settings.bomViewName !== '') {

        if(!allowFallback) throw new Error('BOM view "' + settings.bomViewName + '" not found in workspace ' + workspaceId);

        console.log('  BOM cache : workspace ' + workspaceId + ' has no BOM view "' + settings.bomViewName + '", its default view is used');

        for(let view of views) { if(view.isDefault) return view.id; }

    }

    return views[0].id;

}
async function getBOMViewFields(tenantLink, workspaceId, viewId) {

    return (await get(tenantLink + '/api/v3/workspaces/' + workspaceId + '/views/5/viewdef/' + viewId + '/fields')).data;

}
async function getRoots(tenantLink, headers) {

    // Search with the same filter definition as the /search endpoint:
    // filter : [{ field : 'TYPE', type : '0', comparator : 'is', value : 'Top Level Assembly' }]

    let url      = tenantLink + '/api/rest/v1/workspaces/' + settings.workspaceId + '/items/search';
    let pageSize = 100;
    let roots    = [];

    let params = {
        pageNo      : 1,
        pageSize    : pageSize,
        logicClause : settings.filterLogic,
        fields      : [{ fieldID : 'DESCRIPTOR', fieldTypeID : 15 }],
        filter      : [],
        sort        : [{ fieldID : 'DESCRIPTOR', fieldTypeID : 15, sortAscending : true }]
    };

    for(let filter of settings.filter) {
        params.filter.push({
            fieldID     : filter.field,
            fieldTypeID : Number(filter.type),
            filterType  : { filterID : getFilterComparator(filter) },
            filterValue : filter.value
        });
    }

    // With fieldIdItem, only items having a value in that field are of interest (filter 'not blank', type 0 as used for selections)
    let blankFilter = { fieldID : settings.fieldIdItem, fieldTypeID : 0, filterType : { filterID : 21 }, filterValue : '' };

    // (not with logic OR, it would add all items with a value in that field to the ones matching the other filters)
    if((settings.fieldIdItem !== '') && (String(settings.filterLogic).toUpperCase() === 'AND')) params.filter.push(blankFilter);

    if(settings.latestOnly)   params.filter.push({ fieldID : 'LATEST_RELEASE'   , fieldTypeID : '10', filterType : { filterID : 13 }, filterValue : '' });
    if(settings.releasedOnly) params.filter.push({ fieldID : 'LC_RELEASE_LETTER', fieldTypeID : '10', filterType : { filterID : 21 }, filterValue : '' });
    if(settings.workingOnly)  params.filter.push({ fieldID : 'LC_RELEASE_LETTER', fieldTypeID : '10', filterType : { filterID : 20 }, filterValue : '' });

    // The search also returns what is needed to decide if the BOM of a found item has to be read (modification date, date of the last cache
    // update, fields of the skip filter). If the server rejects these fields, they are read from the items when needed.
    let customIds = [];

    if(settings.fieldIdCacheDate !== '') customIds.push(settings.fieldIdCacheDate);

    for(let condition of settings.filterSkipUpdate) { if(customIds.indexOf(condition.field) === -1) customIds.push(condition.field); }

    let customFields = customIds.map(function(fieldId) { return { fieldID : fieldId, fieldTypeID : 0 }; });

    // Items that were never edited after their creation have no modification date, the creation date applies
    if(settings.fieldIdCacheDate !== '') params.fields.push({ fieldID : 'LAST_MODIFIED_ON', fieldTypeID : 3 }, { fieldID : 'CREATED_ON', fieldTypeID : 3 });

    let allFields = params.fields.concat(customFields);

    // Searches to try : with all fields and filters, then without the fields and finally without the 'not blank' filter (items without a value
    // in fieldIdItem are skipped when reading them in any case)
    let hasBlank = params.filter.indexOf(blankFilter) > -1;
    let attempts = [{ custom : true, blank : true }];

    if(customFields.length > 0) attempts.push({ custom : false, blank : true });
    if(hasBlank)                attempts.push({ custom : false, blank : false });

    let allFilters = params.filter.slice();

    let page = async function() {

        for(;;) {

            let response = null;

            for(let attempt = 1; response === null; attempt++) {
                try {
                    response = await axios.post(url, params, { headers : await getHeaders() });
                } catch(error) {
                    let status = error.response ? error.response.status : 0;
                    if((attempt >= 4) || ((status !== 0) && (status !== 429) && (status < 500))) throw error;
                    await new Promise(function(resolve) { setTimeout(resolve, attempt * 2000); });
                }
            }

            let rows = (response.data && response.data.row) ? response.data.row : [];

            for(let row of rows) {

                let entries = {};

                for(let entry of (row.fields && row.fields.entry) ? row.fields.entry : []) entries[entry.key] = entry.fieldData || {};

                let root = { dmsId : row.dmsId, modified : (entries.LAST_MODIFIED_ON && entries.LAST_MODIFIED_ON.value) ? entries.LAST_MODIFIED_ON.value : (entries.CREATED_ON ? entries.CREATED_ON.value : ''), values : {} };

                for(let fieldId of customIds) {
                    if(entries.hasOwnProperty(fieldId)) root.values[fieldId] = getCandidates([entries[fieldId].value, entries[fieldId].label, entries[fieldId].formattedValue]);
                }

                roots.push(root);

            }

            if((rows.length < pageSize) || ((settings.maxRoots > 0) && (roots.length >= settings.maxRoots))) break;

            params.pageNo++;

        }

    };

    for(let i = 0; i < attempts.length; i++) {

        params.fields = attempts[i].custom ? allFields : allFields.filter(function(field) { return customFields.indexOf(field) === -1; });
        params.filter = attempts[i].blank  ? allFilters : allFilters.filter(function(filter) { return filter !== blankFilter; });
        params.pageNo = 1;
        roots         = [];

        try {
            await page();
            break;
        } catch(error) {

            if(i === attempts.length - 1) throw error;

            console.log('  BOM cache : search ' + (attempts[i].custom && customFields.length ? 'with the fields ' + customIds.join(', ') : 'with filter "' + settings.fieldIdItem + ' is not blank"') + ' failed (' + describeError(error) + '), searching without it');

        }

    }

    if(settings.maxRoots > 0) roots = roots.slice(0, settings.maxRoots);

    return roots;

}
function getFilterComparator(filter) {

    // Subset of the comparators supported by getFilterComparator() in routes/plm.js. Numeric ids are passed through unchanged.

    switch(filter.comparator) {

        case '<>>': case '!=': case '!==': case 'not-equal': case 'not-equal-to': case 'does-not-equal':
            return (filter.type === '1') ? '5' : filter.comparator;

        case 'contains'                                                 : return '2';
        case 'sw': case 'starts-with'                                   : return '3';
        case 'ew': case 'ends-with'                                     : return '4';
        case 'dnc': case 'does-not-contain'                             : return '5';
        case '=': case '==': case '===': case 'is': case 'status-is'    : return '15';
        case 'after'                                                    : return '18';
        case 'before'                                                   : return '19';
        case 'blank': case 'empty'                                      : return '20';
        case 'not-blank': case 'not-empty'                              : return '21';

    }

    return filter.comparator;

}



/* ------------------------------------------------------------------------------
    DETAILS OF A TOP LEVEL ITEM
   ------------------------------------------------------------------------------ */
function getDetails(item) {

    // Returns the values of the fields of an item (response of /api/v3/workspaces/id/items/id) with the field IDs as property names,
    // i.e. { TITLE : 'text', TYPE : 'Mechanical Item' }. Selections return the title of the selected value(s).
    // With the setting detailsFields, only these fields are returned (null if they have no value), otherwise all fields with a value.

    let all = {};

    for(let section of item.sections || []) {

        for(let field of section.fields || []) {

            all[String(field.__self__).split('/').pop()] = getFieldValue(field.value);

        }

    }

    if(!Array.isArray(settings.detailsFields) || (settings.detailsFields.length === 0)) {

        for(let fieldId of Object.keys(all)) { if(all[fieldId] === null) delete all[fieldId]; }

        return all;

    }

    let details = {};

    for(let fieldId of settings.detailsFields) details[fieldId] = all.hasOwnProperty(fieldId) ? all[fieldId] : null;

    return details;

}
function getReferencedLink(item, fieldId) {

    // Returns the link of the item referenced in the given field (the first one if the field allows multiple values), or null

    for(let section of item.sections || []) {

        for(let field of section.fields || []) {

            if(String(field.__self__).split('/').pop() !== fieldId) continue;

            let value = Array.isArray(field.value) ? field.value[0] : field.value;

            if((typeof value !== 'object') || (value === null) || value.deleted) return null;

            return /^\/api\/v3\/workspaces\/\d+\/items\/\d+$/.test(String(value.link)) ? value.link : null;

        }

    }

    return null;

}
function formatVersion(version) {

    // Item version as shown by the BOM API : '[REV:w]' -> 'WIP', '[REV:sA]' -> 'A', '[REV:A]' -> 'A'

    let match = /^\[REV:(.*)\]$/.exec(String(version || ''));

    if(match === null) return String(version || '');
    if(match[1] === 'w') return 'WIP';

    return /^s[A-Z0-9]/.test(match[1]) ? match[1].substring(1) : match[1];

}
function getFieldValue(value) {

    if((typeof value === 'undefined') || (value === null) || (value === '')) return null;

    if(Array.isArray(value)) return (value.length === 0) ? null : value.map(getFieldValue);

    if(typeof value === 'object') return (typeof value.title !== 'undefined') ? value.title : (value.link || null);

    return value;

}



/* ------------------------------------------------------------------------------
    BOM OF A TOP LEVEL ITEM
    Only what the cache stores is taken from the BOM response (see lib/bom-cache.js) :
    the items (dmsId, workspace, root item, part number, descriptor) and the BOM lines
    (relationship ID, parent, child, line number, quantity and the values of bomFields)
   ------------------------------------------------------------------------------ */
async function getBOM(tenantLink, link, view) {

    let dmsId = link.split('/')[6];
    let url   = tenantLink + link + '/bom'
        + '?depth='        + settings.depth
        + '&revisionBias=' + settings.revisionBias
        + '&rootId='       + dmsId
        + '&viewDefId='    + view.viewId;

    let response = await get(url, { 'Accept' : 'application/vnd.autodesk.plm.bom.bulk+json' });

    return extractBOM(response.data, view);

}
const warnedFields = {};
function getPlainValue(value) {

    if((typeof value === 'undefined') || (value === null) || (value === '')) return null;

    if(typeof value === 'object') return (typeof value.title !== 'undefined') ? value.title : (value.link || null);

    return value;

}
function extractBOM(data, view) {

    let urns   = {};
    let nodes  = {};
    let wanted = Array.isArray(settings.bomFields) ? settings.bomFields : [];

    for(let field of view.fields) urns[field.fieldId] = field.__self__.urn;

    for(let fieldId of wanted) {
        let key = view.viewId + '|' + fieldId;
        if(!urns.hasOwnProperty(fieldId) && !warnedFields[key]) {
            warnedFields[key] = true;
            console.log('  BOM cache : bomFields entry ' + fieldId + ' is not a column of the BOM view, its values are empty');
        }
    }

    // Items of the BOM by URN with the values of their fields in the BOM view
    for(let node of data.nodes) {

        let link   = String(node.item.link).split('/');
        let values = {};

        for(let field of node.fields) values[field.metaData.urn] = getPlainValue(field.value);

        nodes[node.item.urn] = {
            id         : Number(link[6]),
            ws         : Number(link[4]),
            family     : Number(String(node.rootItem.link).split('/')[6]),
            number     : (values[urns.NUMBER] === null || typeof values[urns.NUMBER] === 'undefined') ? '' : String(values[urns.NUMBER]),
            descriptor : node.item.title,
            revision   : node.item.version,
            itemRoot   : node.rootItem.link,
            values     : values
        };

    }

    let root  = nodes[data.root];
    let used  = new Map();
    let edges = [];

    used.set(root.id, root);

    for(let edge of data.edges) {

        let parent = nodes[edge.parent];
        let child  = nodes[edge.child];

        if(!parent || !child) continue;

        let values = {};

        for(let field of edge.fields) values[field.metaData.urn] = getPlainValue(field.value);

        // The BOM field values of a line : the value of its BOM line, or of the item if the line does not have one
        let fieldValues = wanted.map(function(fieldId) {
            let urn = urns[fieldId];
            if(typeof urn === 'undefined') return null;
            if((typeof values[urn] !== 'undefined') && (values[urn] !== null)) return values[urn];
            return (typeof child.values[urn] === 'undefined') ? null : child.values[urn];
        });

        used.set(parent.id, parent);
        used.set(child.id , child );

        edges.push({
            id     : edge.edgeId,
            parent : parent.id,
            child  : child.id,
            line   : edge.itemNumber,
            qty    : Number(values[urns.QUANTITY]) || 0,
            values : fieldValues.some(function(value) { return value !== null; }) ? fieldValues : null
        });

    }

    return {
        root  : { id : root.id, ws : root.ws, descriptor : root.descriptor, revision : root.revision, itemRoot : root.itemRoot },
        items : Array.from(used.values()).map(function(item) { return { id : item.id, ws : item.ws, family : item.family, number : item.number, descriptor : item.descriptor }; }),
        edges : edges
    };

}



module.exports = {
    start       : start,
    stop        : stop,
    resume      : resume,
    clear       : clear,
    rebuild     : rebuild,
    getDefaults : getDefaults,
    normalize   : normalize,
    refresh     : refresh,
    refreshItem : refreshItem,
    getCache    : getCache,
    getStatus   : getStatus
}

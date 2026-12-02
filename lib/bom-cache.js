/*  AI Generated Code
  ------------------------------------------------------------------------------
    Tenant specific cache of BOM data, used by applications that need to answer
    where-used questions across many assemblies (i.e. the Impact Analysis).

    The cache is a single SQLite file per tenant (/bom-cache/bom-cache-<tenant>.db in the main folder of the server)
    using the built-in module node:sqlite (Node 22.13 or later). If that module is
    not available, isAvailable() returns false and the server keeps working.

    DATA MODEL (kept as small as possible, no copy of the API responses is stored)
      items  : one row per item (revision) used in a cached BOM, shared by all BOMs
               dms_id, ws_id, family_id (root item, same for all revisions), number, descriptor
      edges  : one row per BOM line (relationship), shared by all BOMs
               edge_id, parent_id, child_id, line (BOM line number), qty, fields
               (fields : values of the BOM fields defined in the settings, in that order)
      roots  : one row per cached root item (found by the search of the cache settings)
               with its details and, if the BOM is the one of a referenced item
               (setting fieldIdItem), the details of that item (bom_item)
    A BOM is not stored as a tree. Sub-assemblies used in many products or product
    revisions are stored once. getBOM() expands a root top down, whereUsed() climbs
    bottom up. Level, total quantity, parents and path are calculated while reading.

    REFRESH CONCEPT
    Data is written in generations: beginRefresh() starts a new generation,
    storeBOM() adds the BOMs of the items, finishRefresh() atomically makes the
    new generation the active one and removes the previous one. Readers always see
    a complete generation - never a half-refreshed cache. A failed refresh keeps
    the previous generation in place.

    USAGE
        const bomCache = require('../lib/bom-cache');
        const cache    = bomCache.open();                 // tenant and file name of the selected environment file
        const gen      = cache.beginRefresh();
        cache.storeBOM(gen, rootLink, bom, details);      // once per root item, bom as created by the agent
        cache.finishRefresh(gen, true, '', build);
        cache.whereUsed(itemLink);                        // items impacted by a change of this item
   ------------------------------------------------------------------------------ */

const fs   = require('fs');
const path = require('path');

const FOLDER_CACHE   = path.join(__dirname, '..', 'bom-cache');
const SCHEMA_VERSION = '2';
const MAX_LEVELS     = 100;
const handles        = {};

let sqlite = null;
let sqliteError = '';

try {
    sqlite = require('node:sqlite');
} catch(error) {
    sqliteError = 'Module node:sqlite is not available in Node ' + process.versions.node + ' (Node 22.13 or later is required)';
}



/* ----- AVAILABILITY & TENANT ----- */
function isAvailable() {
    return (sqlite !== null);
}
function getUnavailableReason() {
    return sqliteError;
}
function getEnvironment() {

    // Mirrors the way app.js determines the environment file to use: 'npm start <name>' selects /environments/<name>.js,
    // otherwise /environment.js is used

    let pathEnvironment = path.join(__dirname, '..', 'environment.js');

    if(process.argv.length > 2) {
        let fileEnvironment = process.argv[2];
        if(!fileEnvironment.endsWith('.js')) fileEnvironment += '.js';
        pathEnvironment = path.join(__dirname, '..', 'environments', fileEnvironment);
    }

    if(!fs.existsSync(pathEnvironment)) return {};

    return require(pathEnvironment);

}
function getSelectedTenant() {

    // Variable TENANT overrides the setting of the environment file, same as in app.js

    return process.env.TENANT || getEnvironment().tenant || '';

}
function getFileName(tenant, fileName) {

    // A file name defined in the settings of the environment file wins, the tenant name is the default

    if(fileName) return fileName.replace(/[^A-Za-z0-9._-]/g, '_');

    return 'bom-cache-' + tenant.toLowerCase().replace(/[^a-z0-9_-]/g, '_') + '.db';

}



/* ----- OPEN CACHE OF A TENANT ----- */
function open(options) {

    options = options || {};

    if(!isAvailable()) throw new Error(sqliteError);

    let tenant = options.tenant || getSelectedTenant();
    let folder = options.folder || FOLDER_CACHE;

    if(tenant === '') throw new Error('Cannot open BOM cache: no tenant defined in the selected environment file');

    let file = path.join(folder, getFileName(tenant, options.fileName));

    if(handles.hasOwnProperty(file)) return handles[file];

    fs.mkdirSync(folder, { recursive : true });

    let db = new sqlite.DatabaseSync(file);

    db.exec('PRAGMA journal_mode = WAL');
    db.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)');

    // Files written by earlier versions stored a copy of every BOM node. That format cannot be converted, the cache is
    // emptied and filled again with the next refresh
    let schema = db.prepare("SELECT value FROM meta WHERE key = 'schema_version'").get();

    if((typeof schema === 'undefined') || (schema.value !== SCHEMA_VERSION)) {

        let existing = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('bom_nodes', 'roots', 'items', 'edges')").all();

        if(existing.length > 0) console.log('  BOM cache : format of ' + path.basename(file) + ' changed, cached data is discarded and built again with the next refresh');

        db.exec('DROP TABLE IF EXISTS bom_nodes; DROP TABLE IF EXISTS roots; DROP TABLE IF EXISTS items; DROP TABLE IF EXISTS edges;');
        db.exec("DELETE FROM meta WHERE key IN ('active_gen', 'refresh_finished', 'refresh_error') OR key LIKE 'setting_%'");
        db.prepare("INSERT INTO meta (key, value) VALUES ('schema_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(SCHEMA_VERSION);

        if(existing.length > 0) { try { db.exec('VACUUM'); } catch(error) {} }

    }

    db.exec(`
        CREATE TABLE IF NOT EXISTS roots (
            gen          INTEGER NOT NULL,
            root_link    TEXT    NOT NULL,
            bom_dms      INTEGER NOT NULL,
            item_root    TEXT,
            title        TEXT,
            revision     TEXT,
            node_count   INTEGER,
            refreshed_at TEXT,
            details      TEXT,
            bom_item     TEXT,
            PRIMARY KEY (gen, root_link)
        );
        CREATE TABLE IF NOT EXISTS items (
            gen         INTEGER NOT NULL,
            dms_id      INTEGER NOT NULL,
            ws_id       INTEGER,
            family_id   INTEGER,
            number      TEXT,
            descriptor  TEXT,
            PRIMARY KEY (gen, dms_id)
        ) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS edges (
            gen         INTEGER NOT NULL,
            edge_id     INTEGER NOT NULL,
            parent_id   INTEGER NOT NULL,
            child_id    INTEGER NOT NULL,
            line        INTEGER,
            qty         REAL,
            fields      TEXT,
            PRIMARY KEY (gen, edge_id)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS idx_edges_parent ON edges (gen, parent_id, line);
        CREATE INDEX IF NOT EXISTS idx_edges_child  ON edges (gen, child_id);
        CREATE INDEX IF NOT EXISTS idx_items_family ON items (gen, family_id);
        CREATE INDEX IF NOT EXISTS idx_roots_bom    ON roots (gen, bom_dms);
    `);

    let cache = createCache(db, tenant, file);

    cache.discardIncompleteGenerations();

    handles[file] = cache;

    return cache;

}
function createCache(db, tenant, file) {

    const ROOT_COLUMNS = 'root_link, bom_dms, item_root, title, revision, node_count, refreshed_at, details, bom_item';

    let stmt = {
        getMeta        : db.prepare('SELECT value FROM meta WHERE key = ?'),
        setMeta        : db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'),
        insertRoot     : db.prepare('INSERT OR REPLACE INTO roots (gen, ' + ROOT_COLUMNS + ') VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'),
        insertItem     : db.prepare('INSERT OR REPLACE INTO items (gen, dms_id, ws_id, family_id, number, descriptor) VALUES (?, ?, ?, ?, ?, ?)'),
        insertEdge     : db.prepare('INSERT OR IGNORE INTO edges (gen, edge_id, parent_id, child_id, line, qty, fields) VALUES (?, ?, ?, ?, ?, ?, ?)'),
        replaceEdge    : db.prepare('INSERT OR REPLACE INTO edges (gen, edge_id, parent_id, child_id, line, qty, fields) VALUES (?, ?, ?, ?, ?, ?, ?)'),
        deleteEdges    : db.prepare('DELETE FROM edges WHERE gen = ? AND parent_id = ?'),
        deleteRoot     : db.prepare('DELETE FROM roots WHERE gen = ? AND root_link = ?'),
        selectRoot     : db.prepare('SELECT ' + ROOT_COLUMNS + ' FROM roots WHERE gen = ? AND root_link = ?'),
        selectRoots    : db.prepare('SELECT ' + ROOT_COLUMNS + ' FROM roots WHERE gen = ? ORDER BY title'),
        selectRootsBom : db.prepare('SELECT ' + ROOT_COLUMNS + ' FROM roots WHERE gen = ? AND bom_dms = ? ORDER BY title'),
        selectBomIds   : db.prepare('SELECT DISTINCT bom_dms FROM roots WHERE gen = ?'),
        selectItem     : db.prepare('SELECT dms_id, ws_id, family_id, number, descriptor FROM items WHERE gen = ? AND dms_id = ?'),
        selectFamily   : db.prepare('SELECT family_id FROM items WHERE gen = ? AND (dms_id = ? OR family_id = ?) LIMIT 1'),
        selectMembers  : db.prepare('SELECT dms_id FROM items WHERE gen = ? AND family_id = ?'),
        selectChildren : db.prepare('SELECT edge_id, parent_id, child_id, line, qty, fields FROM edges WHERE gen = ? AND parent_id = ? ORDER BY line, edge_id'),
        selectParents  : db.prepare('SELECT edge_id, parent_id, child_id, line, qty, fields FROM edges WHERE gen = ? AND child_id = ?'),
        copyRoot       : db.prepare('INSERT OR REPLACE INTO roots (gen, ' + ROOT_COLUMNS + ') SELECT ?, ' + ROOT_COLUMNS + ' FROM roots WHERE gen = ? AND root_link = ?'),
        copyEdges      : db.prepare(`
            WITH RECURSIVE reach(id) AS (
                SELECT ? UNION SELECT e.child_id FROM edges e JOIN reach r ON e.parent_id = r.id WHERE e.gen = ?
            )
            INSERT OR IGNORE INTO edges (gen, edge_id, parent_id, child_id, line, qty, fields)
            SELECT ?, edge_id, parent_id, child_id, line, qty, fields FROM edges WHERE gen = ? AND parent_id IN (SELECT id FROM reach)`),
        copyItems      : db.prepare(`
            WITH RECURSIVE reach(id) AS (
                SELECT ? UNION SELECT e.child_id FROM edges e JOIN reach r ON e.parent_id = r.id WHERE e.gen = ?
            )
            INSERT OR IGNORE INTO items (gen, dms_id, ws_id, family_id, number, descriptor)
            SELECT ?, dms_id, ws_id, family_id, number, descriptor FROM items WHERE gen = ? AND dms_id IN (SELECT id FROM reach)`),
        purgeEdges     : db.prepare('DELETE FROM edges WHERE gen <> ?'),
        purgeItems     : db.prepare('DELETE FROM items WHERE gen <> ?'),
        purgeRoots     : db.prepare('DELETE FROM roots WHERE gen <> ?'),
        countRoots     : db.prepare('SELECT COUNT(*) AS count FROM roots WHERE gen = ?')
    };

    let pendingGen = null;

    function getMeta(key, defaultValue) {
        let row = stmt.getMeta.get(key);
        return (typeof row === 'undefined') ? defaultValue : row.value;
    }
    function setMeta(key, value) {
        stmt.setMeta.run(key, String(value));
    }
    function getActiveGen() {
        return Number(getMeta('active_gen', 0));
    }
    function getBuild() {

        // Settings the cached data was built with : { fieldIdItem, bomFields, detailsFields }

        try { return JSON.parse(getMeta('setting_build', 'null')); } catch(error) { return null; }

    }
    function transaction(work) {
        db.exec('BEGIN');
        try {
            let result = work();
            db.exec('COMMIT');
            return result;
        } catch(error) {
            db.exec('ROLLBACK');
            throw error;
        }
    }
    function purge(keepGen) {
        stmt.purgeEdges.run(keepGen);
        stmt.purgeItems.run(keepGen);
        stmt.purgeRoots.run(keepGen);
    }
    function shrink() {

        // Hands the space of removed data back to the file system. The file size is shown on the monitoring page.

        try {
            db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
            db.exec('VACUUM');
            db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
        } catch(error) {
            console.log('  BOM cache : could not shrink file (' + error.message + ')');
        }

    }

    // bom : { root : { id, ws, descriptor, revision, itemRoot }, items : [{ id, ws, family, number, descriptor }],
    //         edges : [{ id, parent, child, line, qty, values }] }
    // reference : only if the BOM is not the one of the found item itself but of the item referenced by it (setting fieldIdItem):
    //             { title, revision, itemRoot, bomItemDetails } of the found item and the details of the referenced item
    // replace : the lines of all assemblies in the BOM are replaced (the assemblies can be shared with other BOMs), otherwise lines already stored are kept
    function writeBOM(gen, rootLink, bom, details, reference, replace) {

        if(!bom || !bom.root || !Array.isArray(bom.items)) throw new Error('BOM of ' + rootLink + ' is empty');

        let now     = new Date().toISOString();
        let root    = reference ? reference : bom.root;
        let bomItem = null;

        if(reference) {
            bomItem = { link : '/api/v3/workspaces/' + bom.root.ws + '/items/' + bom.root.id, title : bom.root.descriptor || '', revision : bom.root.revision || '', details : reference.bomItemDetails || {} };
        }

        stmt.deleteRoot.run(gen, rootLink);

        for(let item of bom.items) stmt.insertItem.run(gen, item.id, item.ws, item.family, item.number || '', item.descriptor || '');

        if(replace) {
            let parents = new Set([bom.root.id]);
            for(let edge of bom.edges) parents.add(edge.parent);
            for(let parent of parents) stmt.deleteEdges.run(gen, parent);
        }

        let insertEdge = replace ? stmt.replaceEdge : stmt.insertEdge;

        for(let edge of bom.edges) {
            insertEdge.run(gen, edge.id, edge.parent, edge.child, edge.line, edge.qty, edge.values ? JSON.stringify(edge.values) : null);
        }

        stmt.insertRoot.run(gen, rootLink, bom.root.id, root.itemRoot || bom.root.itemRoot || rootLink, root.title || root.descriptor || '', root.revision || '', bom.edges.length + 1, now, JSON.stringify(details || {}), bomItem ? JSON.stringify(bomItem) : null);

        return rootFromRow(stmt.selectRoot.get(gen, rootLink));

    }

    // Creates the BOM node (BOM line) returned to the callers : the item with the data of its BOM line
    function createNode(item, edge, level, parents, names, totalQuantity, fieldIds) {

        let values  = (edge && edge.fields) ? JSON.parse(edge.fields) : [];
        let details = {};

        fieldIds.forEach(function(fieldId, index) {
            details[fieldId] = (typeof values[index] === 'undefined') ? null : values[index];
        });

        return {
            dmsId          : item.dms_id,
            wsId           : item.ws_id,
            link           : '/api/v3/workspaces/' + item.ws_id + '/items/' + item.dms_id,
            descriptor     : item.descriptor,
            partNumber     : item.number,
            number         : edge ? edge.line : null,
            relationshipId : edge ? edge.edge_id : null,
            level          : level,
            quantity       : edge ? edge.qty : 0,
            totalQuantity  : totalQuantity,
            parentDmsId    : edge ? edge.parent_id : null,
            parents        : parents.slice(),
            path           : names.concat([item.number]).join('|'),
            hasChildren    : false,
            details        : details
        };

    }
    function getItemReader(gen) {

        let items = new Map();

        return function(id) {
            if(!items.has(id)) items.set(id, stmt.selectItem.get(gen, id) || { dms_id : id, ws_id : 0, family_id : 0, number : '', descriptor : '' });
            return items.get(id);
        };

    }

    return {

        tenant : tenant,
        file   : file,


        // ----- REFRESH : WRITE A NEW GENERATION -----

        beginRefresh : function() {

            if(pendingGen !== null) throw new Error('A refresh of the BOM cache is already in progress');

            pendingGen = Number(getMeta('last_gen', 0)) + 1;

            setMeta('last_gen'       , pendingGen);
            setMeta('refresh_state'  , 'running');
            setMeta('refresh_started', new Date().toISOString());

            return pendingGen;

        },

        // bom     : the BOM of the root item as created by the agent (see writeBOM)
        // details : field values of the root item, i.e. { TITLE : 'text', TYPE : 'Mechanical Item' }
        storeBOM : function(gen, rootLink, bom, details, reference) {

            if(gen !== pendingGen) throw new Error('Generation ' + gen + ' is not the one currently being refreshed');

            transaction(function() { writeBOM(gen, rootLink, bom, details, reference, false); });

        },

        // Replaces the BOM of a single root item in the active generation, all other root items stay untouched. If a full refresh is in
        // progress, the BOM is also written into the new generation so it does not get lost when that one becomes active.
        replaceBOM : function(rootLink, bom, details, reference) {

            return transaction(function() {

                let active = getActiveGen();

                // Nothing cached yet: the single BOM becomes the first generation
                if(active === 0) {
                    active = Number(getMeta('last_gen', 0)) + 1;
                    setMeta('last_gen'  , active);
                    setMeta('active_gen', active);
                }

                let result = writeBOM(active, rootLink, bom, details, reference, true);

                if(pendingGen !== null) writeBOM(pendingGen, rootLink, bom, details, reference, true);

                return result;

            });

        },

        // Removes a single root item from the active generation (and from the one being built, if any). Returns true if it was cached.
        // The lines of its BOM remain until the next full refresh, they are not found as long as no root item leads to them.
        removeBOM : function(rootLink) {

            return transaction(function() {

                let removed = false;

                for(let gen of [getActiveGen(), pendingGen]) {
                    if(gen === null) continue;
                    if(stmt.deleteRoot.run(gen, rootLink).changes > 0) removed = true;
                }

                return removed;

            });

        },

        // Takes over a root item and its BOM from the active generation, i.e. when the BOM could not be retrieved during this refresh.
        // Returns false if the previous generation did not contain the root item
        carryOver : function(gen, rootLink) {

            if(gen !== pendingGen) throw new Error('Generation ' + gen + ' is not the one currently being refreshed');

            let active = getActiveGen();

            if(active === 0) return false;

            return transaction(function() {

                let root = stmt.selectRoot.get(active, rootLink);

                if(typeof root === 'undefined') return false;

                stmt.copyItems.run(root.bom_dms, active, gen, active);
                stmt.copyEdges.run(root.bom_dms, active, gen, active);
                stmt.copyRoot .run(gen, active, rootLink);

                return true;

            });

        },

        // Activates the new generation and removes all others. With success = false, the new generation is dropped and the active one stays.
        // build : settings the data was built with, i.e. { fieldIdItem, bomFields, detailsFields }
        // run   : { kind : 'refresh' | 'rebuild', durationMs } of the process, shown as last processing time
        finishRefresh : function(gen, success, errorMessage, build, run) {

            if(gen !== pendingGen) throw new Error('Generation ' + gen + ' is not the one currently being refreshed');

            success = (typeof success === 'undefined') ? true : success;

            transaction(function() {

                if(run) {
                    setMeta('refresh_kind'    , run.kind);
                    setMeta('refresh_duration', run.durationMs);
                }

                if(success) {
                    setMeta('active_gen'      , gen);
                    setMeta('refresh_state'   , 'idle');
                    setMeta('refresh_finished', new Date().toISOString());
                    setMeta('refresh_error'   , '');
                    setMeta('setting_build'   , JSON.stringify(build || {}));
                    purge(gen);
                } else {
                    setMeta('refresh_state', 'failed');
                    setMeta('refresh_error', errorMessage || 'Unknown error');
                    purge(getActiveGen());
                }

            });

            pendingGen = null;

            shrink();

        },

        // Housekeeping at startup: a server stop during a refresh leaves a partial generation behind
        discardIncompleteGenerations : function() {

            let active = getActiveGen();

            transaction(function() {
                purge(active);
                if(getMeta('refresh_state', 'idle') === 'running') {
                    setMeta('refresh_state', 'failed');
                    setMeta('refresh_error', 'Refresh was interrupted by a server stop');
                }
            });

        },

        // Removes all cached data (the file and its settings stay). Not possible while a refresh is in progress.
        clear : function() {

            if(pendingGen !== null) throw new Error('A refresh of the BOM cache is in progress');

            transaction(function() {
                db.exec('DELETE FROM edges');
                db.exec('DELETE FROM items');
                db.exec('DELETE FROM roots');
                db.exec("DELETE FROM meta WHERE key LIKE 'setting_%'");
                setMeta('active_gen'      , 0);
                setMeta('refresh_state'   , 'idle');
                setMeta('refresh_finished', '');
                setMeta('refresh_error'   , '');
            });

            shrink();

        },


        // ----- READ -----

        hasData : function() {
            return (getActiveGen() > 0);
        },

        // Returns the BOM of a root item as list of BOM nodes in depth first order, starting with the root of the BOM on level 0, or null.
        // Node : { dmsId, wsId, link, descriptor, partNumber, number (BOM line number), relationshipId, level, quantity, totalQuantity,
        //          parentDmsId, parents, path, hasChildren, details : { fieldId : value } with the BOM fields defined in the settings }
        getBOM : function(rootLink) {

            let gen  = getActiveGen();
            let root = stmt.selectRoot.get(gen, rootLink);

            if(typeof root === 'undefined') return null;

            let build    = getBuild() || {};
            let fieldIds = build.bomFields || [];
            let item     = getItemReader(gen);
            let nodes    = [];

            let walk = function(node, names, ancestors) {

                let children = stmt.selectChildren.all(gen, node.dmsId);

                node.hasChildren = (children.length > 0);

                if(node.level >= MAX_LEVELS) return;

                let childNames = names.concat([node.partNumber]);
                let childParents = node.parents.concat([node.dmsId]);

                for(let edge of children) {

                    // A BOM that contains itself is ignored from the line closing the loop
                    if(ancestors.has(edge.child_id)) continue;

                    let child = createNode(item(edge.child_id), edge, node.level + 1, childParents, childNames, edge.qty * node.totalQuantity, fieldIds);

                    nodes.push(child);

                    ancestors.add(edge.child_id);
                    walk(child, childNames, ancestors);
                    ancestors.delete(edge.child_id);

                }

            };

            let top = createNode(item(root.bom_dms), null, 0, [], [], 1, fieldIds);

            nodes.push(top);

            walk(top, [], new Set([root.bom_dms]));

            return nodes;

        },

        // Returns a single cached root item with its details, or null
        getRoot : function(rootLink) {

            let row = stmt.selectRoot.get(getActiveGen(), rootLink);

            return (typeof row === 'undefined') ? null : rootFromRow(row);

        },

        // Returns the list of cached root items (end items)
        getRoots : function() {
            return stmt.selectRoots.all(getActiveGen()).map(function(row) { return rootFromRow(row); });
        },

        // Returns the root items using an item in any of its revisions. 'link' can be the link of any revision of the item
        // (/api/v3/workspaces/57/items/12345) or its root link. Each root item contains the BOM nodes (same properties as in getBOM)
        // of all usages of the item in its BOM as 'usages'
        whereUsed : function(link) {

            let gen      = getActiveGen();
            let dmsId    = Number(String(link).split('/').pop());
            let family   = stmt.selectFamily.get(gen, dmsId, dmsId);

            // Not found in any cached BOM: the item is not used by a cached root (or the cache is empty)
            if(typeof family === 'undefined') return { itemRoot : link, roots : [], status : this.getStatus() };

            let members  = stmt.selectMembers.all(gen, family.family_id).map(function(row) { return row.dms_id; });
            let build    = getBuild() || {};
            let fieldIds = build.bomFields || [];
            let item     = getItemReader(gen);
            let bomIds   = new Set(stmt.selectBomIds.all(gen).map(function(row) { return row.bom_dms; }));
            let memo     = new Map();

            // All ways from a root BOM down to an item : [{ bomId, chain : [edges from the root BOM down to the item] }]
            let climb = function(id, visiting) {

                if(memo.has(id))     return memo.get(id);
                if(visiting.has(id)) return [];

                visiting.add(id);

                let ways = [];

                if(bomIds.has(id)) ways.push({ bomId : id, chain : [] });

                for(let edge of stmt.selectParents.all(gen, id)) {
                    for(let way of climb(edge.parent_id, visiting)) ways.push({ bomId : way.bomId, chain : way.chain.concat([edge]) });
                }

                visiting.delete(id);
                memo.set(id, ways);

                return ways;

            };

            let usages = new Map();

            for(let member of members) {

                for(let way of climb(member, new Set())) {

                    let parents  = way.chain.map(function(edge) { return edge.parent_id; });
                    let names    = parents.map(function(id) { return item(id).number; });
                    let quantity = way.chain.reduce(function(total, edge) { return total * edge.qty; }, 1);
                    let node     = createNode(item(member), way.chain.length ? way.chain[way.chain.length - 1] : null, way.chain.length, parents, names, quantity, fieldIds);

                    if(!usages.has(way.bomId)) usages.set(way.bomId, []);

                    usages.get(way.bomId).push(node);

                }

            }

            let result = [];

            for(let [bomId, nodes] of usages) {

                nodes.sort(function(a, b) { return (a.level - b.level) || a.path.localeCompare(b.path); });

                for(let row of stmt.selectRootsBom.all(gen, bomId)) {

                    let root = rootFromRow(row);

                    // The root itself is no usage, the BOM item referenced by a root (fieldIdItem) is
                    root.usages = nodes.filter(function(node) { return (node.level > 0) || (root.bomItem !== null); });

                    if(root.usages.length > 0) result.push(root);

                }

            }

            result.sort(function(a, b) { return String(a.title).localeCompare(String(b.title)); });

            return { itemRoot : '/api/v3/workspaces/' + item(members[0]).ws_id + '/items/' + family.family_id, roots : result, status : this.getStatus() };

        },

        getStatus : function() {

            let gen   = getActiveGen();
            let build = getBuild();

            return {
                tenant       : tenant,
                available    : true,
                hasData      : (gen > 0),
                state        : getMeta('refresh_state'   , 'idle'),
                lastStarted  : getMeta('refresh_started' , ''),
                lastFinished : getMeta('refresh_finished', ''),
                lastError    : getMeta('refresh_error'   , ''),
                lastKind     : getMeta('refresh_kind'    , ''),
                lastDuration : Number(getMeta('refresh_duration', 0)),
                build        : build,
                fieldIdItem  : build ? (build.fieldIdItem || '') : '',
                roots        : stmt.countRoots.get(gen).count
            };

        },

        close : function() {
            delete handles[file];
            db.close();
        }

    }

}



/* ----- INSPECT CACHE FILES (without opening them for writing, i.e. for the monitoring page) ----- */
function listFiles(folder) {

    folder = folder || FOLDER_CACHE;

    if(!fs.existsSync(folder)) return [];

    return fs.readdirSync(folder).filter(function(name) { return /^bom-cache-.+\.db$/.test(name); });

}
function isCacheFile(name) {

    // The database file and the files SQLite keeps next to it (write-ahead log, shared memory)

    return /^bom-cache-.+\.db(-wal|-shm)?$/.test(name);

}
function getFileSize(file) {

    let size = 0;

    for(let suffix of ['', '-wal', '-shm']) {
        if(fs.existsSync(file + suffix)) size += fs.statSync(file + suffix).size;
    }

    return size;

}
function inspect(fileName, folder) {

    let file   = path.join(folder || FOLDER_CACHE, fileName);
    let result = { file : fileName, exists : fs.existsSync(file), size : 0, hasData : false, roots : 0, items : 0, bomLines : 0, state : '', lastStarted : '', lastFinished : '', lastError : '', lastKind : '', lastDuration : 0, error : '', fieldIdItem : '' };

    if(!result.exists) return result;

    result.size = getFileSize(file);

    if(!isAvailable()) { result.error = sqliteError; return result; }

    let db = null;

    try {

        db = new sqlite.DatabaseSync(file, { readOnly : true });

        let meta = {};

        for(let row of db.prepare('SELECT key, value FROM meta').all()) meta[row.key] = row.value;

        // Files of an earlier version are converted when this server opens them
        if(meta.schema_version !== SCHEMA_VERSION) {
            result.error = 'Format of an earlier version, the cache is built again with the next refresh';
            return result;
        }

        let gen   = Number(meta.active_gen || 0);
        let build = null;

        try { build = JSON.parse(meta.setting_build || 'null'); } catch(error) {}

        result.hasData      = (gen > 0);
        result.fieldIdItem  = build ? (build.fieldIdItem || '') : '';
        result.state        = meta.refresh_state    || 'idle';
        result.lastStarted  = meta.refresh_started  || '';
        result.lastFinished = meta.refresh_finished || '';
        result.lastError    = meta.refresh_error    || '';
        result.lastKind     = meta.refresh_kind     || '';
        result.lastDuration = Number(meta.refresh_duration || 0);
        result.roots        = db.prepare('SELECT COUNT(*) AS count FROM roots WHERE gen = ?').get(gen).count;
        result.items        = db.prepare('SELECT COUNT(*) AS count FROM items WHERE gen = ?').get(gen).count;
        result.bomLines     = db.prepare('SELECT COUNT(*) AS count FROM edges WHERE gen = ?').get(gen).count;

    } catch(error) {

        result.error = error.message;

    } finally {

        if(db !== null) db.close();

    }

    return result;

}
function removeFiles(fileName, folder) {

    // Deletes a cache file that is not in use by this server

    folder = folder || FOLDER_CACHE;

    let file = path.join(folder, path.basename(fileName));

    if(!isCacheFile(path.basename(fileName)) || !/\.db$/.test(fileName)) throw new Error('Not a BOM cache file');
    if(handles.hasOwnProperty(file))                                   throw new Error('The cache file is in use by this server');

    let removed = 0;

    for(let suffix of ['', '-wal', '-shm']) {
        if(fs.existsSync(file + suffix)) { fs.unlinkSync(file + suffix); removed++; }
    }

    return removed;

}
function rootFromRow(row) {

    return {
        link        : row.root_link,
        itemRoot    : row.item_root,
        title       : row.title,
        revision    : row.revision,
        nodeCount   : row.node_count,
        refreshedAt : row.refreshed_at,
        details     : row.details ? JSON.parse(row.details) : {},
        bomItem     : row.bom_item ? JSON.parse(row.bom_item) : null
    }

}



module.exports = {
    isAvailable          : isAvailable,
    getUnavailableReason : getUnavailableReason,
    getSelectedTenant    : getSelectedTenant,
    getEnvironment       : getEnvironment,
    getFileName          : getFileName,
    folder               : FOLDER_CACHE,
    listFiles            : listFiles,
    isCacheFile          : isCacheFile,
    inspect              : inspect,
    removeFiles          : removeFiles,
    open                 : open
}

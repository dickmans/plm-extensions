const express       = require('express');
const router        = express.Router();
const bomCacheAgent = require('../lib/bom-cache-agent');

const { validatePLMSession, validatePLMSystemAdmin } = require('./landing');

router.use(validatePLMSession);


function sendResponse(req, res, response, error) {


    req.session.reload(function(err) {

        let params = [];

        if((typeof req.body !== 'undefined')) {
            if(JSON.stringify(req.body).length > 2) {
                params = req.body;
            } else params = req.query;
        } else params = req.query;

        let result = {
            params  : params,
            url     : req.url,
            data    : [],
            status  : '',
            message : '',
            error   : error   
        }

        if(error) {

            console.log();
            console.log(' ERROR REQUESTING : ' + req.url);

            if(typeof response !== 'undefined') {
                if(typeof response.message !== 'undefined') {
                    console.log(response.message);
                    result.message = response.message;
                }
                if(typeof response.data !== 'undefined') {
                    if(typeof response.data === 'string') {
                        result.message = response.data;
                    } else if(Array.isArray(response.data)) {
                        if(response.data.length > 0) {
                            if('message' in response.data[0]) result.message = response.data[0].message;
                        }
                    } else if(typeof response.data.message !== 'undefined') {
                        result.message = response.data.message;
                    }
                }
            }

            if(result.message !== '') {
                console.log(' ERROR MESSAGE    : ' + result.message);
                console.log();
            }
         
        }
    
        if(typeof response !== 'undefined') {
            let keys = Object.keys(response);
            if(keys.indexOf('status'   ) > -1) result.status    = response.status;
            if(keys.indexOf('data'     ) > -1) result.data      = response.data;
            if(keys.indexOf('timestamp') > -1) result.timestamp = response.timestamp;
        }

        res.json(result);
    
    });

}


/* ----- BOM CACHE : STATUS ----- */
router.get('/status', function(req, res, next) {

    console.log(' ');
    console.log('  /bom-cache/status');
    console.log(' --------------------------------------------');
    console.log();

    sendResponse(req, res, { data : bomCacheAgent.getStatus(), status : 200 }, false);

});


/* ----- BOM CACHE : CACHED TOP LEVEL ITEMS ----- */
router.get('/roots', function(req, res, next) {

    console.log(' ');
    console.log('  /bom-cache/roots');
    console.log(' --------------------------------------------');
    console.log();

    let cache = bomCacheAgent.getCache();

    if(cache === null) return sendResponse(req, res, { data : { message : 'BOM cache is not enabled' }, status : 404 }, true);

    sendResponse(req, res, { data : { products : cache.getRoots(), status : bomCacheAgent.getStatus() }, status : 200 }, false);

});


/* ----- BOM CACHE : CACHED BOM OF A TOP LEVEL ITEM (expanded top down, one node per BOM line with descriptor, dmsId, wsId, number, level, quantity and the bomFields) ----- */
router.get('/bom', function(req, res, next) {

    console.log(' ');
    console.log('  /bom-cache/bom');
    console.log(' --------------------------------------------');
    console.log('  req.query.wsId  = ' + req.query.wsId);
    console.log('  req.query.dmsId = ' + req.query.dmsId);
    console.log('  req.query.link  = ' + req.query.link);
    console.log();

    let cache = bomCacheAgent.getCache();
    let link  = (typeof req.query.link !== 'undefined') ? req.query.link : '/api/v3/workspaces/' + req.query.wsId + '/items/' + req.query.dmsId;

    if(cache === null) return sendResponse(req, res, { data : { message : 'BOM cache is not enabled' }, status : 404 }, true);

    let bomPartsList = cache.getBOM(link);

    if(bomPartsList === null) return sendResponse(req, res, { data : { message : 'No cached BOM found for ' + link }, status : 404 }, true);

    sendResponse(req, res, { data : { root : cache.getRoot(link), bomPartsList : bomPartsList, status : bomCacheAgent.getStatus() }, status : 200 }, false);

});


/* ----- BOM CACHE : WHERE USED (PRODUCTS USING AN ITEM IN ANY REVISION) ----- */
router.get('/where-used', function(req, res, next) {

    console.log(' ');
    console.log('  /bom-cache/where-used');
    console.log(' --------------------------------------------');
    console.log('  req.query.wsId  = ' + req.query.wsId);
    console.log('  req.query.dmsId = ' + req.query.dmsId);
    console.log('  req.query.link  = ' + req.query.link);
    console.log();

    let cache = bomCacheAgent.getCache();

    console.log(cache);

    let link  = (typeof req.query.link !== 'undefined') ? req.query.link : '/api/v3/workspaces/' + req.query.wsId + '/items/' + req.query.dmsId;

    console.log(link);

    if(cache === null) return sendResponse(req, res, { data : { message : 'BOM cache is not enabled' }, status : 404 }, true);

    const whereUsed = cache.whereUsed(link);

    console.log(whereUsed);

    sendResponse(req, res, { data : whereUsed.roots, cache : whereUsed.status, status : 200 }, false);

});


/* ----- BOM CACHE : REFRESH NOW (system administrators only, runs in the background) ----- */
router.post('/refresh', async function(req, res, next) {

    console.log(' ');
    console.log('  /bom-cache/refresh');
    console.log(' --------------------------------------------');
    console.log();

    if(bomCacheAgent.getCache() === null) return sendResponse(req, res, { data : { message : 'BOM cache is not enabled' }, status : 404 }, true);

    if(!(await validatePLMSystemAdmin(req))) return sendResponse(req, res, { data : { message : 'Refreshing the BOM cache requires membership in the Administration [SYSTEM] group' }, status : 403 }, true);

    let status = bomCacheAgent.getStatus();

    if(!status.running) bomCacheAgent.refresh();

    status = bomCacheAgent.getStatus();

    sendResponse(req, res, { data : { started : status.running, status : status }, status : 200 }, false);

});

/* ----- BOM CACHE : REFRESH THE BOM OF A SINGLE TOP LEVEL ITEM (all other cached BOMs remain untouched) ----- */
router.post('/refresh-item', async function(req, res, next) {

    let body   = req.body || {};
    let params = (typeof body.link !== 'undefined' || typeof body.dmsId !== 'undefined') ? body : req.query;

    console.log(' ');
    console.log('  /bom-cache/refresh-item');
    console.log(' --------------------------------------------');
    console.log('  params.wsId  = ' + params.wsId);
    console.log('  params.dmsId = ' + params.dmsId);
    console.log('  params.link  = ' + params.link);
    console.log();

    let link = (typeof params.link !== 'undefined') ? params.link : '/api/v3/workspaces/' + params.wsId + '/items/' + params.dmsId;

    try {
        let product = await bomCacheAgent.refreshItem(link);
        sendResponse(req, res, { data : { product : product, status : bomCacheAgent.getStatus() }, status : 200 }, false);
    } catch(error) {
        sendResponse(req, res, { data : { message : error.message }, status : error.status || 500 }, true);
    }

});


module.exports = router;
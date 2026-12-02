require('./lib/console-buffer').start();

const crypto = require('crypto');

let pathEnvironment = './environment.js';
if (process.argv.length > 2) {
    let fileEnvironment = process.argv[2];
    if(!fileEnvironment.endsWith('.js')) fileEnvironment += '.js';
    pathEnvironment = './environments/' + fileEnvironment;
}

const fs = require('fs');

if ((process.argv.length > 2) && (!fs.existsSync(pathEnvironment))) {

    console.log();
    console.log('  ERROR ! File ' + process.argv[2] + '.js could not be found in folder environments');
    console.log('        ! With the release of December 2025, the former settings file got split in 2 separate files.');
    console.log('        ! While settings.js remains for app configuration, connection settings now are managed in environment.js.');
    console.log('        ! This allows for updates of settings.js from github without overwriting your connection settings.');
    console.log('           ');
    console.log('        ! You can still use one UX server with multiple tenants: Create multiple environment ');
    console.log('        ! files in folder /environments and pass the file to use at server startup.');
    console.log('        ! For example, in order to launch the server with file /environments/adsktenant.js,');
    console.log('        ! you have to start the server with the following command:');
    console.log('        ! npm start adsktenant');
    console.log('        ');
    console.log('  To start your server, create file /environments/' + process.argv[2] + '.js as copy of file environment.js');
    console.log();
    console.log();
  
} else {

    const express     = require('express');
    const session     = require('express-session');
    const path        = require('path');
    const favicon     = require('serve-favicon');
    const morgan      = require('morgan');
    const bodyParser  = require('body-parser');
    const storage     = require('./routes/storage');
    const landing     = require('./routes/landing');
    const plm         = require('./routes/plm');
    const vault       = require('./routes/pdm');
    const aps         = require('./routes/aps');
    const bomCache    = require('./routes/bom-cache');
    const services    = require('./routes/services');
    const monitoring  = require('./routes/monitoring');
    const environment = require(pathEnvironment);
    const app         = express();


    // READ CONFIGURATION SETTINGS
    app.locals.clientId          = process.env.CLIENT_ID           || environment.clientId;
    app.locals.redirectUri       = process.env.REDIRECT_URI        || environment.redirectUri;
    app.locals.tenant            = process.env.TENANT              || environment.tenant;
    app.locals.environment       = pathEnvironment;
    app.locals.settings          = process.env.SETTINGS            || environment.settings;
    app.locals.defaultTheme      = process.env.DEFAULT_THEME       || environment.defaultTheme      || 'dark';
    app.locals.enableCache       = process.env.ENABLE_CACHE        || environment.enableCache       || true;
    app.locals.bomCache          =                                    environment.bomCache          || {};
    app.locals.debugMode         = process.env.DEBUG_MODE          || environment.debugMode         || false;
    app.locals.fusionConnected   = process.env.FUSION_CONNECTED    || environment.fusionConnected   || false;
    app.locals.adminClientId     = process.env.ADMIN_CLIENT_ID     || environment.adminClientId     || '' ;
    app.locals.adminClientSecret = process.env.ADMIN_CLIENT_SECRET || environment.adminClientSecret || '';
    app.locals.ssaAccountId      = process.env.SSA_ACCOUNT_ID      || environment.ssaAccountId      || '';
    app.locals.ssaKeyId          = process.env.SSA_KEY_ID          || environment.ssaKeyId          || '';
    app.locals.ssaPrivateKey     = process.env.SSA_PRIVATE_KEY     || environment.ssaPrivateKey     || '';
    app.locals.vaultGateway      = process.env.VAULT_GATEWAY       || environment.vaultGateway      || '';
    app.locals.vaultName         = process.env.VAULT_NAME          || environment.vaultName         || '';
    app.locals.vaultViewer       = process.env.VAULT_VIEWER        || environment.vaultViewer       || false;
    app.locals.monitoringSecret  = process.env.MONITORING_SECRET   || environment.monitoringSecret  || '';
    app.locals.tenantLink        = 'https://' + app.locals.tenant + '.autodeskplm360.net';
    app.locals.protocol          = process.env.PROTOCOL || app.locals.redirectUri.split('://')[0];
    app.locals.port              = process.env.PORT;
    app.locals.hubId             = '';

    if(typeof app.locals.enableCache     === 'string') app.locals.enableCache     = (app.locals.enableCache.toLowerCase()     === 'true');
    if(typeof app.locals.debugMode       === 'string') app.locals.debugMode       = (app.locals.debugMode.toLowerCase()       === 'true');
    if(typeof app.locals.fusionConnected === 'string') app.locals.fusionConnected = (app.locals.fusionConnected.toLowerCase() === 'true');
    if(typeof app.locals.vaultViewer     === 'string') app.locals.vaultViewer     = (app.locals.vaultViewer.toLowerCase()     === 'true');
    
    if(app.locals.vaultGateway !== '') {
        if(app.locals.vaultGateway.indexOf('http') < 0) {
            app.locals.vaultGateway = 'https://' + app.locals.vaultGateway + '.vg.autodesk.com';
        }
    }

    if(typeof app.locals.port === 'undefined') {
        let redirectSplit = app.locals.redirectUri .split(':');
        if(redirectSplit.length > 2) {
            app.locals.port = redirectSplit[2].split('/')[0];
        }
    } 

    let settings = require('./settings.js');
    let custom   = require('./settings/' + environment.settings);

    mergeSettings(settings, custom);
    removeDisabledServicesFromMenu(settings.menu, settings.server);

    settings.chrome.workspaces = settings.common.workspaceIds;
    
    const sessionStore = new session.MemoryStore();

    app.locals.debugMode    = environment.debugMode;
    app.locals.common       = settings.common;
    app.locals.applications = settings.applications;
    app.locals.menu         = settings.menu;
    app.locals.server       = settings.server;
    app.locals.chrome       = settings.chrome;
    app.locals.colors       = settings.colors;
    app.locals.sessionStore = sessionStore;


    // VIEW ENGINE SETUP
    app.set('views', path.join(__dirname, 'views'));
    app.set('view engine', 'pug');


    // FAVICON & OTHERS
    app.use(favicon(path.join(__dirname, 'public', 'favicon.ico')));
    app.use(morgan('dev'));
    app.use(session({
        secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
        proxy: true,
        resave: false,
        saveUninitialized: false,
        rolling: true,
        store: sessionStore,
        cookie: {
            httpOnly : true,
            sameSite : 'lax',
            secure   : 'auto',          // Secure flag only when the request arrived via HTTPS (also behind a proxy, see proxy: true)
            maxAge   : 90 * 60 * 1000   // 90 minutes, renewed with every request
        }
    }));
    app.use(bodyParser.json({limit: "50mb"}));
    app.use(bodyParser.urlencoded({limit: "50mb", extended: true, parameterLimit:50000}));
    

    // MAINTENANCE MODE
    // Set by /monitoring/api/deploy/update while it pulls the latest code and
    // relaunches the server. Blocks every request (assets included) with a
    // self-contained holding page until the new process comes back online.
    app.locals.maintenance = { active : false, startedAt : null, etaMinutes : 10 };
    app.use(function(req, res, next) {

        if(!app.locals.maintenance.active) return next();

        res.status(503);
        res.set('Retry-After', '60');
        res.render('framework/maintenance', {
            startedAt  : app.locals.maintenance.startedAt,
            etaMinutes : app.locals.maintenance.etaMinutes
        });

    });

    app.use(express.static(path.join(__dirname, 'public')));


    // ROUTING
    app.use('/', landing);
    app.use('/plm', plm);
    app.use('/vault', vault);
    app.use('/aps', aps);
    app.use('/bom-cache', bomCache);
    app.use('/services', services);
    app.use('/storage', storage);
    app.use('/monitoring/api', monitoring);


    // CATCH 404 AND FORWARD TO ERROR HANDLER
    app.use(function(req, res, next) {
        res.locals.message = 'Page not found';
        res.locals.error = { status : 404 };
        res.status(404);
        res.render('framework/error');
    });


    // ERROR HANDLER
    app.use(function(err, req, res, next) {

        // set locals, only providing error in development
        res.locals.message = err.message;
        res.locals.error = req.app.get('env') === 'development' ? err : {};

        err.type        = err?.response?.data?.error             ?? '';
        err.description = err?.response?.data?.error_description ?? '';

        // render the error page
        res.status(err.status || 500);
        res.render('framework/error');

    });

    module.exports = app;

}

function mergeSettings(master, custom) {

    mergeSettingsProperty(master, custom, 'common');
    mergeSettingsProperty(master, custom, 'applications');
    mergeSettingsProperty(master, custom, 'menu');
    mergeSettingsProperty(master, custom, 'server');
    mergeSettingsProperty(master, custom, 'chrome');

    let isFirst   = true;
    let variables = Object.keys(process.env);

    for(let variable of variables) {

        if(variable.startsWith('settings_')) {

            const path    = variable.substring(9);
            const keys    = path.split("_");
            const lastKey = keys.pop();
            const target  = keys.reduce((current, key) => current[key], master);

            target[lastKey] = process.env[variable];            

            if(isFirst) {

                console.log();
                console.log('  Updating settings per environment variables');
                console.log(' --------------------------------------------------------------------------------------------------');

            }

            console.log('  -> exports.' + variable.substring(9).replaceAll('_', '.') + ' = ' + process.env[variable])

            isFirst = false;

        }

    }

    if(!isFirst) console.log();

}
function mergeSettingsProperty(master, custom, property) {

    if(typeof custom[property] === 'undefined') return;

    if(custom[property] === null) {
        master[property] = null;
        return;
    }

    let keysCustom = Object.keys(custom[property]);

    if(keysCustom.length === 0) return;

    if(typeof master[property] === 'undefined') {
        master[property] = custom[property];
    } else if(keysCustom.length > 0) {
        for(let key of keysCustom) {
            let keyProperty = custom[property][key];
            if(!master[property].hasOwnProperty(key)) {
                master[property][key] = keyProperty;
            } else if(Array.isArray(keyProperty)) {  
                if(keyProperty.length === 0) {
                    master[property][key] = keyProperty;
                } else if(typeof keyProperty[0] === 'string') {
                    master[property][key] = keyProperty;
                } else if(keyProperty.length !== master[property][key].length) {
                    master[property][key] = keyProperty;
                } else {
                    for(let indexProperty in keyProperty) {
                        let entry = keyProperty[indexProperty];
                        let arrayKeys = Object.keys(entry);
                        for(let arrayKey of arrayKeys) {
                            master[property][key][indexProperty][arrayKey] = keyProperty[indexProperty][arrayKey];
                        }
                    }
                }
            } else if(typeof keyProperty === 'object'){
                mergeSettingsProperty(master[property], custom[property], key);
            } else {
                master[property][key] = keyProperty;
            }
        }
   } else master[property] = custom[property];

}


// Disable endpoints / services per definition in settings file (see exports.server.servicesEnabled)
function removeDisabledServicesFromMenu(menu, server) {

    for(let column of menu) {
        for(let category of column) {
            for(let index = category.commands.length - 1; index >= 0; index--) {

                let command = category.commands[index];
                let url     = command.url.split('/')[1];
                    url     = url.split('?')[0];

                if(!server.servicesEnabled[url]) {
                    category.commands.splice(index, 1); 
                }
                    
            }
        }
    }

}
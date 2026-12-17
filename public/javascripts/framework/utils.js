let userAccount         = { displayName : '', groupsAssigned : [] };
let urlParameters       = {};
let languageId          = '1';
let username            = '';
let isTablet            = (navigator.userAgent.includes('iPad') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
let isPhone             = (navigator.userAgent.match(/Android/i) || navigator.userAgent.match(/iPhone/i)) !== null;
let isMobile            = (isTablet || isPhone) ;
let applicationFeatures = {}
let dataContextMenu     = {}
let viewerFeatures      = {};
let responseCache       = [];
let allWorkspaces       = [];
let downloadQueue       = [];
let lastTimer           = new Date();


let settings = {}

const includesAny = (arr, values) => values.some(v => arr.includes(v));

const tableDisplayModes = [
    { id : 'table'  , label : 'Standard Layout' },
    { id : 'rotated', label : 'Rotated Table'   },
    { id : 'single' , label : 'Single Record'   }
];


$(document).ready(function() {  

    urlParameters = getURLParameters();
          
         if(theme.toLowerCase() ===   'dark') { $('body').addClass(  'dark-theme'); theme =   'dark'; }
    else if(theme.toLowerCase() ===  'black') { $('body').addClass( 'black-theme'); theme =  'black'; }
    else if(theme.toLowerCase() === 'fusion') { $('body').addClass('fusion-theme'); theme = 'fusion'; }
    else if(theme.toLowerCase() ===   'blue') { $('body').addClass(  'blue-theme'); theme =   'blue'; }
    else                                      { $('body').addClass( 'light-theme'); theme =  'light'; }

    isPhone = (urlParameters.platform === 'phone') || isPhone;

    beforeApplicationStart();
    insertAvatar();  
    enableTabs();
    enablePanelToggles();
    setFormEvents();

    $('#header-logo' ).click(function() { reloadPage(true); });
    $('#header-title').click(function() { reloadPage(false); });

    if(isPhone ) $('body').addClass('platform-phone'  );
    if(isTablet) $('body').addClass('platform-tablet' );
    if(isMobile) $('body').addClass('platform-mobile' );
    else         $('body').addClass('platform-desktop');

});
function beforeApplicationStart() {

    // Override this function to insert custom code befor applcation start
    // You can update object config to modify application settings on demand
    // To interrupt further page loading, you may render an error page:
    // document.location.href = '../error-loading';

}


// Validate System Admin permission
function validateSystemAdminAccess(callback) {

    showStartupDialog();

    $.get('/plm/groups-assigned', {}, function (response) {

        let isSystemAdmin = false;

        for(let group of response.data) {
            if(group.shortName === 'Administration [SYSTEM]') isSystemAdmin = true;
        }

        if(!isSystemAdmin) {
            showErrorMessage('Not Permitted', 'This feature requires system admin privileges');
        } else {
            hideStartupDialog();
        }
        callback(isSystemAdmin);

    });

}


// Login as System Admin if permitted
function getSystemAdminSession(callback) {

    showStartupDialog();

    $.get('/plm/groups-assigned', {}, function (response) {

        let isSystemAdmin = false;

        for(let group of response.data) {
            if(group.shortName === 'Administration [SYSTEM]') isSystemAdmin = true;
        }

        if(!isSystemAdmin) {
            showErrorMessage('Not Permitted', 'This feature requires system admin privileges');
            callback(isSystemAdmin);
        } else {
            $.get('/plm/login-admin', {}, function (response) {
                if(response.error) {
                    showStartupError({
                        title   : 'System Admin access required',
                        details : 'Failed to login with system admin privileges. Please review the Admin Client ID and Admin Client Secret in your environments file.',
                    });
                } else {
                    $('#startup').fadeOut();
                    $('body').children().removeClass('hidden');
                    callback(true);
                }
            });
        }

    });

}


// Get list of disabled features
function getFeatureSettings(app, requests, callback) {

    if(isBlank(config)) showErrorMessage('Improper Application Configuration', 'Your server configuration does not include the required profile settings to launch this application (config.' + app + '). Please contact your administrator.')
    
    else if(config.length === 0) {
        
        $('body').children().removeClass('hidden');
        getFeatureSettingsDone();
        callback();

    } else {

        let includesGroups = false;

        if(!isBlank(config.applicationFeatures)) applicationFeatures = config.applicationFeatures;
        if(!isBlank(config.viewerFeatures))      viewerFeatures      = config.viewerFeatures; 
        if(!isBlank(config.sharedCache))         includesGroups      = true; 

        for(let applicationFeature of Object.keys(applicationFeatures)) {
            if(typeof applicationFeatures[applicationFeature] === 'object') {
                includesGroups = true;
                break;
            }
        }
        
        for(let viewerFeature of Object.keys(viewerFeatures)) {
            if(typeof viewerFeatures[viewerFeature] === 'object') {
                includesGroups = true;
                break;
            }
        }

        if(includesGroups) requests.push($.get('/plm/groups-assigned', { useCache : true }));

        if(requests.length === 0) {

            getFeatureSettingsDone();
            callback();

        } else {

            showStartupDialog();

            Promise.all(requests).then(function(responses) {

                if(includesGroups) {
                    for(let group of responses[responses.length - 1].data) userAccount.groupsAssigned.push(group.shortName);
                }

                for(let applicationFeature of Object.keys(applicationFeatures)) {
                    if(typeof applicationFeatures[applicationFeature] === 'object') {
                        applicationFeatures[applicationFeature] = includesAny(userAccount.groupsAssigned, applicationFeatures[applicationFeature]);
                    }
                }

                for(let viewerFeature of Object.keys(viewerFeatures)) {
                    if(typeof viewerFeature[viewerFeature] === 'object') {
                        viewerFeature[viewerFeature] = includesAny(userAccount.groupsAssigned, viewerFeature[viewerFeature]);
                    }
                }

                if(!isBlank(config.sharedCache)) {
                    if(!userAccount.groupsAssigned.includes(config.sharedCache)) config.sharedCache = '';
                }

                $('body').children().removeClass('hidden');
                getFeatureSettingsDone();
                callback(responses);

            });

        }
    }

}
function getFeatureSettingsDone() {

    $('#startup').remove();

}


// Get Vault ID
function getVaultId(callback) {

    showStartupDialog();

    $.get('/vault/id', function(response) {

        if(response.success) {
            hideStartupDialog();
            if(typeof callback !== 'undefined') callback();
        } else {
            showStartupError({
                title        : 'No Vault Connection',
                details      : 'Please forward this message to your administrator :<br/>' + response.message
            });
        }

    });
    
}


// Startup Dialog Elements
function showStartupDialog() {

    $('body').children().addClass('hidden');

    let elemStartup = $('#startup');

    if(elemStartup.length === 0) {

        $('<div></div>').appendTo('body')
            .attr('id', 'startup')
            .addClass(getSurfaceLevel($('body')));

        $('<div></div>').appendTo($('#startup'))
            .attr('id', 'startup-logo');

    } 

}
function hideStartupDialog() {

    $('#startup').remove();
    $('#startup-logo').remove();
    $('body').children().removeClass('hidden');

}


// Startup Error Message
function showStartupError(params) {

    if(isBlank(params)) params = {};

    let icon         = params.icon         || 'icon-info';
    let title        = params.title        || 'Missing Data';
    let details      = params.details      || '';
    let instructions = params.instructions || '';

    $('body').children().addClass('hidden');

    let elemParent = $('<div></div>').appendTo('body')
        .attr('id', 'startup-error')
        .addClass('pos-abs-max')
        .addClass(getSurfaceLevel($('body')));

    let elemWrapper = $('<div></div>').appendTo(elemParent).addClass('startup-error-wrapper');

    let elemHeader = $('<div></div>').appendTo(elemWrapper).addClass('startup-error-header');
    $('<div></div>').appendTo(elemHeader).addClass('startup-error-icon').addClass('icon').addClass(icon);
    $('<div></div>').appendTo(elemHeader).addClass('startup-error-title').html(title);
    
    $('<div></div>').appendTo(elemWrapper).addClass('startup-error-details').html(details);
    $('<div></div>').appendTo(elemWrapper).addClass('startup-error-instructions').html(instructions);
    
    let elemActions = $('<div></div>').appendTo(elemWrapper).addClass('startup-error-actions')

    $('<div></div>').appendTo(elemActions)
        .addClass('button')
        .addClass('default')
        .html('Reload')
        .click(function() {
            document.location.href = document.location.href;
        })

}


// Insert Main Menu to switch utilities
function insertMenu() {

    if(menu.length === 0) return;

    let curUrl   = document.location.href;
    let showMenu = false;
    let endpoint = curUrl.split('/').pop();
        endpoint = endpoint.split('?')[0];
    
    for(let column of menu) {
        for(let category of column) {
            for(let command of category.commands) {
                if(command.url.indexOf('/' + endpoint) === 0) {
                    showMenu = true;
                    break;
                }
            }
        }
    }

    if(!showMenu) return;

    $(document).click(function() { $('#menu').fadeOut(150); })

    $('<div></div>').insertBefore($('#header-logo'))
        .attr('id', 'menu-button')
        .addClass('icon')
        .addClass('icon-menu')
        .addClass('button')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            $('#menu').fadeIn(150);
        });

    let elemMenu = $('<div></div>').appendTo($('body'))
        .attr('id', 'menu')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();     
        })

    $('<div></div>').appendTo(elemMenu)
        .attr('id', 'menu-icon')
        .addClass('icon')
        .addClass('icon-menu')
        .click(function() {
            $('#menu').fadeOut(150);
        });


    $.get('/plm/groups-assigned', { useCache : true }, function(response) {
        let isAdmin = false;
        for(let group of response.data) {
            if(group.shortName === 'Administration [SYSTEM]') {
                isAdmin = true;
                break;
            }
        }
        insertMenuContents(elemMenu, 'menu-columns', isAdmin);
    });

}
function insertMenuContents(elemParent, id, isAdmin) {

    if(typeof isAdmin === 'undefined') isAdmin = true;

    let elemColumns = $('<div></div>').appendTo(elemParent).attr('id', id);
    let idParent    = elemParent.attr('id');
    
    if(idParent === 'menu') elemColumns.addClass('box-shadow');

    for(let column of menu) {

        let elemColumn = $('<div></div>').appendTo(elemColumns);
        let first      = true;

        for(let category of column) {

            let adminsOnly = category.adminsOnly || false;

            if(!adminsOnly || isAdmin) {

                let elemTitle = $('<div></div>').appendTo(elemColumn)
                    .addClass('menu-title')
                    .html(category.label);

                if(!first) elemTitle.css('margin-top', '20px');

                let elemCommands = $('<div></div>').appendTo(elemColumn)
                    .addClass('menu-commands');

                for(let command of category.commands) {

                    command.adminsOnly = command.adminsOnly || false;

                    if(!command.adminsOnly || isAdmin) {

                        let elemCommand = $('<div></div>').appendTo(elemCommands)
                            .addClass('menu-command')
                            .attr('data-url', command.url)
                            .click(function(e) {
                                clickMenuCommand($(this));
                            });

                        $('<div></div>').appendTo(elemCommand)
                            .addClass('menu-command-icon')
                            .addClass('icon')
                            .addClass(command.icon);

                        let elemCommandName = $('<div></div>').appendTo(elemCommand)
                            .addClass('menu-command-name');

                        $('<div></div>').appendTo(elemCommandName)
                            .addClass('menu-command-title')
                            .html(command.title);

                        $('<div></div>').appendTo(elemCommandName)
                            .addClass('menu-command-subtitle')
                            .html(command.subtitle);

                    }

                }

                first = false;

            }

        }
    }

    let elemLastColumn = elemColumns.children().first();

    $('<div></div>').appendTo(elemLastColumn)
        .addClass('button')
        .addClass('with-icon')
        .addClass('icon-home')
        .css('margin', '32px 10px 0px 10px')
        .css('gap', '6px')
        .css('padding', '12px')
        .html('Fusion Manage Home')
        .click(function() {
            document.location.href = 'https://' + tenant + '.autodeskplm360.net';
        });

}
function clickMenuCommand(elemCommand) {

    let url        = elemCommand.attr('data-url');
    let location   = document.location.href.split('?');
    let newParams  = (url.indexOf('?') > -1) ? url.split('?')[1].split('&') : [];
    let keepParams = ['theme']

    if(location.length > 1) {
        
        let curParams = location[1].split('&');

        for(let curParam of curParams) {

            let curName = curParam.split('=')[0];
            let add = keepParams.includes(curName);

            for(let newParam of newParams) {

                let newName = newParam.split('=')[0];

                if(newName.toLowerCase() === curName.toLowerCase()) {
                    add = false;
                    break;
                }

            }

            if(add) {
                url += (url.indexOf('?') > 0) ? '&' : '?';
                url += curParam;
            }

        }
    }

    document.location.href = url;

}
function insertContextMenuEntries(link) {

    let contextMenu  = [];
    let workspaces   = dataContextMenu.workspaces;
    let wsId         = Number(link.split('/')[4]);
    let elemColumns  = $('#menu-columns')
    let elemColumn   = $('#menu-context-actions');

    if(elemColumn.length === 0) {
        elemColumn = $('<div></div>').addClass('menu-context-actions').attr('id', 'menu-context-actions');
    } else elemColumn.html('');

    let elemCommands = $('<div></div>').addClass('menu-commands').appendTo(elemColumn);

    $('<div></div>').addClass('menu-title').html('Context Utilities').prependTo(elemColumn);

    for(let button of dataContextMenu.buttons) {

        let validWorkspaces = [];

        for(let ws of button.workspaces) validWorkspaces.push(dataContextMenu.workspaces[ws]);

        if(validWorkspaces.includes(wsId)) {
            insertContextMenuCommand(elemCommands, button);
        }

    }

    elemColumn.attr('data-link' , link);
    elemColumn.attr('data-wsid' , wsId);
    elemColumn.attr('data-dmsid', (link.split('/')[6]));

    if(elemCommands.children().length > 0) {

        insertContextMenuCommand(elemCommands, { url : '', label : 'Open in Fusion Manage' });

        elemColumn.prependTo(elemColumns);

    }

}
function insertContextMenuCommand(elemCommands, command) {

    let elemCommand = $('<div></div>').appendTo(elemCommands)
        .addClass('menu-command')
        .addClass('menu-context-action')
        .addClass('button')
        .addClass('with-icon')
        .addClass('icon-')
        .attr('data-url', command.url)
        .click(function(e) {
            clickContxtMenuCommand($(this), false);
        });

    $('<div></div>').appendTo(elemCommand)
        .addClass('menu-command-title')
        .html(command.label);

    $('<div></div>').appendTo(elemCommand)
        .addClass('menu-command-popup')
        .addClass('icon')
        .addClass('icon-open')
        .attr('title', 'Open in new tab')
        .click(function (e) {
            e.preventDefault();
            e.stopPropagation();
            clickContxtMenuCommand($(this), true);
        });

}
function clickContxtMenuCommand(elemClicked, openInPopup) {

    let elemCommand = elemClicked.closest('.menu-context-action');
    let elemColumn  = $('#menu-context-actions');
    let url         = elemCommand.attr('data-url');

    if(url === '') {
        openItemByLink(elemColumn.attr('data-link'), openInPopup);
        return;
    }

    let location    = document.location.href.split('?');
    let newParams   = (url.indexOf('?') > -1) ? url.split('?')[1].split('&') : [];
    let keepParams  = ['theme'];
    let elemMenu    = $('#menu-context-actions');

    if(location.length > 1) {
        
        let curParams = location[1].split('&');

        for(let curParam of curParams) {

            let curName = curParam.split('=')[0];
            let add = keepParams.includes(curName);

            for(let newParam of newParams) {

                let newName = newParam.split('=')[0];

                if(newName.toLowerCase() === curName.toLowerCase()) {
                    add = false;
                    break;
                }

            }

            if(add) {
                url += (url.indexOf('?') > 0) ? '&' : '?';
                url += curParam;
            }

        }
    }

    url += '&wsId='  + elemMenu.attr('data-wsid');
    url += '&dmsId=' + elemMenu.attr('data-dmsid');

    if(openInPopup) {
        window.open(url);
        $('#menu').fadeOut(150);
    } else {
        showStartupDialog();
        document.location.href = url;
    }

}
function removeContextMenuEntries() {

    $('#menu-context-actions').remove();

}


// Insert Subtitle Reference
function insertHeaderSubtitleWithReference(headerSubtitle, title, link, prepend, separator) {

    prepend   = prepend   || true;
    separator = separator || '/';

    let elemSubtitle  = $('#header-subtitle');
    let elemSeparator = $('<span></span>').addClass('header-subtitle-separator').html(separator);

    elemSubtitle.html(headerSubtitle);

    if(title !== '') {

        let elemReference = $('<span></span>')
            .addClass('header-subtitle-reference')
            .html(title);

        if(prepend) {
            elemReference.prependTo(elemSubtitle);
            if(separator !== '') elemSeparator.insertAfter(elemReference);
        } else {
            elemReference.appendTo(elemSubtitle);
            if(separator !== '') elemSeparator.insertBefore(elemReference);
        }

        if(link !== '') {
            elemReference.attr('data-link', link)          
                .click(function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    openItemByLink($(this).attr('data-link'));
                });    
        }

    }

}


// Cache Status Indicator Feature
function insertCacheStatusIndicator() {

    let elemIndicator = $('#header-cache-status-indicator');

    if(elemIndicator.length === 0) {

        $('<div></div>').insertBefore($('#header-avatar'))
            .attr('id', 'header-cache-status-indicator')
            .addClass('icon')
            .addClass('filled')
            .click(function() {
                if($(this).hasClass('warning')) {
                    document.location.href = document.location.href;
                }
            });

    }

    setCacheStatusIndicator('pending');

}
function updateCacheStatusIndicator(id, url, params, data, timestamp) {

    if(!settings[id].useCache) return;

    let elemCacheStatusIndicator = $('#header-cache-status-indicator');

    if(elemCacheStatusIndicator.length === 0) return;

    if(!isBlank(timestamp)) {

        let now = new Date().getTime();

        if((now - timestamp) < 60000) { // accept cache that got generated in the last minute
            setCacheStatusIndicator('success');
            return;
        }

    }

    params.useCache    = false;
    params.updateCache = true;

    $.get(url, params, function(responseLive) {

        let matchNodes = (JSON.stringify(data.nodes) === JSON.stringify(responseLive.data.nodes));
        let matchEdges = (JSON.stringify(data.edges) === JSON.stringify(responseLive.data.edges));

        if(matchNodes && matchEdges) {
               setCacheStatusIndicator('success');
        } else {
            setCacheStatusIndicator('warning');
        }

    });

}
function setCacheStatusIndicator(result) {

    let elemCacheStatusIndicator = $('#header-cache-status-indicator');

    elemCacheStatusIndicator.removeClass('pending').removeClass('warning').removeClass('succes');

    if(elemCacheStatusIndicator.length === 0) return;

    if(result == 'pending') {

        elemCacheStatusIndicator.addClass('pending').attr('title', 'Using cached data for best performance. Comparison against live data will be performed afterwards in bacckground.');

    } else if(result == 'warning') {

        elemCacheStatusIndicator.addClass('warning').attr('title', 'Cached data is outdated. Click this icon to refresh the page (recommended)');

    } else {

        elemCacheStatusIndicator.addClass('success').attr('title', 'Cached data is valid');

    }

}


// Set user profile picture
function insertAvatar() {

    let elemAvatar = $('#header-avatar');

    if(elemAvatar.length === 0) return;

    $.get('/plm/me', { useCache : false }, function(response) {

        userAccount.displayName  = response.data.displayName;
        userAccount.email        = response.data.email;
        userAccount.organization = response.data.organization;
        userAccount.fullName     = response.data.fullName;
        userAccount.userId       = response.data.userId;
        userAccount.userNumber   = response.data.userNumber;

        if(isBlank(response.data.image.large)) {

            elemAvatar.addClass('icon').addClass('icon-user').addClass('filled');

        } else {

            elemAvatar.html('')
                .addClass('no-icon')
                .attr('title', response.data.displayName + ' @ ' + tenant)
                .css('background', 'url(' + response.data.image.large + ')')
                .css('background-position', 'center')
                .css('background-size', elemAvatar.css('height'));

        }

        insertAvatarDone(response.data);

    });

}
function insertAvatarDone(data) {}


// Insert Rich Text Editor elements
function insertRichTextEditor(elemParent, value, params, classNameOfChangedElement) {

    if(isBlank(params)) {

        params = {
            styles : true,
            font   : true,
            links  : true,
            insert : true,
            color  : true,
            back   : true,
            indent : true,
            table  : true
        };

    } else {

        if(isBlank(params.styles)) params.styles = true;
        if(isBlank(params.font  )) params.font   = true;
        if(isBlank(params.links )) params.links  = true;
        if(isBlank(params.insert)) params.insert = true;
        if(isBlank(params.color )) params.color  = true;
        if(isBlank(params.back  )) params.back   = true;
        if(isBlank(params.indent)) params.indent = true;
        if(isBlank(params.table )) params.table  = true;

    }

    let elemInput = $('<div></div>').appendTo(elemParent)
        .html(value)
        .addClass('rte-input')
        .attr('data-class-name-changed-element', classNameOfChangedElement)
        .attr('contenteditable', true);


    let elemToolbar = $('<div></div>').appendTo(elemParent).addClass('rte-toolbar');

    if(params.styles) {

        let elemStyles = $('<select></select>').appendTo(elemToolbar)
            .addClass('button')
            .on('change', function() {
                setRTEFormat($(this), 'formatBlock', $(this).val());
            });        

        $('<option></option>').appendTo(elemStyles).attr('value', 'h1').html('Heading 1');
        $('<option></option>').appendTo(elemStyles).attr('value', 'h2').html('Heading 2');
        $('<option></option>').appendTo(elemStyles).attr('value', 'h3').html('Heading 3');
        $('<option></option>').appendTo(elemStyles).attr('value', 'h4').html('Heading 4');
        $('<option></option>').appendTo(elemStyles).attr('value', 'p').html('Paragraph');

    }

    if(params.font) {

        insertRichTextEditorButton(elemToolbar, 'icon-bold'          , 'Bold'         , 'bold');
        insertRichTextEditorButton(elemToolbar, 'icon-underline'     , 'Underline'    , 'underline');
        insertRichTextEditorButton(elemToolbar, 'icon-strike-through', 'Strikethrough', 'strikeThrough');
        insertRichTextEditorButton(elemToolbar, 'icon-remove-format' , 'Remove Format', 'removeFormat');

    }

    if(params.links) {

        $('<div></div>').appendTo(elemToolbar)
            .addClass('button')
            .addClass('icon')
            .addClass('icon-link')
            .attr('title', 'Paste Link')
            .click(function() {
                let clipboard = navigator.clipboard.readText();
                clipboard.then(function(link) {
                    setRTEFormat($(this), 'createLink', link);
                });
            });

        insertRichTextEditorButton(elemToolbar, 'icon-disconnect'     , 'Remove Link'    , 'unlink');

    }

    if(params.insert) {

        insertRichTextEditorButton(elemToolbar, 'icon-list'           , 'Insert Bulleted List'  , 'insertUnorderedList');
        insertRichTextEditorButton(elemToolbar, 'icon-bom'            , 'Insert Numbered List'  , 'insertOrderedList');
        insertRichTextEditorButton(elemToolbar, 'icon-horizontal-rule', 'Insert Horizontal Rule', 'insertHorizontalRule');

    }

    if(params.color) {

        insertRichTextEditorButtonColor(elemToolbar, '#ee4400');
        insertRichTextEditorButtonColor(elemToolbar, '#ffa600');
        insertRichTextEditorButtonColor(elemToolbar, '#8fc844');
        insertRichTextEditorButtonColor(elemToolbar, '#0696d7');

        elemToolbar.children().last().addClass('last');

    }

    if(params.back) {

        insertRichTextEditorButtonBackground(elemToolbar, '#ee4400');
        insertRichTextEditorButtonBackground(elemToolbar, '#ffa600');
        insertRichTextEditorButtonBackground(elemToolbar, '#8fc844');
        insertRichTextEditorButtonBackground(elemToolbar, '#0696d7');  
        
        elemToolbar.children().last().addClass('last');

    }

    if(params.indent) {

        insertRichTextEditorButton(elemToolbar, 'icon-indent' , 'Indent' , 'indent' );
        insertRichTextEditorButton(elemToolbar, 'icon-outdent', 'Outdent', 'outdent');

    }

    if(params.table) {

        insertRichTextEditorButtonTable(elemToolbar, 'icon-table-alt', 'Insert Table').click(function() {
            
            let table = '<table><tbody>';
            for (let row = 0; row < 3; row += 1) {
                table += '<tr>';
                for (let column = 0; column < 3; column += 1) {
                    table += `<td>&nbsp;</td>`;
                }
                table += '</tr>';
            }
            table += '</tbody></table><p><br></p>';
            setRTEFormat($(this), 'insertHTML', table);

        });

        insertRichTextEditorButtonTable(elemToolbar, 'icon-add-left', 'Add Column Left').click(function() {
            
            let activeCell = getRichtTextEditorActiveTableCell();
            let index      = activeCell.index();
            let elemTable  = activeCell.closest('table');

            elemTable.find('tr').each(function() {

                let elemRow = $(this);
                let elemCell = $('<td></td>').html('&nbsp;');
                let elemRef = elemRow.children().eq(index);

                elemCell.insertBefore(elemRef);

            });

        });

        insertRichTextEditorButtonTable(elemToolbar, 'icon-add-right', 'Add Column Right').click(function() {
            
            let activeCell = getRichtTextEditorActiveTableCell();
            let index      = activeCell.index();
            let elemTable  = activeCell.closest('table');

            elemTable.find('tr').each(function() {

                let elemRow = $(this);
                let elemCell = $('<td></td>').html('&nbsp;');
                let elemRef = elemRow.children().eq(index);

                elemCell.insertAfter(elemRef);

            });

        });

        insertRichTextEditorButtonTable(elemToolbar, 'icon-add-above', 'Add Row Above').click(function() {
            
            let activeCell = getRichtTextEditorActiveTableCell();
            let elemCur   = activeCell.closest('tr');
            let elemNew   = elemCur.clone();

            elemNew.find('td').each(function() { $(this).html('&nbsp;'); });
            elemNew.insertBefore(elemCur);

        });

        insertRichTextEditorButtonTable(elemToolbar, 'icon-add-below', 'Add Row Below').click(function() {
            
            let activeCell = getRichtTextEditorActiveTableCell();
            let elemCur   = activeCell.closest('tr');
            let elemNew   = elemCur.clone();

            elemNew.find('td').each(function() { $(this).html('&nbsp;'); });
            elemNew.insertAfter(elemCur);

        });

        insertRichTextEditorButtonTable(elemToolbar, 'icon-delete-row', 'Delete Row').click(function() {
            
            let activeCell = getRichtTextEditorActiveTableCell();
            let elemRow   = activeCell.closest('tr');

            elemRow.remove();

        });

        insertRichTextEditorButtonTable(elemToolbar, 'icon-delete-column', 'Delete Column').click(function() {
            
            let activeCell = getRichtTextEditorActiveTableCell();
            let index      = activeCell.index();
            let elemTable  = activeCell.closest('table');

            elemTable.find('tr').each(function() {
                $(this).children().eq(index).remove();
            });

        });

        insertRichTextEditorButtonTable(elemToolbar, 'icon-delete-selection', 'Delete Table').click(function() {
            
            let activeCell = getRichtTextEditorActiveTableCell();
            let elemTable  = activeCell.closest('table');

            elemTable.remove();

        });

    }

    return elemInput;

}
function insertRichTextEditorButton(elemToolbar, icon, title, command) {

    $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('icon')
        .addClass(icon)
        .attr('title', title)
        .click(function() {
            setRTEFormat($(this), command, null);
        });

}
function insertRichTextEditorButtonColor(elemToolbar, color) {

    $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('color')
        .css('color', color)
        .attr('title', 'Select text color')
        .html('A')
        .click(function() {
            setRTEFormat($(this), 'foreColor', color);
        });

}
function insertRichTextEditorButtonBackground(elemToolbar, color) {

    let elemText = $('<div>A</div>').css('background', color)

    $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('background')
        .attr('title', 'Select background color')
        .append(elemText)
        .click(function() {
            setRTEFormat($(this), 'backColor', color);
        });

}
function insertRichTextEditorButtonTable(elemToolbar, icon, title) {

    let elemButton = $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('icon')
        .addClass(icon)
        .attr('title', title);

    return elemButton;

}
function setRTEFormat(elemClicked, format, value) {

    let elemInput = elemClicked.parent().siblings('.rte-input');
    let className = elemInput.attr('data-class-name-changed-element');

    elemInput.focus();

    if(format !== null) document.execCommand(format, false, value || null);

    if(!isBlank(className)) {
        let elemChanged = elemInput.closest('.' + className);
        if(elemChanged.length > 0) elemChanged.addClass('changed');
    }

}
function getRichtTextEditorActiveTableCell() {

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return null;

    let node = selection.anchorNode;
    if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;

    let result = node ? node.closest('td, th') : null;

    return $(result);

}


// Validate required inputs
function hasRequiredInput(elemInput, text) {

    if(elemInput.length === 0) return false;

    elemInput.siblings('.missing-text').remove();

    if(elemInput.val() === '') {

        elemInput.addClass('missing-input');

        let elemText = $('<div></div>').insertAfter(elemInput)
            .addClass('missing-text')    
            .html(text);

        return false;

    } else {

        elemInput.removeClass('missing');
        return true;

    }

}


// Reset current page
function reloadPage(ret) {

    if(ret && (document.location.href !== document.referrer)) {
        document.location.href = document.referrer;
    } else {
        document.location.href = document.location.href;
    }

}


// Parse URL options and return JSON
function getURLParameters() {

    let result = {
        link       : '',
        wsId       : (typeof wsId       === 'undefined') ? ((typeof  wsid === 'undefined') ? '' :  wsid) :  wsId,
        dmsId      : (typeof dmsId      === 'undefined') ? ((typeof dmsid === 'undefined') ? '' : dmsid) : dmsId,
        descriptor : (typeof descriptor === 'undefined') ? '' : descriptor,
        number     : (typeof number     === 'undefined') ? '' : number,
        type       : (typeof type       === 'undefined') ? '' : type,
    };
    
    if(result.wsId !== '') {
        if(result.dmsId !== '') {
            result.link = '/api/v3/workspaces/' + result.wsId + '/items/' + result.dmsId;
        }
    }

    let params = document.location.href.split('?');

    if(params.length > 1) {

        params = params[1].split('&');

        for(let param of params) {

            let split = param.split('=');
            let key   = split[0].toLowerCase();

            if(key == 'options') {
                if(split[1] !== '') {
                    let options = split[1].split(',');
                    for(let option of options) {
                        let temp = option.split(':');
                        if(temp.length = 2) {
                            key = option[0].toLowerCase();
                            result[temp[0].toLowerCase()] = temp[1];
                        }
                    }
                }
            } else result[key] = split[1];

        }

    }

    return result;

}


// Update value of defined URL parameter
function updateURLParameter(url, parameter, value, updateLocation) {

    if(isBlank(url)) url = document.location.href;

    const parsedUrl = new URL(url);

    parsedUrl.searchParams.set(parameter, value);

    if(updateLocation) window.history.replaceState(null, null, parsedUrl.toString()); 

    return parsedUrl.toString();

}


// Update value of defined URL parameter
function updateURLLink(link, updateLocation) {

    updateLocation = updateLocation || true;

    let url       = document.location.href;
    let parsedUrl = new URL(url);

    if(!isBlank(link)) {

        parsedUrl.searchParams.set( 'wsid', link.split('/')[4]);
        parsedUrl.searchParams.set('dmsid', link.split('/')[6]);

    } else {

        parsedUrl.searchParams.delete( 'wsid');
        parsedUrl.searchParams.delete('dmsid');

    }

    if(updateLocation) window.history.replaceState(null, null, parsedUrl.toString()); 

    return parsedUrl.toString();

}


// Validate if given variable is null or empty
function isBlank(value) {

    if(typeof value === 'undefined') return true;
    if(       value === null       ) return true;
    if(       value === ''         ) return true;

    return false;

}
function isEmpty(value) {

    if(typeof value === 'undefined') return true;
    if(       value === null       ) return true;

    return false;

}


// Sort array by defined key
function sortArray(array, key, type, direction) {

    if(typeof type      === 'undefined') type      = 'string';
    if(typeof direction === 'undefined') direction = 'ascending';

    array.sort(function(a, b){

        let valueA = a[key], valueB = b[key];
        let result = 0;

        switch(type.toLowerCase()) {

            case 'string':
                valueA = a[key].toLowerCase();
                valueB = b[key].toLowerCase();
                if (valueA < valueB) result = -1;
                else if (valueA > valueB) result = 1;                
                break;
            
            case 'integer':
            case 'number':
                valueA = Number(valueA);
                valueB = Number(valueB);
                result = valueA - valueB;
                break;

            case 'float':
                valueA = parseFloat(valueA);
                valueB = parseFloat(valueB);
                result = valueA - valueB;
                break;

            case 'level':
                result = sortTreeLevels(valueA, valueB);
                break;                

        }

        return (direction === 'ascending') ? result : -result;

    });

}
function sortTreeLevels(a, b) {

    let partsA = String(a).split('.').map(Number);
    let partsB = String(b).split('.').map(Number);
    let len    = Math.max(partsA.length, partsB.length);

    for (var i = 0; i < len; i++) {
        let numA = partsA[i] || 0;
        let numB = partsB[i] || 0;
        if (numA !== numB) return numA - numB;
    }

    return 0;

}


// Compare any value (numeric, string, alphanumeric)
function compareValues(a, b) {

    // returns  1 if a > b
    // returns  0 if a = b
    // returns -1 if a < b

    return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
    
}


// Validate if string is JSON
function isJSON(str) {
    try {
        return (JSON.parse(str) && !!str);
    } catch (e) {
        return false;
    }
}


// Sort JSON by key names
function sortJSON(obj) {

    if (Array.isArray(obj)) {
        return obj.map(sortJSON);
    }

    if (obj !== null && typeof obj === "object") {
        return Object.keys(obj)
            .sort()
            .reduce((result, key) => {
                result[key] = sortJSON(obj[key]);
                return result;
            }, {});
    }

    return obj;

}



// Get date from string property value
function getDateFromString(string) {

    let value = string.split(' ')[0].split('-');

    return new Date(value[0], Number(value[1]) - 1, value[2]);

}


// Get day of the year
function getDayOfYear(date = new Date()) {
    
    const start = new Date(date.getFullYear(), 0, 1);
    const diff  = date - start;
    
    return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;

}


// Format file size to convenient format
function formatFileSize(bytes) {

    if (bytes < 1024) return `${bytes} B`;

    const units = ['KB', 'MB', 'GB', 'TB'];
    let size    = bytes / 1024;
    let unit    = units[0];

    for (let i = 1; size >= 1024 && i < units.length; i++) {
        size /= 1024;
        unit = units[i];
    }

    return `${size.toFixed(size < 10 ? 1 : 0)} ${unit}`;

}


// Determine browser language
function getBrowserLanguage() {

    switch(navigator.language.toLowerCase()) {
        case 'es'   :   languageId = '2'; break;
        case 'es-es':   languageId = '2'; break;
        case 'fr'   :   languageId = '3'; break;
        case 'fr-fr':   languageId = '3'; break;
        case 'de'   :   languageId = '4'; break;
        case 'de-de':   languageId = '4'; break;
    }

}


// Insert standard UI Elements
function appendProcessing(id, hidden) {

    if(isBlank(hidden)) hidden = true;

    let elemParent = $('#' + id);

    let elemProcessing = $('<div></div>').appendTo(elemParent)
        .addClass('processing')
        .attr('id', id + '-processing');

    if(hidden) elemProcessing.hide();

    $('<div></div>').addClass('bounce1').appendTo(elemProcessing);
    $('<div></div>').addClass('bounce2').appendTo(elemProcessing);
    $('<div></div>').addClass('bounce3').appendTo(elemProcessing);

    return elemProcessing;

}
function appendViewerProcessing(id, hidden) {

    if(isBlank(id)) id = 'viewer';
    if(isBlank(hidden)) hidden = true;

    let elemViewer = $('#' + id);
    
    if(elemViewer.length === 0) return;
    
    let elemWrapper = $('<div></div>').insertAfter(elemViewer)
        .attr('id', id + '-processing')
        .addClass('viewer-processing')
        .addClass('viewer');
    
    let elemProcessing = $('<div></div>').appendTo(elemWrapper)
        .addClass('processing');

    $('<div></div>').appendTo(elemProcessing).addClass('bounce1');
    $('<div></div>').appendTo(elemProcessing).addClass('bounce2');
    $('<div></div>').appendTo(elemProcessing).addClass('bounce3');

    $('<div></div>').appendTo(elemWrapper)
        .addClass('viewer-processing-message')
        .attr('id', id + '-processing-message');

    let elemMessage = $('<div></div>').insertAfter(elemViewer)
        .attr('id', id + '-message')
        .addClass('viewer-message')
        .addClass('viewer')
        .addClass('hidden');

    $('<span></span>').appendTo(elemMessage)
        .addClass('icon')
        .html('view_in_ar');

    $('<span></span>').appendTo(elemMessage)
        .addClass('text')
        .html('No Viewable Found');

    let elemConversionError = $('<div></div>').insertAfter(elemViewer)
        .attr('id', id + '-conversion-error')
        .addClass('viewer-conversion-error')
        .addClass('viewer')
        .addClass('hidden');

    let elemConversionWrapper = $('<div></div>').appendTo(elemConversionError)
        .addClass('viewer-conversion-error-wrapper');

    $('<div></div>').appendTo(elemConversionWrapper)
        .addClass('icon')
        .addClass('filled')
        .addClass('icon-important');

    $('<div></div>').appendTo(elemConversionWrapper)
        .html('Error when converting file');

    $('<div></div>').appendTo(elemConversionWrapper)
        .attr('id', id + '-conversion-error-filename')
        .addClass('viewer-conversion-error-filename');

    $('<div></div>').appendTo(elemConversionWrapper)
        .html('Please try again by refreshing the viewer. If the error remains, please get in touch with your administrator.');

    let classNames = elemViewer.attr('class');

    if(typeof classNames !== 'undefined') {
        if(classNames !== '') {
            classNames = classNames.split(' ');
            for(className of classNames) {
                elemWrapper.addClass(className);
                elemMessage.addClass(className);
            }
        }
    }

    if(!hidden) elemWrapper.removeClass('hidden');

}
function appendOverlay(hidden) {

    if(isBlank(hidden)) hidden = true;

    let elemOverlay = $('#overlay');

    if(elemOverlay.length === 0) {
     
        elemOverlay = $('<div></div>').appendTo('body')
            .attr('id', 'overlay');

        let elemProcessing = $('<div></div>').appendTo(elemOverlay)
            .addClass('processing')
            .attr('id', 'overlay-processing');

        $('<div></div>').appendTo(elemProcessing).addClass('bounce1');
        $('<div></div>').appendTo(elemProcessing).addClass('bounce2');
        $('<div></div>').appendTo(elemProcessing).addClass('bounce3');

    }

    if(!hidden) elemOverlay.show();

}
function appendNoDataFound(id, icon, text) {

    if(typeof icon === 'undefined') icon = 'icon-no-data';
    if(typeof text === 'undefined') text = 'No data found';

    let elemParent = $('#' + id);

    let elemNoData = $('<div></div>').appendTo(elemParent)
        .addClass('no-data')
        .attr('id', id + '-no-data')
        .hide();
        
    $('<div></div>').appendTo(elemNoData)
        .addClass('no-data-icon')
        .addClass('icon')
        .addClass('filled')
        .addClass(icon);

    $('<div></div>').appendTo(elemNoData)
        .addClass('no-data-text')
        .html(text);

    return elemNoData;

}


// Display Error & Success Message
function showErrorMessage(title, message) {

    if(isBlank(message)) { message = title; title = 'Error' };

    showMessage('error', title, message);

}
function showSuccessMessage(title, message) {

    if(isBlank(message)) { message = title; title = 'Success' };

    showMessage('success', title, message);

}
function showMessage(type, title, message) {

    let elemMessage = $('#message');

    if(elemMessage.length === 0) elemMessage = $('<div></div>').appendTo($('body'));

    elemMessage.html('');

    elemMessage.attr('id', 'message')
        .addClass('message')
        .addClass(type)
        .click(function() {
            $(this).fadeOut();
        });

    $('<div></div>').appendTo(elemMessage)
        .addClass('message-title')
        .html(title);

    $('<div></div>').appendTo(elemMessage)
        .addClass('message-text')
        .html(message);

    $('<div></div>').appendTo(elemMessage)
        .addClass('message-footer')
        .html('Click this message to close it');

    elemMessage.fadeIn();

    $('.processing').hide();
    $('#overlay').hide();

}
function hideMessage() {

    $('#message').remove();

}


// Display Timeout Error
function showTimeoutError() {

    let site = document.location.href.split('/');

    if($('#timeout').length > 0) return;

    $('<div></div>').appendTo('body')
        .attr('id', 'timeout')
        .addClass(getSurfaceLevel($('body')));

    let elemWrapper = $('<div></div>').appendTo($('#timeout'))
        .attr('id', 'timeout-wrapper');

    $('<div></div>').appendTo(elemWrapper)
        .attr('id', 'timeout-icon')
        .addClass('icon')
        .addClass('icon-timeout');

     $('<div></div>').appendTo(elemWrapper)
        .attr('id', 'timeout-title') 
        .html('Requested Timed Out');

     $('<div></div>').appendTo(elemWrapper)
        .attr('id', 'timeout-message') 
        .html('Check your internet connection and validate access to ' + site[0]+'//' + site[2]);

    let elemActions = $('<div></div>').appendTo(elemWrapper)
        .attr('id', 'timeout-actions');

    $('<div></div>').appendTo(elemActions)
        .addClass('button')
        .html('Close Message')
        .click(function() {
            $('#timeout').remove();
        });
        
    $('<div></div>').appendTo(elemActions)
        .addClass('button')
        .addClass('default')
        .html('Reload Page')
        .click(function() {
            document.location.href = document.location.href;
        });        
}
function hideStartupDialog() {

    $('#startup').remove();
    $('#startup-logo').remove();
    $('body').children().removeClass('hidden');

}


// Browse responses for matching response and manage related cache
function getResponseFromResponses(responses, url, link, useCache) {

    useCache = useCache || false;

    for(let response of responses) {
        if(('/plm' + response.url).indexOf(url) === 0) {
            if(isBlank(link)) {
                if(useCache) {
                    addRequestToCache(url, link, response);
                }
                return response;
            } else if(!response.hasOwnProperty('params')) {
                if(useCache) {
                    addRequestToCache(url, link, response);
                }
                return response;
            } else if(response.params.link === link) {
                if(useCache) {
                    addRequestToCache(url, link, response);
                }
                return response;
            }
        }
    }

    if(useCache) return getResponseFromCache(url, link);

    return {
        data  : [],
        items : []
    };

}
function addRequestIfNotInCache(id, requests, url, params) {

    params.useCache = settings[id].useCache;

    if(!settings[id].useCache) {
        requests.push($.get(url, params));
        return;
    }

    let response = getResponseFromCache(url, params.link);

    if(response === null) requests.push($.get(url, params));

}
function addRequestToCache(url, link, response) {

    let isNew = true;

    for(let entry of responseCache) {
        if(entry.url === url) {
            if(entry.params.link === link) {
                isNew      = false;
                entry = response;
                entry.timestamp = new Date().getTime();
                break;
            }
        }
    }

    if(isNew) {
        response.timestamp = new Date().getTime();
        responseCache.push(response);
    }

}
function getResponseFromCache(url, link) {

    for(let entry of responseCache) {
        if(('/plm' + entry.url).indexOf(url) === 0) {
            if(entry.params.link === link) {
                entry.fromCache = true;
                return entry;
            }
        }
    }

    return null;

}


// Print current time to console
function printTimer(label) {

    let prefix = label || '';
    let now    = new Date();
    let diff   = now.getTime() - lastTimer;
    let time   = now.toTimeString().split(' ')[0];

    if(prefix !== '') prefix += ' - ';

    console.log(prefix + time + ' + ' + (diff/1000) );

    lastTimer = now.getTime();

}



// Browse responses for errors and print given details to the browser console
function printResponsesErrorMessagesToConsole(responses) {

    let error = false;

    for(let response of responses) {
        if(printResponseErrorMessagesToConsole(response)) {
            error = true;
        }
    }

    return error;
}
function printResponseErrorMessagesToConsole(response) {

    if(!response.error) return false;

    console.log('!! Error when accessing ' + response.url + '. See request response details below.');
    console.log(response);

    return true;

}


// Get CSS class defining the element's surface level
function getSurfaceLevel(elem, includeParents, asNumber) {

    if(isBlank(includeParents)) includeParents = true;
    if(isBlank(asNumber      )) asNumber       = false;

    let result = 'surface-level-1';

         if(elem.hasClass('surface-level-1')) result = 'surface-level-1';
    else if(elem.hasClass('surface-level-2')) result = 'surface-level-2';
    else if(elem.hasClass('surface-level-3')) result = 'surface-level-3';
    else if(elem.hasClass('surface-level-4')) result = 'surface-level-4';
    else if(elem.hasClass('surface-level-5')) result = 'surface-level-5';

    else if(includeParents) {

             if(elem.parent().hasClass('surface-level-1')) result = 'surface-level-1';
        else if(elem.parent().hasClass('surface-level-2')) result = 'surface-level-2';
        else if(elem.parent().hasClass('surface-level-3')) result = 'surface-level-3';
        else if(elem.parent().hasClass('surface-level-4')) result = 'surface-level-4';
        else if(elem.parent().hasClass('surface-level-5')) result = 'surface-level-5';

        else if(elem.parent().parent().hasClass('surface-level-1')) result = 'surface-level-1';
        else if(elem.parent().parent().hasClass('surface-level-2')) result = 'surface-level-2';
        else if(elem.parent().parent().hasClass('surface-level-3')) result = 'surface-level-3';
        else if(elem.parent().parent().hasClass('surface-level-4')) result = 'surface-level-4';
        else if(elem.parent().parent().hasClass('surface-level-5')) result = 'surface-level-5';

        else if(elem.parent().parent().parent().hasClass('surface-level-1')) result = 'surface-level-1';
        else if(elem.parent().parent().parent().hasClass('surface-level-2')) result = 'surface-level-2';
        else if(elem.parent().parent().parent().hasClass('surface-level-3')) result = 'surface-level-3';
        else if(elem.parent().parent().parent().hasClass('surface-level-4')) result = 'surface-level-4';
        else if(elem.parent().parent().parent().hasClass('surface-level-5')) result = 'surface-level-5';

    }

    if(asNumber) result = Number(result.split('-').pop());

    return result;

}


// Get surface level for content elements to match the parent class
function getMatchingContentSurfaceLevels(parentLevel) {

    let result = parentLevel;

    switch(parentLevel) {

        case 'surface-level-1': result = 'surface-level-2'; break;
        case 'surface-level-2': result = 'surface-level-3'; break;
        case 'surface-level-3': result = 'surface-level-2'; break;
        case 'surface-level-4': result = 'surface-level-3'; break;
        case 'surface-level-5': result = 'surface-level-4'; break;

    }

    return result;

}


// Inserts Mode Selector in header toolbar with functionality
function insertModeSelector(modes, insertBefore) {

    modes = modes || [];

    let elemSelector = $('<div></div>').attr('id', 'header-mode-selector');

    for(let mode of modes) {

        $('<div></div>').appendTo(elemSelector)
            .attr('data-class', mode.class)
            .attr('title', mode.title || mode.label)
            .addClass('button')
            .html(mode.label)
            .click(function() {
                let elemClicked = $(this);
                elemClicked.siblings().removeClass('selected');
                elemClicked.addClass('selected');
                elemClicked.siblings().each(function() {
                    let elemSibling = $(this);
                    $('body').removeClass(elemSibling.attr('data-class'));
                });
                $('body').addClass(elemClicked.attr('data-class'));
                mode.click();
            });

    }

    if(insertBefore != null) elemToggle.insertBefore(insertBefore); else elemSelector.prependTo($('#header-toolbar'));

    if(elemSelector.children().length > 0) {
        elemSelector.children().first().click();
    }

}



// Inserts Details Panel button in header toolbar with functionality
function insertDetailsPanelToggle({
    label = 'Details Panel', 
    title = 'Toggle Details panel on/off',
    on    = false,
    insertBefore = null
} = {}) {

    let elemToggle = $('#toggle-details');

    if(elemToggle.length > 0) return;

    elemToggle = $('<div></div>')
        .addClass('button')
        .addClass('with-toggle')
        .attr('title', title)
        .html(label)
        .click(function() {
            
            $(this).toggleClass('toggle-on').toggleClass('toggle-off');

            if($(this).hasClass('toggle-on')) {
                $('body').removeClass('no-details').addClass('with-details');
            } else {
                $('body').addClass('no-details').removeClass('with-details');
            }
            
        });

    if(on) {
        elemToggle.addClass('toggle-on'); 
        $('body').addClass('with-details'); 
    } else {
        elemToggle.addClass('toggle-off');
        $('body').addClass('no-details');
    }

    if(insertBefore == null) elemToggle.insertBefore($('#header-avatar'));

}
function detailsPanelUpdateRequired(link, unhide) {

    unhide = unhide || false;

    if(unhide) {
        $('#toggle-details.toggle-off').click();
        return true;
    } else if($('#toggle-details').hasClass('toggle-off')) return false;
    
    if(link === $('#toggle-details').attr('data-link')) return false;
    
    $('#toggle-details').attr('data-link') = link;

    return true;

}



// Panel Header collapse / expand
function togglePanelHeader(elemClicked) {

    let elemToggle = elemClicked.find('.panel-header-toggle');
    elemToggle.toggleClass('icon-collapse').toggleClass('icon-expand');

    elemClicked.siblings().toggleClass('hidden');
    elemClicked.toggleClass('collapsed');

    elemClicked.parent().find('.highlight').removeClass('highlight');

}


// Handle tabs
function enableTabs() {

    $('.tabs').each(function() {
        
        let groupName = $(this).attr('data-tab-group');

        if(isBlank(groupName)) return;

        $('.' + groupName).addClass('hidden');

        $(this).children().click(function() {
            clickTab($(this));
        });

        if(!$(this).hasClass('no-auto-select')) $(this).children().first().click();

    });

    // $('.tabs').children().click(function() {
    //     clickTab($(this));
    // });

    // $('.tabs').each(function() {
    //     if(!$(this).hasClass('no-auto-select')) $(this).children().first().click();
    // });

}
function clickTab(elemClicked) {

    let index     = elemClicked.index() + 0;
    let elemTabs  = elemClicked.closest('.tabs');
    let groupName = elemTabs.attr('data-tab-group');

    $('.' + groupName).addClass('hidden');
    $('.' + groupName).eq(index).removeClass('hidden');

    elemClicked.addClass('selected').siblings().removeClass('selected');

}


// Handle panel toggles
function enablePanelToggles() {

    $('.panel-toggles').children().click(function() {
        clickPanelToggle($(this));
    });

    $('.panel-toggles').each(function() {
        $(this).children().first().click();
    });

}
function clickPanelToggle(elemSelected) {
    
    let id = elemSelected.attr('data-id');
    
    if(isBlank(id)) {
        
        let index     = elemSelected.index() + 0;
        let elemPanel = elemSelected.closest('.panel');
            elemPanel.find('.panel-content').addClass('hidden');
            elemPanel.find('.panel-content').eq(index).removeClass('hidden');

    }  else {
    
        $('#' + id).removeClass('hidden');

        elemSelected.siblings().each(function() {
            let idSibling = $(this).attr('data-id');
            if(!isBlank(idSibling)) $('#' + idSibling).addClass('hidden');
        })

    }

    elemSelected.addClass('selected').siblings().removeClass('selected');

}


// Add event listeners for form controls
function setFormEvents() {

    // Handle picklist controls
    $(document).on('keydown', function(e) {
        if(e.key == 'Escape') {
           $('.picklist').addClass('hidden');
        } else  if(e.key == 'Tab') {
           $('.picklist').addClass('hidden');
       }
    });

    $(document).click(function(e) { 

        let elemClicked        = $(e.target);
        let clickedInPicklist  = (elemClicked.closest('.picklist').length > 0);
        let elemPicklist       = elemClicked.next('.picklist');
        let isPicklistInput    = elemClicked.hasClass('picklist-input');
        let isEditableField    = (elemClicked.closest('.field-editable').length > 0);
        let elemField          = elemClicked.parent().parent();

        if(elemPicklist.length === 0) {
            if(elemClicked.hasClass('pickklist-open-shortcuts')) {
                elemPicklist = elemClicked.parent().next('.picklist');
            }
        }
        
        if(clickedInPicklist) return;

        $('.picklist').addClass('hidden');          
           
        if(elemClicked.is('input')) {
            if(isEditableField) elemClicked.select();
        }

        if(elemField.length > 0) {
            if(elemField.hasClass('field-editable')) {
                if(isPicklistInput) {
                    if(elemPicklist.length > 0) elemPicklist.removeClass('hidden');
                }
            }
        }

    });

}


// Insert Calendar Controls
function insertCalendarMonth(id, currentDate) {
    
    let elemCalendar    = $('#' + id);
    let elemTable       = $('<table></table>');
    let elemHead        = $('<thead></thead>');
    let elemRowMonth    = $('<tr></tr>');
    let elemRowDays     = $('<tr></tr>');
    let elemMonthName   = $('<th></th>');
    let elemBody        = $('<tbody></tbody;>');

    elemCalendar.append(elemTable);
       elemTable.append(elemHead);
       elemTable.append(elemBody);
        elemHead.append(elemRowMonth);
        elemHead.append(elemRowDays);

    elemRowMonth.append(elemMonthName);
    elemMonthName.attr('colspan', 8);
    elemMonthName.addClass('calendar-month-name');
    elemMonthName.html(currentDate.toLocaleString('default', { month: 'long' }));

    elemRowDays.append('<th class="calendar-day-name"></th>');
    elemRowDays.append('<th class="calendar-day-name">Mo</th>');
    elemRowDays.append('<th class="calendar-day-name">Tu</th>');
    elemRowDays.append('<th class="calendar-day-name">We</th>');
    elemRowDays.append('<th class="calendar-day-name">Th</th>');
    elemRowDays.append('<th class="calendar-day-name">Fr</th>');
    elemRowDays.append('<th class="calendar-day-name">Sa</th>');
    elemRowDays.append('<th class="calendar-day-name">Su</th>');
  
    elemTable.addClass('calendar');

    let currentYear     = currentDate.getFullYear();
    let currentMonth    = currentDate.getMonth();
    let firstDay        = new Date(currentYear, currentMonth, 1);
    let lastDay         = new Date(currentYear, currentMonth + 1, 0);
    let currentDay      = firstDay;
    let startDay        = firstDay.getDay() - 1;
    let onejan          = new Date(currentYear, 0, 1);
    let today           = new Date();
    
    while (currentDay <= lastDay) {

        let week = Math.ceil((((currentDay.getTime() - onejan.getTime()) / 86400000) + onejan.getDay() + 1) / 7);
    
        let weekRow = $('<tr></tr>').appendTo(elemBody)
            .addClass('calendar-week')
            .attr('data-week', week);
        
        $('<td></td>').appendTo(weekRow)
            .addClass('calendar-week-number')
            .attr('data-date', currentDay)
            .html(week)

        for (let i = 0; i < 7; i++) {

            let dayCell = $('<td></td>');
            let iDay    = currentDay.getDay();
            
            if(i >= startDay) {
                dayCell.attr('data-date', currentDay);
                dayCell.addClass('calender-week-day-' + i);
                if (currentDay >= firstDay && currentDay <= lastDay) {
                    dayCell.addClass('calendar-day');
                    if((iDay === 0) || (iDay === 6)) dayCell.addClass('calendar-weekend');

                    switch(iDay) {
                        case 0 : dayCell.attr('title', 'Sunday'   ); break;
                        case 1 : dayCell.attr('title', 'Monday'   ); break;
                        case 2 : dayCell.attr('title', 'Tuesday'  ); break;
                        case 3 : dayCell.attr('title', 'Wednesday'); break;
                        case 4 : dayCell.attr('title', 'Thursday' ); break;
                        case 5 : dayCell.attr('title', 'Friday'   ); break;
                        case 6 : dayCell.attr('title', 'Saturday' ); break;
                    }

                    dayCell.attr('data-date', iDay);
                    dayCell.html(currentDay.getDate());
                    if (currentDay.toDateString() === new Date().toDateString()) {
                        dayCell.addClass('calendar-day-current');
                        weekRow.addClass('calendar-week-current');
                    } else if(today.getTime() < currentDay.getTime()) {
                        dayCell.addClass('calendar-future');
                    } else {
                        dayCell.addClass('calendar-past');
                    }
                } else dayCell.addClass('calendar-day-next-month');
                startDay = -1;
                currentDay.setDate(currentDay.getDate() + 1);
            } else dayCell.addClass('calendar-day-prev-month'); 

            dayCell.appendTo(weekRow);
           
        }
    
    }

}


// --- Registry-driven panel initialization -------------------------------------------------
// Generate and return panel elements
function genPanelElements(id) {

    genPanelTop                    (id);
    genPanelHeader                 (id);
    genPanelOpenSelectedInPLMButton(id);
    genPanelBookmarkButton         (id);
    genPanelWorkflowActions        (id);
    genPanelOpenInPLMButton        (id);
    genPanelSelectionControls      (id);
    genPanelFilterToggleEmpty      (id);    

    for(let filter of settings[id].panelFilters)  {
        if(filter[0] == 'toggle') genPanelFilterToggle (id, filter[1], filter[2], filter[3]);
        else                      genPanelFilterSelect (id, filter[1], filter[2], filter[3]);
    }

    delete settings[id].panelFilters;

    genPanelResizeButton       (id);
    genPanelDisplayModeSelector(id);
    genPanelReloadButton       (id);
    genPanelGroupingActions    (id);
    genPanelViewControlsButton (id);
    genPanelSearchInput        (id);
    genPanelMaximizeMinimize   (id);
    genPanelContents           (id);
    genPanelPaginationControls (id);

}
function genPanelTop(id) {

    let elemTop = $('#' + id);

    if(elemTop.length === 0) {

        showErrorMessage('View Definition Error', 'Could not find html element with id "' + id + '" in page. Please contact your administrator');
        return null;

    } else {

        elemTop.addClass(settings[id].panelClassName)
            .addClass('panel-top')
            .removeClass('item')
            .removeClass('with-tabs')
            .html('')
            .show();

    }

    if(elemTop.hasClass('dialog')) settings[id].showInDialog = true;

    if(settings[id].showInDialog  ) { elemTop.addClass('surface-level-1').addClass('dialog'); appendOverlay(false); }
    if(settings[id].counters      ) { elemTop.addClass('with-panel-counters'); }
    if(settings[id].multiSelect   ) { elemTop.addClass('multi-select'); }
    if(settings[id].hidePanel     ) { elemTop.addClass('hidden'); } 
    if(settings[id].hideHeader    ) { elemTop.addClass('no-header'); }
    if(settings[id].surfaceLevel  ) { elemTop.addClass('surface-level-' + settings[id].surfaceLevel); }

    if(!isBlank(settings[id].link)) elemTop.attr('data-link', settings[id].link);

    settings[id].elemTop = elemTop;
    
    elemTop.removeClass('with-files-download')
           .removeClass('with-files-download-preview')

    return elemTop;

}
function genPanelToolbar(id, name) {

    let suffix = (isBlank(settings[id].singleToolbar)) ? name : settings[id].singleToolbar;
        suffix = suffix.toLowerCase();

    let elemToolbar = $('#' + id + '-' + suffix);

    elemToolbar.hide();

    if(elemToolbar.length > 0) return elemToolbar;

    elemToolbar = $('<div></div>').attr('id', id + '-' + suffix);
    
    switch(suffix) {

        case 'controls': 
            elemToolbar.appendTo($('#' + id + '-header')).addClass('panel-controls'); 
            if(settings[id].hideHeaderControls) elemToolbar.addClass('hidden');
            break;

        case 'actions': 
            elemToolbar.appendTo($('#' + id)).addClass('panel-actions'); 
            $('#' + id).addClass('with-panel-actions');
            break;

        case 'footer':
            elemToolbar.appendTo($('#' + id)).addClass('panel-footer'); 
            $('#' + id + '-content').addClass('with-panel-footer');
            break;

    }
    
    return elemToolbar;  

}
function genPanelHeader(id) {

    let elemHeader = $('<div></div>', {
        id : id + '-header'
    }).addClass('panel-header').appendTo($('#' + id));

    if(settings[id].headerToggle) {

        $('<div></div>').appendTo(elemHeader)
            .addClass('panel-header-toggle')
            .addClass('icon')
            .addClass('icon-collapse');

        elemHeader.addClass('with-toggle');
        elemHeader.click(function() {
            $('body').toggleClass(id + '-panel-header-collapsed');
            togglePanelHeader($(this));
        });

    }

    if(settings[id].collapsePanel) elemHeader.click();

    let classNameTitle = 'single-line';
    
    let elemTitle = $('<div></div>').appendTo(elemHeader)
        .addClass('panel-title')
        .attr('id', id + '-title');

    if(!isBlank(settings[id].headerTopLabel)) {
        classNameTitle = 'multi-line';
        $('#' + id).addClass('with-top-title');
        $('<div></div>').appendTo(elemTitle)
            .addClass('panel-title-top')
            .attr('id', id + '-title-top')
            .html(settings[id].headerTopLabel);
    }
    if(!isBlank(settings[id].headerLabel)) {
        let label = (settings[id].headerLabel == 'descriptor') ? '' : settings[id].headerLabel;
        $('<div></div>').appendTo(elemTitle)
            .addClass('panel-title-main')
            .attr('id', id + '-title-main')
            .html(label);
    }
    if(!isBlank(settings[id].headerSubLabel)) {
        classNameTitle = 'multi-line';
        $('#' + id).addClass('with-sub-title');
        $('<div></div>').appendTo(elemTitle)
            .addClass('panel-title-sub')
            .attr('id', id + '-title-sub')
            .html(settings[id].headerSubLabel);
    }

    elemHeader.addClass(classNameTitle);

    if(settings[id].hideHeaderLabel) $('#' + id).addClass('no-header-title'); else $('#' + id).removeClass('no-header-title');

    genPanelHeaderCloseButton(id);

}
function genPanelHeaderCloseButton(id) {

    if(!settings[id].showInDialog) return;

    if(isBlank(settings[id].onClickCancel)) settings[id].onClickCancel = function() {};

    let elemToolbar = genPanelToolbar(id, 'controls');

    let elemCloseButton = $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('icon')
        .addClass('icon-close')
        .addClass('panel-close')
        .attr('id', id + '-close')
        .attr('title', 'Close')
        .click(function() {
            $('#overlay').hide();
            $('#' + id).hide();
            settings[id].onClickCancel(id);
        });

    return elemCloseButton;

}
function genPanelBookmarkButton(id) {

    if(!settings[id].bookmark) return;

    let elemButtonBookmark = $('#' + id + '-bookmark');

    if(elemButtonBookmark.length === 0) {

        let elemToolbar = genPanelToolbar(id, 'controls');

        elemButtonBookmark = $('<div></div>').prependTo(elemToolbar)
            .attr('id', id + '-bookmark')
            .attr('title', 'Click to add/remove this item from your bookmarks')
            .addClass('disabled')
            .addClass('button')
            .addClass('icon')
            .addClass('icon-bookmark')
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                let elemButton = $(this);
                if(elemButton.hasClass('disabled')) return;
                elemButton.addClass('disabled')
                if(elemButton.hasClass('main')) {
                    $.get('/plm/remove-bookmark', { dmsId : elemButton.attr('data-dmsid') }, function () {
                        elemButton.removeClass('main');
                        elemButton.removeClass('disabled');
                    });
                } else {
                    $.get('/plm/add-bookmark', { dmsId : elemButton.attr('data-dmsid'), comment : ' ' }, function () {
                        elemButton.addClass('main');
                        elemButton.removeClass('disabled');
                    });
                }
            });

    }

    elemButtonBookmark.attr('data-dmsid', settings[id].link.split('/')[6])
        .removeClass('main')
        .addClass('disabled');

    return elemButtonBookmark;

}
function genPanelCloneButton(id) {

    if(!settings[id].cloneable) return;

    let elemButtonClone = $('#' + id + '-clone');

    if(elemButtonClone.length > 0) {
        elemButtonClone.addClass('disabled');
        return elemButtonClone;
    }

    let elemToolbar = genPanelToolbar(id, 'controls');

    elemButtonClone = $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('icon')
        .addClass('icon-clone')
        .addClass('disabled')
        .attr('data-link', settings[id].link)
        .attr('id', id + '-clone')
        .attr('title', 'Clone this record')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            let elemButton = $(this);
            if(elemButton.hasClass('disabled')) return;
            insertClone(elemButton.attr('data-link'), settings[id]);
        });

    return elemButtonClone;

}
function genPanelWorkflowActions(id) {

    if(isBlank(settings[id].workflowActions)) return;
    if(!settings[id].workflowActions) return;

    let elemToolbar = genPanelToolbar(id, 'controls');

    let elemWorkflowActions = $('<select></select>').prependTo(elemToolbar)
        .attr('id', id + '-workflow-actions')
        .addClass('item-workflow-actions')
        .addClass('button')
        .hide();
    
    return elemWorkflowActions;

}
function genPanelOpenInPLMButton(id,) {

    if(!settings[id].openInPLM) return;

    let elemButtonOpenInPLM = $('#' + id + '-open');

    if(elemButtonOpenInPLM.length > 0) return elemButtonOpenInPLM;

    let elemToolbar = genPanelToolbar(id, 'controls');

    elemButtonOpenInPLM = $('<div></div>').prependTo(elemToolbar)
        .attr('id', id + '-open')
        .attr('title', 'Opens a new tab with this item in standard PLM user interface')
        .addClass('button')
        .addClass('icon')
        .addClass('icon-open')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            openItemByLink($(this).closest('.panel-top').attr('data-link'));
        });

    return elemButtonOpenInPLM;

}
function genPanelOpenSelectedInPLMButton(id) {

    if(!settings[id].openSelectedInPLM) return;
    if( settings[id].editStructure    ) return;

    let elemToolbar = genPanelToolbar(id, 'controls');

    let elemButtonOpenSelectedInPLM = $('<div></div>').appendTo(elemToolbar)
        .attr('id', id + '-open-selected')
        .addClass('button')
        .addClass('icon')
        .addClass('icon-open')
        .addClass('xs')
        .addClass('single-select-action')
        .attr('title', 'Open selected item in PLM')
        .click(function(e) {

            e.preventDefault();
            e.stopPropagation();

            let elemContent  = $('#' + id + '-content');
            let elemLast     = elemContent.find('.content-item.last');
            let elemSelected = elemContent.find('.content-item.selected');

            if(elemLast.length > 0) openItemByLink(elemLast.attr('data-link'));
            else if(elemSelected.length > 0) openItemByLink(elemSelected.attr('data-link'));

        });

    return elemButtonOpenSelectedInPLM;

}
function genPanelSelectionControls(id) {

    if(settings[id].multiSelect) {

        let elemToolbar = genPanelToolbar(id, 'controls');

        $('<div></div>').appendTo(elemToolbar)
            .addClass('button')
            .addClass('icon')
            .addClass('icon-deselect-all')
            .addClass('xs')
            .addClass('multi-select-action')
            .attr('id', id + '-deselect-all')
            .attr('title', 'Deselect all')
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                panelDeselectAll(id, $(this));
            });

        $('<div></div>').appendTo(elemToolbar)
            .addClass('button')
            .addClass('icon')
            .addClass('icon-select-all')
            .addClass('xs')
            .attr('id', id + '-select-all')
            .attr('title', 'Select all')
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                panelSelectAll(id, $(this));
            });            

        if(settings[id].filterBySelection) {

            $('<div></div>').appendTo(elemToolbar)
                .addClass('button')
                .addClass('icon')
                .addClass('icon-filter-selected')
                .addClass('xs')
                .addClass('multi-select-action')
                .attr('id', id + '-filter-selected-only')
                .attr('title', 'Display selected items only')
                .click(function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    $(this).toggleClass('enabled');
                    filterPanelContent(id);
                });

        }
    }

}
function genPanelToggleButtons(id, callbackExpand, callbackCollapse) {

    if(!settings[id].toggles) return;

    let elemToolbar = genPanelToolbar(id, 'controls');

    $('<div></div>').prependTo(elemToolbar)
        .addClass('button')
        .addClass('icon')
        .addClass('xs')
        .attr('id', id + '-action-expand-all')
        .attr('title', 'Expand All')
        .html('unfold_more')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            callbackExpand($(this));
        });

    $('<div></div>').prependTo(elemToolbar)
        .addClass('button')
        .addClass('icon')
        .addClass('xs')
        .attr('id', id + '-action-collapse-all')
        .attr('title', 'Collapse All')
        .html('unfold_less')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            callbackCollapse($(this));
        });

}
function genPanelAutoSaveToggle(id) {

    if(!settings[id].autoSave) return;

    let elemToolbar = genPanelToolbar(id, 'controls');

    let elemToggle =  $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('with-toggle')
        .addClass(id + '-auto-save-toggle')
        .html('Auto Save')
        .attr('id', id + '-auto-save')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            $(this).toggleClass('toggle-off').toggleClass('toggle-on').toggleClass('filled');
            settings[id].autoSave = $(this).hasClass('toggle-on');
        });

    settings[id].autoSave = false;

    return elemToggle;

}
function genPanelFilterSelect(id, property, suffix, label) {

    if(!settings[id][property]) return;

    let elemToolbar = genPanelToolbar(id, 'controls');

    let elemFilter = $('<select></select>').appendTo(elemToolbar)
        .hide()
        .addClass('button')
        .addClass(id + '-filter')
        .attr('id', id + '-filter-' + suffix)
        .attr('data-label', label)
        .attr('data-key', 'data-filter-' + suffix)
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();     
        })
        .on('change', function(e) {
            e.preventDefault();
            e.stopPropagation();
            filterPanelContent(id);
        });

    return elemFilter;

}
function genPanelFilterToggle(id, property, suffix, label) {

    if(!settings[id][property]) return;

    let elemToolbar = genPanelToolbar(id, 'controls');

    let elemToggle =  $('<div></div>').appendTo(elemToolbar)
        .hide()    
        .addClass('button')
        .addClass('with-toggle')
        .addClass('toggle-off')
        .addClass(id + '-filter-toggle')
        .html(label)
        .attr('id', id + '-filter-'+ suffix)
        .attr('data-key', 'data-filter-' + suffix)
        .attr('data-value', 'yes')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            $(this).toggleClass('toggle-off').toggleClass('toggle-on');
            filterPanelContent(id);
        });

    return elemToggle;

}
function genPanelFilterToggleEmpty(id) {

    if(!settings[id].filterEmpty) return;

    let elemToolbar = genPanelToolbar(id, 'controls');

    let elemToggle = $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('with-toggle')
        .addClass('toggle-off')
        .html('Empty Cell')
        .attr('title', 'Focus on rows having empty inputs')
        .attr('id', id + '-filter-empty-only')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
             $(this).toggleClass('toggle-off').toggleClass('toggle-on');
            filterPanelContent(id);
        });

    return elemToggle;

}
function genPanelSearchInput(id) {

    if(!settings[id].search) return;

    let elemToolbar = genPanelToolbar(id, 'controls');

    let elemSearch = $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('panel-search')
        .attr('id', id + '-search')
        .click(function() {
            $(this).children('.panel-search-input').focus();
        });

    $('<div></div>').appendTo(elemSearch)
        .addClass('button')
        .addClass('default')
        .addClass('icon')
        .addClass('icon-filter')
        .attr('data-mode', 'filter')
        .attr('id', id + '-mode-filter').click(function() {
            $(this).parent().removeClass('mode-search');
            panelToggleSearchMode(id, $(this));
        });

    $('<div></div>').appendTo(elemSearch)
        .addClass('button')
        .addClass('icon')
        .addClass('icon-search')
        .attr('id', id + '-mode-search')
        .attr('data-mode', 'search')
        .click(function() {
            $(this).parent().addClass('mode-search');
            panelToggleSearchMode(id, $(this));
        });

    $('<input></input>').appendTo(elemSearch)
        .attr('placeholder', settings[id].placeholder)
        .attr('id', id + '-search-input')
        .addClass('panel-search-input')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
        })
        .keyup(function(e) {
            e.preventDefault();
            e.stopPropagation();
            filterPanelContent(id);
            // if($(this).val() !== '') $(this).next().find('.icon-cancel').removeClass('hidden');
        });

    let elemActions = $('<div></div>').appendTo(elemSearch)
        .attr('id', id + '-search-actions')
        .addClass('panel-search-actions');

    $('<div></div>').appendTo(elemActions)
        .addClass('button')
        .addClass('icon')
        .addClass('icon-prev')
        .addClass('icon-continue')
        .addClass('hidden')
        .attr('id', id + '-filter').click(function() {
            panelContinueSearch(id, 'prev');
        });

    $('<div></div>').appendTo(elemActions)
        .addClass('button')
        .addClass('icon')
        .addClass('icon-next')
        .addClass('icon-continue')
        .addClass('hidden')
        .attr('id', id + '-filter').click(function() {
            panelContinueSearch(id, 'next');
        });

    $('<div></div>').appendTo(elemActions)
        .addClass('button')
        .addClass('icon')
        .addClass('icon-cancel')
        .addClass('filled')
        .addClass('hidden')
        .attr('id', id + '-filter-clear').click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            $(this).parent().prev().val('');
            filterPanelContent(id);
        });        

    if(!settings[id].search) elemSearch.hide();

    return elemSearch;

}
function panelToggleSearchMode(id, elemClicked) {

    elemClicked.addClass('default');
    elemClicked.siblings('.icon').removeClass('default');

    let elemActions = elemClicked.siblings('.panel-search-actions');

        elemActions.children('.icon-continue').addClass('hidden') 

    filterPanelContent(id);

}
function genPanelMaximizeMinimize(id) {

    if(!settings[id].maximizeMinimize) return;

    let elemToolbar = genPanelToolbar(id, 'controls');

    let elemToggle = $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('icon')
        .addClass('icon-maximize')
        .attr('id', id + '-maximize-minimize')
        .click(function() {
            $(this).toggleClass('icon-maximize').toggleClass('icon-minimize');
            $('body').toggleClass(id + '-maximized').toggleClass(id + '-minimized');
        });

    $('body').addClass(id + '-minimized');

    return elemToggle;

}
function genPanelResizeButton(id) {

    if(settings[id].contentSizes.length === 0) return;

    let elemButtonResize = $('#' + id + '-resize');

    if(elemButtonResize.length > 0) return elemButtonResize;

    let elemToolbar = genPanelToolbar(id, 'controls');

    elemButtonResize = $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('icon')
        .addClass('icon-resize')
        .attr('id', id + '-resize')
        .attr('title', 'Cycle through alternate display sizes')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            panelResizeContents(id, settings[id].contentSizes);
        });

    if(settings[id].contentSizes.length === 1) elemButtonResize.addClass('hidden');

    return elemButtonResize;

}
function genPanelDisplayModeSelector(id) {

    if(isBlank(settings[id].tableDisplayModeSelector)) return;
    if(       !settings[id].tableDisplayModeSelector ) return;

    let elemToolbar = genPanelToolbar(id, 'controls');

    let elemSelect = $('<select></select>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('panel-display-mode-selector')
        .attr('id', id + '-display-mode')
        .attr('title', 'Select how the data is displayed')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
        })
        .change(function() {
            settings[id].tableDisplayMode = $(this).val();
            try { localStorage.setItem(getLocalStorageKey(id), settings[id].tableDisplayMode); } catch(err) {}
            applyDisplayMode(id);
        });

    for(let entry of tableDisplayModes) {
        $('<option></option>').appendTo(elemSelect).attr('value', entry.id).html(entry.label);
    }

    elemSelect.val(settings[id].tableDisplayMode);

    return elemSelect;

}
function genPanelReloadButton(id) {

    if(!settings[id].reload) return;

    let elemButtonReload = $('#' + id + '-reload');

    if(elemButtonReload.length > 0) return elemButtonReload;

    let elemToolbar = genPanelToolbar(id, 'controls');

    elemButtonReload = $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('icon')
        .addClass('icon-refresh')
        .attr('id', id + '-reload')
        .attr('title', 'Reload from database')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            settings[id].isReload = true;
            settings[id].load();
        });

    return elemButtonReload;

}
function genPanelGroupingActions(id) {

    if(!settings[id].grouping) return;

    let elemButtonClear    = $('#' + id + '-grouping-clear');
    let elemButtonExpand   = $('#' + id + '-grouping-expand');
    let elemButtonCollapse = $('#' + id + '-grouping-collapse');
    let elemToolbar        = genPanelToolbar(id, 'controls');

    if(elemButtonClear.length === 0) {

        $('<div></div>').appendTo(elemToolbar)
            .addClass('button')
            .addClass('with-icon')
            .addClass('icon-grouping-clear')
            .addClass('hidden')
            .html('Clear groups')
            .attr('id', id + '-grouping-clear')
            .attr('title', 'Remove all grouping levels')
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                clearPanelGroupLevels(id);
            });

    }

    if(elemButtonExpand.length === 0) {

        $('<div></div>').appendTo(elemToolbar)
            .addClass('button')
            .addClass('icon')
            .addClass('icon-unfold')
            .addClass('hidden')
            .attr('id', id + '-grouping-expand')
            .attr('title', 'Expand all groups')
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                expandAllPanelGroups(id);
            });

    }

    if(elemButtonCollapse.length === 0) {

        $('<div></div>').appendTo(elemToolbar)
            .addClass('button')
            .addClass('icon')
            .addClass('icon-fold')
            .addClass('hidden')
            .attr('id', id + '-grouping-collapse')
            .attr('title', 'Collapse all groups')
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                collapseAllPanelGroups(id);
            });

    }

}
function genPanelViewControlsButton(id) {

    $('#' + id).removeClass('with-view-controls-panel');

    if(!settings[id].grouping ) return;
    if(!settings[id].sorting  ) return;
    if(!settings[id].filtering) return;
    if(!settings[id].charts   ) return;

    if($('#' + id + '-action-grouping').length > 0) return;

    let elemToolbar = genPanelToolbar(id, 'controls');

    $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('icon')
        .addClass('xs')
        .addClass('hidden')
        .attr('id', id + '-action-grouping')
        .attr('title', 'Manage panel view options in side panel')
        .html('tune')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            toggleViewControlsPanel(id);
        });

}
function genPanelResetButton(id) {

    if(!settings[id].reset) return;

    let elemButtonReset = $('#' + id + '-reset');

    if(elemButtonReset.length > 0) return elemButtonReset;

    let elemToolbar = genPanelToolbar(id, 'controls');

    elemButtonReset = $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('icon')
        .addClass('icon-starts-with')
        .attr('id', id + '-reet')
        .attr('title', 'Reset selection and filters of view')
        .click(function(e) {
            panelReset(e, id);
        });

    return elemButtonReset;

}
function genPanelActionButton(id, suffix, label, title, callback) {

    let elemToolbar      = genPanelToolbar(id, 'actions');
    let elemActionButton = $('#' + id + '-action-' + suffix);

    if(elemActionButton.length === 0) {

        elemActionButton = $('<div></div>').appendTo(elemToolbar)
            .addClass('button')
            .addClass('panel-action')
            .attr('id', id + '-action-' + suffix)
            .attr('title', title)
            .html(label)
            .click(function() {
                if($(this).hasClass('disabled')) return;
                callback();
            });

    }

    return elemActionButton;

}
function genPanelCreateButton(id, callback) {

    if(!settings[id].editable) return;

    if(isBlank(settings[id].hideButtonCreate)) settings[id].hideButtonCreate = false;
    if(isBlank(settings[id].createId)        ) settings[id].createId         = 'create';

    if(settings[id].hideButtonCreate) return;

    let elemToolbar = genPanelToolbar(id, 'actions');

    let elemButtonCreate = $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('default')
        .addClass('with-icon')
        .addClass('panel-action-create')
        .addClass(settings[id].createButtonIcon)
        .attr('id', id + '-action-create')
        .attr('title', 'Create new record and add it to this view')
        .html(settings[id].createButtonLabel)
        .click(function(e) {
            
            e.preventDefault();
            e.stopPropagation();

            if($(this).hasClass('disabled')) return;

            insertCreate(settings[id].createWorkspaceNames, settings[id].createWorkspaceIds, {
                id                      : settings[id].createId,
                headerLabel             : settings[id].createHeaderLabel,
                hideSections            : settings[id].createHideSections,
                sectionsIn              : settings[id].createSectionsIn,
                sectionsEx              : settings[id].createSectionsEx,
                fieldsIn                : settings[id].createFieldsIn,
                fieldsEx                : settings[id].createFieldsEx,
                contextPanelId          : id,
                createContextItem       : settings[id].link,
                createContextItemField  : settings[id].createContextItemField,
                createContextItemFields : settings[id].createContextItemFields,
                createContextItems      : settings[id].createContextItems,
                createContextItemsField : settings[id].createContextItemsField,
                createViewerImageFields : settings[id].createViewerImageFields,
                toggles                 : settings[id].createToggles,
                useCache                : settings[id].useCache,
                afterCreation           : function(createId, createLink, data, contextId) { callback(createId, createLink, data, contextId); }
            });
            
        });

    return elemButtonCreate;

}
function genPanelDisconnectButton(id, callback) {

    if(!settings[id].editable) return;

    if(isBlank(settings[id].hideButtonDisconnect)) settings[id].hideButtonDisconnect = false;

    if(settings[id].hideButtonDisconnect) return;

    let elemToolbar = genPanelToolbar(id, 'actions');

    let elemButtonDisconnect = $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('panel-action-remove')
        .addClass(settings[id].disconnectButtonIcon)
        .addClass('xs')
        .addClass('single-select-action')
        .addClass('multi-select-action')
        .attr('id', id + '-action-disconnect')
        .attr('title', 'Removes the selected elements from the view. The given items will remain in the database.')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            callback($(this));
        });

    if(settings[id].disconnectButtonLabel === '') {
        elemButtonDisconnect.addClass('icon');
    } else {
        elemButtonDisconnect.html(settings[id].disconnectButtonLabel);
        elemButtonDisconnect.addClass('with-icon');
    }

    return elemButtonDisconnect;

}
function genPanelContents(id) {

    appendProcessing(id, false);

    elemNoData = appendNoDataFound(id, 'icon-no-data', settings[id].textNoData);
    elemNoData.addClass(settings[id].layout).hide();

    let elemTop = $('#' + id);

    let elemContent = $('<div></div>').appendTo(elemTop)
        .attr('id', id + '-content')
        .addClass('panel-content')
        .addClass('no-scrollbar')
        .addClass(settings[id].contentSize);

         if(elemTop.hasClass('surface-level-1')) elemContent.addClass('surface-level-1');
    else if(elemTop.hasClass('surface-level-2')) elemContent.addClass('surface-level-2');
    else if(elemTop.hasClass('surface-level-3')) elemContent.addClass('surface-level-3');
    else if(elemTop.hasClass('surface-level-4')) elemContent.addClass('surface-level-4');
    else if(elemTop.hasClass('surface-level-5')) elemContent.addClass('surface-level-5');


         if(settings[id].layout === 'table'  ) elemContent.addClass('table');
    else if(settings[id].layout === 'gallery') elemContent.addClass('tiles').addClass('gallery');
    else if(settings[id].layout === 'grid'   ) elemContent.addClass('tiles').addClass('grid');
    else if(settings[id].layout === 'list'   ) elemContent.addClass('tiles').addClass('list');
    else if(settings[id].layout === 'row'    ) {
        elemContent.addClass('tiles').addClass('row');
        if(!isBlank(settings[id].contentSize)) elemNoData.addClass(settings[id].contentSize);
        switch(settings[id].contentSize) {
            case 'xxs':
            case 'xs':
            case 's':
            case 'm': elemContent.addClass('wide'); break;
        }
    }

    if(settings[id].collapsePanel) {
        elemContent.addClass('hidden');
        elemContent.siblings('.no-data').addClass('hidden');
        elemContent.siblings('.processing').addClass('hidden');
    }

    if(settings[id].counters) {

        let elemCounters = $('<div></div>').appendTo(elemTop)
            .attr('id', id + '-counters')
            .addClass('panel-counters');

        $('<div></div>').appendTo(elemCounters).attr('id', id + '-counter-total'   ).addClass('panel-counter-total'   );

        if(elemTop.hasClass('tree')) {
            $('<div></div>').appendTo(elemCounters).attr('id', id + '-counter-unique'  ).addClass('panel-counter-unique'  );
        }

        $('<div></div>').appendTo(elemCounters).attr('id', id + '-counter-filtered').addClass('panel-counter-filtered');
        $('<div></div>').appendTo(elemCounters).attr('id', id + '-counter-selected').addClass('panel-counter-selected'); 
        
        if(settings[id].editable) {

            $('<div></div>').appendTo(elemCounters).attr('id', id + '-counter-changed' ).addClass('panel-counter-changed' );

        }

    }

    return elemContent;

}
function genPanelContentItem(panelSettings, params) {

    if(isBlank(params)) params = {};

    if(isBlank(params.link)    ) params.link     = '';
    if(isBlank(params.edge)    ) params.edge     = '';
    if(isBlank(params.title)   ) params.title    = ''; else if (isBlank(params.partNumber)) params.partNumber = params.title.split(' - ')[0];
    if(isBlank(params.group)   ) params.group    = '';
    if(isBlank(params.subtitle)) params.subtitle = '';

    let item = {
        link        : params.link,
        edge        : params.edge,
        partNumber  : params.partNumber,
        revision    : '',
        imageId     : '',
        imageLink   : '',
        imageFile   : '',
        title       : params.title,
        subtitle    : params.subtitle,
        details     : [],
        data        : [],
        attributes  : [],
        status      : '',
        group       : params.group
    };

    if(!isBlank(panelSettings.tileDetails)) {

        for(let detail of panelSettings.tileDetails) {
                    
            item.details.push({
                icon    : detail.icon,
                prefix  : detail.prefix,
                fieldId : detail.fieldId,
                value   : ''
            });
    
        }

    }

    return item;

}
function genPanelContentTileDetails(items, details) {

    for(let item of items) {
        for(let detail of details) {
            for(let property of item.data) {
                if(property.fieldId === detail.fieldId) {
                    item.details.push({
                        label  : detail.label   || '',
                        value  : property.value || '',
                        icon   : detail.icon    || '',
                        prefix : detail.prefix  || ''
                    })
                }
            }
        }
    }

}
function genPanelFooterMessage(id) {

    if(isBlank(settings[id].footerMessage)) return;

    let elemToolbar = genPanelToolbar(id, 'footer');

    let elemMessage = $('<div></div>').appendTo(elemToolbar)
        .addClass('panel-footer-message')
        .html(settings[id].footerMessage);

    return elemMessage;

}
function genPanelFooterActionButton(id, suffix, params, callback) {

    if(isBlank(params)) params = {};
    if(isBlank(params.label)) { params.label = ''; }

    let elemToolbar = genPanelToolbar(id, 'footer');

    let elemActionButton = $('<div></div>').appendTo(elemToolbar)
        .addClass('button')
        .addClass('panel-action')
        .attr('id', id + '-action-' + suffix)
        .click(function(e) {
            callback();
        });

    if(!isBlank(params.title)) elemActionButton.attr('title', params.title);

    if(!isBlank(params.label)) {
        elemActionButton.html(params.label);
        if(!isBlank(params.icon)) {
            elemActionButton.addClass('with-icon');
        }
    } else if(!isBlank(params.icon)) {
        elemActionButton.addClass('icon');
    }

    if(!isBlank(params.icon)) {
        
        elemActionButton.addClass(params.icon);
    }
    
    if(!isBlank(params.hidden)) {
        if(params.hidden) {
            elemActionButton.hide();
        }
    }

    if(!isBlank(params.default)) {
        if(params.default) {
            elemActionButton.addClass('default');
        }
    }

    if(!isBlank(params.disabled)) {
        if(params.disabled) {
            elemActionButton.addClass('disabled');
        }
    }

    return elemActionButton;

}
function genPanelPaginationControls(id) {

    if(isBlank(settings[id].pagination)) return;
    if(!settings[id].pagination) return;

    settings[id].offset = 0;
    settings[id].page   = 1;
    settings[id].mode   = 'initial';

    let elemPaginationControls = $('<div></div>', {
        id : id + '-pagination-controls'
    }).addClass('panel-pagination-controls').appendTo($('#' + id));

    $('#' + id + '-content').addClass('with-pagination-controls');

    $('<div></div>').appendTo(elemPaginationControls)
        .addClass('pagination-message')
        .attr('id', id + '-pagination-message');

    $('<div></div>').appendTo(elemPaginationControls)
        .addClass('button')
        .addClass('pagination-next')
        .addClass('hidden')
        .attr('id', id + '-pagination-next')
        .attr('title', 'Load next set of records')
        .html('Load Next')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            panelPaginationLoadNext(settings[id]);
        });

}


// Retrieve element's top panel with id
function getTopPanel(elem) {

    let elemTop = elem.closest('.panel-top');

    return {
        elem : elemTop,
        id   : elemTop.attr('id')
    }

}


// Start & finish update of panel contents to display right contents
function startPanelContentUpdate(id, mode) {

    if(isBlank(mode)) mode = 'initial';

    $('#' + id + '-processing').show();
    $('#' + id + '-content').hide();

    let elemPagination     = $('#' + id + '-pagination-controls');

    if(elemPagination.length > 0) elemPagination.addClass('hidden');
    
    if(mode !== 'initial') return new Date().getTime();

    let elemSearch         = $('#' + id + '-search-input');
    let elemSelects        = $('.' + id + '-filter');
    let elemToggles        = $('.' + id + '-filter-toggle');
    let elemFilterSelected = $('#' + id + '-filter-selected-only');
    let elemFilterEmpty    = $('#' + id + '-filter-empty-only');
    let elemCounters       = $('#' + id + '-counters');

    if(elemSelects.length > 0) {

        elemSelects.each(function() {

            let elemSelect = $(this);
            let label      = elemSelect.attr('data-label');
            
            elemSelect.children().remove();
            elemSelect.hide();
            
            if(!isBlank(label)) {
                $('<option></option>').appendTo(elemSelect)
                    .attr('value', 'all')
                    .html(label);
            }

        });
    }

    if(elemSearch.length > 0) elemSearch.val('');

    if(elemToggles.length > 0) {
        elemToggles.each(function() { 
            $(this).removeClass('toggle-on')
                .removeClass('filled')
                .addClass('toggle-off')
                .hide();
        })
    }

    if(elemFilterSelected.length > 0) elemFilterSelected.removeClass('toggle-on').addClass('toggle-off');

    if(elemFilterEmpty.length > 0) elemFilterEmpty.removeClass('toggle-on').addClass('toggle-off').removeClass('filled');

    if(elemCounters.length > 0) elemCounters.children().each(function() {
        $(this).html('').removeClass('not-empty');
    })

    $('#' + id).find('.single-select-action').hide();
    $('#' + id).find('.multi-select-action').hide();
    $('#' + id + '-controls').hide();
    $('#' + id + '-actions').hide();
    $('#' + id + '-footer').hide();
    $('#' + id + '-action-create').show().addClass('disabled');
    $('#' + id + '-content').html('').hide();
    
    $('#' + id + '-no-data').hide();    

    return new Date().getTime();

}
function stopPanelContentUpdate(response, panelSettings) {

    panelSettings.columns = [];

    if(response.params.timestamp != panelSettings.timestamp) return true;
    // if(response.params.link      !== panelSettings.link     ) return true;

    if(response.status === 403) {

        let tabName   = 'given';
        let endpoint  = response.url.split('?')[0];
        let workspace = response.params.link.split('/')[4];

        switch(endpoint) {

            case '/quotes': tabName = 'Sourcing'; break;

        }
    
        showErrorMessage('No Permission', 'Current user does not have access to the ' + tabName + ' tab in workspace ' + workspace);
        return true;

    } else if((response.status !== 200) && (response.status !== 204)) {

        showErrorMessage('Error ' + response.status, 'Failed to retrieve data from PLM for panel ' + panelSettings.headerLabel + '. Please contact your administrator.');
        return true;
        
    }

    if(!isBlank(response.data)) {
        if(!isBlank(response.data.currentState)) {
            panelSettings.elemTop.addClass('status-' + response.data.currentState.title.toUpperCase());
        } else if(!isBlank(response.data.lifecycle)) {
            panelSettings.elemTop.addClass('status-' + response.data.lifecycle.title.toUpperCase());
        }
    }

    return false;

}
function setPanelBookmarkStatus(id, responses) {

    if(!settings[id].bookmark) return;

    $('#' + id + '-bookmark').removeClass('disabled').removeClass('main');

    for(let response of responses) {
        if(response.url.indexOf('/bookmarks?') === 0) {
            for(let bookmark of response.data.bookmarks) {
                let link = response.params.link || settings[id].link;
                if(bookmark.item.link === link) {
                    $('#' + id + '-bookmark').addClass('main');
                }
            }
            break;
        }
    }

}
function setPanelCloneStatus(id, responses) {

    if(!settings[id].cloneable) return;

    for(let response of responses) {
        if(response.url.indexOf('/permissions?') === 0) {
            if(hasPermission(response.data, 'add_items')) {
                $('#' + id + '-clone').removeClass('disabled');
                return;
            }
        }
    }

}
function includePanelTableColumn (fieldId, fieldName, panelSettings, counter) {

    panelSettings.fieldsLimit = panelSettings.fieldsLimit || 100;

    if(Number(panelSettings.fieldsLimit) > counter) {
        if((panelSettings.fieldsIn.length === 0) || ( panelSettings.fieldsIn.includes(fieldId)) || ( panelSettings.fieldsIn.includes(fieldName))) {
            if((panelSettings.fieldsEx.length === 0) || ((!panelSettings.fieldsEx.includes(fieldId)) && (!panelSettings.fieldsEx.includes(fieldName)))) {
                return true;
            }
        }
    }

    return false;

}
function includePanelWorkspace (panelSettings, name, id) {

    let included = false;
    let excluded = false;

    if(panelSettings.workspacesIn.length === 0) {
        included = true;
    } else {
        for(let workspace of panelSettings.workspacesIn) {
            if(workspace == name) { included = true; break; }
            if(workspace ==   id) { included = true; break; }
        }
    }

    if(panelSettings.workspacesEx.length === 0) {
        excluded = false;
    } else {
        for(let workspace of panelSettings.workspacesEx) {
            if(workspace == name) { excluded = true; break; }
            if(workspace ==   id) { excluded = true; break; }
        }
    }

    return (!excluded && included);

}
function setPanelFilterOptions(id, suffix, values) {

    let elemSelect = $('#' + id + '-filter-' + suffix);
    
    if(elemSelect.length === 0) return;

    if(!isBlank(values)) {

        for(let value of values) {

            $('<option></option').appendTo(elemSelect)
                .attr('value', value)
                .html(value);

        }

    }

    if(elemSelect.children().length > 2) elemSelect.show();

}
function setPanelContentActions(id) {

    if(!settings[id].editable) return;
    if(!settings[id].hasOwnProperty('permissions')) return;
    if(!settings[id].hasOwnProperty('relatedWorkspaces')) return;
    if(!settings[id].hasOwnProperty('relatedPermissions')) settings[id].relatedPermissions = [];

    let requests = [];

    if(!hasPermission(settings[id].permissions, 'edit_items')) {
        $('#' + id).removeClass('with-panel-actions');
        $('#' + id + '-actions').hide();
        return;
    }

    if(settings[id].relatedPermissions.length === 0) {
        for(let workspace of settings[id].relatedWorkspaces) {
            let workspaceId = workspace.link.split('/').pop();
            if((settings[id].workspacesIn.length === 0) || ( settings[id].workspacesIn.includes(workspace) || ( settings[id].workspacesIn.includes(workspaceId)))) {
                if((settings[id].workspacesEx.length === 0) || (!settings[id].workspacesEx.includes(workspace) && !settings[id].workspacesEx.includes(workspaceId))) {
                    if((settings[id].createWorkspaceIds.length === 0) || (settings[id].createWorkspaceIds.includes(workspaceId)) || (settings[id].createWorkspaceIds.includes(Number(workspaceId)))) {
                        requests.push($.get('/plm/permissions', { 
                            link      : workspace.link,
                            useCache  : settings[id].useCache,
                            requestor : 'utils.js / setPanelContentActions()'
                        }))
                    }
                }
            }
        }
    }

    
    Promise.all(requests).then(function(responses) {
        
        if(responses.length > 0) settings[id].relatedPermissions = responses;

        if(settings[id].createWorkspaceIds.length === 0) {
            for(let response of settings[id].relatedPermissions) {
                if(hasPermission(response.data, 'add_items')) {
                    $('#' + id + '-action-create').removeClass('disabled');
                    settings[id].createWorkspaceIds.push(response.params.link.split('/')[4]);
                }
            }
        } else {
            let index = 0;
            for(let workspaceId of settings[id].createWorkspaceIds) {
                workspaceId = workspaceId.toString();
                let keep = false;
                for(let response of settings[id].relatedPermissions) {
                    if(hasPermission(response.data, 'add_items')) {
                        let permitted = response.params.link.split('/')[4];
                        if(permitted == workspaceId) {
                            keep = true;
                            break;
                        }
                    }
                }
                if(!keep) {
                    settings[id].createWorkspaceIds.splice(index, 1);
                } else $('#' + id + '-action-create').removeClass('disabled');
                index++;
            }
        }
    });

}
function finishPanelContentUpdate(id, items, linkNew, data) {

    if(isBlank(data)) data = {};

    // Set dynamic panel header
    if(!isBlank(settings[id].headerLabel)) {
        if(settings[id].headerLabel == 'descriptor') {
            if(!isBlank(settings[id].descriptor)) {
                $('#' + id + '-title-main').html(settings[id].descriptor);
            }
        }
    }

    if(!isBlank(items)) {
        if(items.length > 0) {
            switch(settings[id].layout) {
                case 'tree' : genTree (id, items); break;
                case 'table': genTable(id, items); break;
                case 'list' : genTiles(id, items); break;
                case 'grid' : genTiles(id, items); break;
                default     : genTiles(id, items); break;
            }
        }
    }

    let elemContent = $('#' + id + '-content');

    $('#' + id + '-processing').hide();

    if(elemContent.find('.content-item').length > 0) {
        elemContent.show();
        $('#' + id + '-controls').show();
        $('#' + id + '-actions').show();
        $('#' + id + '-footer').show();
    } else {
        elemContent.hide();
        $('#' + id + '-no-data').show();
    }

    enablePanelControls(id);
    highlightNewPanelContent(id, linkNew);

    if(settings[id].counters) updatePanelCalculations(id);
    if(!isBlank(settings[id].afterCompletion)) settings[id].afterCompletion(id, data);
    unhideAllPanelToolbars(id);

}
function highlightNewPanelContent(id, linkNew) {

    if(isBlank(linkNew)) return;

    $('#' + id + '-content').find('.content-item').each(function() {
        if($(this).attr('data-link') === linkNew) $(this).addClass('highlight');
    });

}
function setPanelPaginationControls(id, total) {

    if(!settings[id].pagination) return;

    let elemContent           = $('#' + id + '-content');
    let elemPaginatioControls = $('#' + id + '-pagination-controls');
    let elemPaginationNext    = $('#' + id + '-pagination-next');
    let elemPaginationMessage = $('#' + id + '-pagination-message');
    let count                 = elemContent.find('.content-item').length;

    if(count === 0) { elemPaginatioControls.addClass('hidden'); return; } else elemPaginatioControls.removeClass('hidden');
    
    if(elemPaginationNext.length > 0) {
        if(count < total) elemPaginationMessage.html('Showing ' + count + ' of ' + total + ' records');
                     else elemPaginationMessage.html('Showing all ' + total + ' records');
    }

    if(elemPaginationNext.length > 0) {
        if(count >= total) elemPaginationNext.addClass('hidden'); else elemPaginationNext.removeClass('hidden');
    }

}
function unhideAllPanelToolbars(id) {

    $('#' + id + '-controls').show();
    $('#' + id + '-actions' ).show();
    $('#' + id + '-footer'  ).show();

}



// Filter panel content based on search input
function filterPanelContent(id) {

    let elemSearchInput   = $('#' + id + '-search-input');
    let elemSearchActions = $('#' + id + '-search-actions');
    let searchInputValue  = (elemSearchInput.length === 0) ? '' : elemSearchInput.val().toUpperCase();
    let searchMode        = elemSearchInput.siblings('.icon.default').attr('data-mode');
    let elemTop           = $('#' + id);
    let elemContent       = $('#' + id + '-content');
    let elemNoData        = $('#' + id + '-no-data');
    let toggleSelected    = $('#' + id + '-filter-selected-only');
    let toggleEmpty       = $('#' + id + '-filter-empty-only');
    let toggleFilters     = $('.' + id + '-filter-toggle');
    let selectFilters     = $('.' + id + '-filter');
    let domClassFilters   = settings[id].panelContentFilterClasses || [];
    let filterSelected    = false;
    let filterEmpty       = false;
    let filters           = [];
    let allHidden         = true;
    let clearAllFilters   = (searchInputValue === '');
    let isTree            = elemTop.hasClass('tree') || elemContent.hasClass('tree');

    toggleFilters.each(function() {
        let elemToggle = $(this);
        if(elemToggle.hasClass('toggle-on')) {
            filters.push({
                key   : elemToggle.attr('data-key'),
                value : elemToggle.attr('data-value')
            });
            clearAllFilters = false;
        }
    });

    selectFilters.each(function() {
        
        let elemSelect = $(this);
        let selectValue = elemSelect.val();

        if(selectValue !== 'all') {
            filters.push({
                key   : elemSelect.attr('data-key'),
                value : selectValue
            });
            clearAllFilters = false;
        }

    });

    if(toggleSelected.length > 0) {
        if(toggleSelected.hasClass('toggle-on') || toggleSelected.hasClass('enabled')) {
            filterSelected  = true;
            clearAllFilters = false;
        }  
    }

    if(toggleEmpty.length > 0) {
        if(toggleEmpty.hasClass('toggle-on')) {
            filterEmpty     = true;
            clearAllFilters = false;
        }
    }

    elemContent.find('.content-item').each(function() {

        let elemContentItem = $(this);
        let showContentItem = true;
        let searchMatch     = true;
        let isChecked       = $(this).hasClass('checked');

        if(!isChecked) {

            elemContentItem.removeClass('result');

            if(filterSelected) {
                if(!elemContentItem.hasClass('selected')) showContentItem = false;
            }

            if(showContentItem) {
                for(let filter of filters) {
                    let valueContentItem = elemContentItem.attr(filter.key);
                    if(valueContentItem !== filter.value) showContentItem = false;
                }
            }

            if(searchInputValue !== '') {

                let content = elemContentItem.attr('data-part-number') || '';

                if(elemContentItem.hasClass('tile')) {
                    content += elemContentItem.find('.tile-title').html();
                    content += elemContentItem.find('.tile-subtitle').html();
                    elemContentItem.find('.tile-data').children().each(function() {
                        content += $(this).html();  
                    });
                } else {
                    elemContentItem.children().each(function() {
                        if($(this).children('.image').length === 0) {
                                if($(this).children('input').length === 1) content += $(this).children('input').val();
                            else if($(this).children('textarea').length === 1) content += $(this).children('textarea').val();
                            else content += $(this).text();
                        }
                
                    });

                }

                searchMatch = (content.toUpperCase().indexOf(searchInputValue) >= 0) ? true : false;

            }

            if(showContentItem) {
                if(filterEmpty) {

                    let hasEmptyContent = false;

                    if(elemContentItem.hasClass('tile')) {
                        hasEmptyContent = (elemContentItem.find('.tile-title').html() === '');
                        if(!hasEmptyContent) hasEmptyContent = (elemContentItem.find('.tile-subtitle').html() === '');
                        if(!hasEmptyContent) {
                            elemContentItem.find('.tile-data').children().each(function() {
                                if($(this).html() === '') hasEmptyContent = true;
                            });
                        }
                    } else {
                        elemContentItem.children('.column-editable').each(function() {
                            let elemCell = $(this);
                            if(elemCell.children().length === 0) {
                                hasEmptyContent = (elemCell.html() === '');
                            } else if(elemCell.children('.icon').length < 0) {
                                let fieldData = getFieldValue(elemCell);
                                hasEmptyContent = (isBlank(fieldData.value));
                            } else {
                                let elemControl = elemCell.children().first();
                                let value = elemControl.val();
                                if(isBlank(value)) hasEmptyContent = true;
                            }
                        
                        });
                    }

                    showContentItem = hasEmptyContent;

                }
            }

            if(showContentItem) {

                let matchAdditionalFilter = applyAdditionalContentItemFilter(elemContentItem, showContentItem);

                if(matchAdditionalFilter !== -1) { // if external logic involved
                    if(matchAdditionalFilter !== 0) { // no external filtering active
                        if(!matchAdditionalFilter) {
                            showContentItem = false;
                        } else{
                            searchMatch = true;
                        }
                        clearAllFilters = false;
                    }
                }

            }
        }

        if(showContentItem) {
            if(domClassFilters.length > 0) {
                for(let domClassFilter of domClassFilters) {
                    if(!elemContentItem.hasClass(domClassFilter)) {
                        showContentItem = false;
                        break;
                    } else elemContentItem.addClass('result');
                }
            }
        }

        if(!showContentItem) {
            elemContentItem.hide(); 
        } else if((searchMode === 'filter') && (!searchMatch)) {
            elemContentItem.hide(); 
        } else {
            elemContentItem.show().removeClass('hidden');
            if(!clearAllFilters) {
                if((searchMode === 'filter') || (searchMatch)) elemContentItem.addClass('result');
            }
            allHidden = false;
        }

    });

    if(allHidden) { elemNoData.show(); elemContent.hide(); } else { elemNoData.hide(); elemContent.show(); }

    if(!allHidden) {
        if(!clearAllFilters) {
            if(!filterSelected) {
                if(isTree) {

                    let parents = [];

                    elemContent.find('.content-item').each(function() {

                        // treeUnhideParents($(this));

                        let elemContentItem = $(this);
                        let level           = Number(elemContentItem.attr('data-level'));
                        let isNode          = elemContentItem.hasClass('node');

                        if(level <= parents.length) parents.splice(level - 1);

                        if(elemContentItem.hasClass('result')) {
                            for(let parent of parents) parent.show().removeClass('collapsed').addClass('result-parent');
                        }
            
                        if(isNode) parents.push($(this));

                    });

                }
            }
        }
    }

    elemContent.find('.content-item').removeClass('search-match');

    if(searchMode === 'search') {
        elemSearchActions.children('.icon-continue').removeClass('hidden')
        if(searchInputValue !== '') {
            elemContent.find('.content-item.result').first().each(function() {
                $(this).addClass('search-match');
                let top = $(this).position().top - (elemContent.innerHeight() / 2);
                elemContent.animate({ scrollTop: top }, 500);
            });
        } else {
            elemSearchActions.children('.icon-continue').addClass('hidden');
        }
    }

    if(searchInputValue === '') elemSearchActions.children('.icon-cancel').addClass('hidden');
    else elemSearchActions.children('.icon-cancel').removeClass('hidden');

    updatePanelCalculations(id);

}
function panelContinueSearch(id, direction) {

    let elemContent  = $('#' + id + '-content');
    let elemCurrent  = elemContent.find('.result.search-match');
    let elemContinue = (direction === 'next') ? elemCurrent.nextAll('.result').first() : elemCurrent.prevAll('.result').first();

    if(elemContinue.length > 0) {

        elemContinue.addClass('search-match');
        elemCurrent.removeClass('search-match');
        let top     = elemContinue.position().top - (elemContent.innerHeight() / 2);
                
        elemContent.animate({ scrollTop: top }, 250);

    }

}
function applyAdditionalContentItemFilter(elemContentItem, showContentItem) {

    return -1;

}


// Calculate panel counters in case of relevant events
function updatePanelCalculations(id) {

    // Called whenever the selection or the visible rows change, so charts are kept in sync here
    refreshPanelCharts(id);

    if(!settings[id].hasOwnProperty('counters')) return;
    if(!settings[id].counters                  ) return;

    let elemTop         = $('#' + id);
    let elemsTotals     = elemTop.find('.panel-total');
    let elemsRanges     = elemTop.find('.panel-range');
    let countTotal      = elemTop.find('.content-item').length;
    let countSelected   = elemTop.find('.content-item.selected').length;
    let countFiltered   = elemTop.find('.content-item.result').length;
    let countChanged    = elemTop.find('.content-item.changed').length;
    let countUnique     = 0;
    let links           = [];

    elemsTotals.each(function() {
        
        let elemCellTotal = $(this);
        let index         = elemCellTotal.index();
        let total         = 0;

        elemTop.find('.content-item:visible').each(function() {
            if((countSelected === 0) || ($(this).hasClass('selected'))) {
                let value    = null;
                let elemCell = $(this).children().eq(index);
                if(elemCell.children().length === 0) {
                    value = Number(elemCell.html());
                } else {
                    let fieldData = getFieldValue(elemCell);
                    if(!isBlank(fieldData.value)) {
                        value = Number(fieldData.value);
                    }
                }
                if(value !== null) total += value;
            }
        })

        elemCellTotal.html(total);

    });

    elemsRanges.each(function() {
        
        let elemCellRange = $(this);
        let index         = elemCellRange.index();
        let min           = '';
        let max           = '';

        $('.content-item:visible').each(function() {
            if((countSelected === 0) || ($(this).hasClass('selected'))) {
                let value    = null;
                let elemCell = $(this).children().eq(index);
                if(elemCell.children().length === 0) {
                    value = Number(elemCell.html());
                } else {
                    let fieldData = getFieldValue(elemCell);
                    if(!isBlank(fieldData.value)) {
                        value = Number(fieldData.value);
                    }
                }
                if(value !== null) {
                    if(min === '') min = value
                    else if(value < min) min = value;
                    if(max === '') max = value;
                    else if(value > max) max = value;
                }
            }
        })

        elemCellRange.html(min + ' - ' + max);

    });

    if(!elemTop.hasClass('with-panel-counters')) return;

    let elemCounterTotal    = $('#' + id + '-counter-total');
    let elemCounterUnique   = $('#' + id + '-counter-unique');
    let elemCounterFiltered = $('#' + id + '-counter-filtered');
    let elemCounterSelected = $('#' + id + '-counter-selected');
    let elemCounterChanged  = $('#' + id + '-counter-changed');

    elemCounterTotal.html(countTotal + ' total');

    if(elemCounterUnique.length > 0) {
        elemTop.find('.content-item').each(function() {
            let link = $(this).attr('data-link');
            if(!links.includes(link)) { links.push(link); countUnique++; }
        });
        elemCounterUnique.html(countUnique + ' unique');
    }

    if(elemCounterFiltered.length > 0) {
        if(countFiltered > 0) {
            elemCounterFiltered.html(countFiltered + ' matches').addClass('not-empty');
        } else { elemCounterFiltered.html('').removeClass('not-empty'); } 
    }

    if(elemCounterSelected.length > 0) {
        if(countSelected > 0) {
            elemCounterSelected.html(countSelected + ' selected').addClass('not-empty');
        } else { elemCounterSelected.html('').removeClass('not-empty'); } 
    }

    if(elemCounterChanged.length > 0) {
        if(countChanged > 0) {
            elemCounterChanged.html(countChanged + ' changed').addClass('not-empty');
        } else { elemCounterChanged.html('').removeClass('not-empty'); } 
    }

}



// Panel Selection Controls
function panelSelectAll(id, elemClicked) {

    let elemTop            = $('#' + id );
    let elemContent        = $('#' + id + '-content');

    elemContent.find('.content-item').addClass('selected').addClass('checked');
    elemContent.find('.content-select-all').addClass('icon-check-box-checked').removeClass('icon-check-box');

    updatePanelCalculations(id);
    togglePanelToolbarActions(id);

    if(elemTop.hasClass('tree')) {
        treeUpdatePath(elemClicked);
        selectInViewer(id);
    }

    panelSelectAllDone(id, elemClicked);

}
function panelSelectAllDone(id, elemClicked) {}
function panelDeselectAll(id, elemClicked) {

    let elemTop            = $('#' + id );
    let elemContent        = $('#' + id + '-content');
    let elemFilterSelected = $('#' + id + '-filter-selected-only');

    elemContent.find('.content-item').removeClass('selected').removeClass('checked').removeClass('highlighted');
    elemContent.find('.content-select-all').removeClass('icon-check-box-checked').addClass('icon-check-box');

    if(elemFilterSelected.length > 0) elemFilterSelected.removeClass('toggle-on').addClass('toggle-off');

    filterPanelContent(id);
    updatePanelCalculations(id);
    togglePanelToolbarActions(id);

    if(elemTop.hasClass('tree')) {
        treeUpdatePath(elemClicked);
        selectInViewer(id);
    }

    panelDeselectAllDone(id, elemClicked);

}
function panelDeselectAllDone(id, elemClicked) {}



// When selection changes, update viewer
function selectInViewer(id) {

    if(!settings[id].hasOwnProperty('viewerSelection')) return;
    if(!settings[id].viewerSelection) return;

    let elemsSelected = $('#' + id).find('.content-item.selected');

    if(elemsSelected.length === 0) {
    
        viewerResetSelection();
        
    } else {

        let partNumbers = [];

        elemsSelected.each(function() {
            let partNumber = $(this).attr('data-part-number');
            if(!partNumbers.includes(partNumber)) partNumbers.push(partNumber);
            
        });

        viewerSelectModels(partNumbers);

    }

}



// Panel reset (selection & filters)
function panelReset(e, id) {
    
    e.preventDefault();
    e.stopPropagation();

    let elemContent = $('#' + id + '-content');
    let elemSearch  = $('#' + id + '-search-input');

    elemContent.find('.content-item').removeClass('result').removeClass('selected').removeClass('hidden');
    
    if(elemSearch.length > 0) elemSearch.val('');

    treeResetPath(id);
    filterPanelContent(id);
    updatePanelCalculations(id);
    togglePanelToolbarActions(id);
    viewerResetSelection();

    panelResetDone(id);

}
function panelResetDone(id) {}



// Save changes in editable table
function savePanelTableChanges(id) {

    appendOverlay(false);

    $.get('/plm/sections', { wsId : settings[id].wsId, link : settings[id].link }, function(response) {
        console.log(response);
        saveListChanges(id, response.data);
    });


}
function saveListChanges(id, sections) {

    let elemTop     = $('#' + id);
    let listChanges = elemTop.find('.content-item.changed')

    if(listChanges.length === 0) {

        $('#' + id + '-save').hide();
        updatePanelCalculations(elemTop.attr('id'));
        savePanelTableChangesDone(id);
        $('#overlay').hide();

    } else {

        let requests = [];
        let elements = [];

        listChanges.each(function() {

            if(requests.length < requestsLimit) {

                let elemItem = $(this);

                let params = { 
                    'link'     : elemItem.attr('data-link'),
                    'sections' : []
                };      
        
                elemItem.children('.changed').each(function() {
                    addFieldToPayload(params.sections, sections, $(this), null, null, false);
                });

                console.log(params);

                requests.push($.post('/plm/edit', params));
                elements.push(elemItem);

            }

        });

        Promise.all(requests).then(function(responses) {

            for(let element of elements) {
                element.removeClass('changed');
                element.children().removeClass('changed');
            }

            saveListChanges(id, sections);

        });

    }

}
function savePanelTableChangesDone(id) {}



// Append further fields to HTML tile
function appendTileDetails(elemTile, data) {

    let elemDetails = elemTile.find('.tile-details').first();
    let elemData    = $('<div></div>').appendTo(elemDetails).addClass('tile-data');

    for(let field of data) {

        let elemAppend = $('<div></div>').html(field[1]);

        if(field[0] !== '') {
            let classNames = field[0].split(' ');
            for(let className of classNames) elemAppend.addClass(className);
        }

        if((field[1] !== '' ) || field[2]) elemAppend.appendTo(elemData);
    
    }

}


// Search in list of tiles
function searchInTiles(id, elemInput) {

    let elemContent = $('#' + id + '-content');
    let filterValue = elemInput.val().toLowerCase();

    if(isBlank(filterValue)) {
        
        elemContent.children('.tile').show();
        elemContent.children('.workspace-items-group').show();
        elemContent.children('.workspace-items-group').find('.tile').show();

    } else {
        
        elemContent.children('.tile').hide();
        elemContent.children('.workspace-items-group').hide();
        elemContent.children('.workspace-items-group').find('.tile').hide();

        elemContent.children('.tile').each(function() {
            let elemTile = $(this);
            elemTile.find('.tile-details').children().each(function() {
                let value = $(this).html().toLowerCase();
                if(value.indexOf(filterValue) > -1) elemTile.show();
            });
        });

        elemContent.children('.workspace-items-group').each(function() {
            $(this).find('.tile').each(function() {
                let elemTile = $(this);
                elemTile.find('.tile-details').children().each(function() {
                    let value = $(this).html().toLowerCase();
                    if(value.indexOf(filterValue) > -1) {
                        elemTile.show();
                        $(this).closest('.workspace-items-group').show();
                    }
                });
            });
        });

    }    

}


// Cycle through defined content sizes
function panelResizeContents(id, contentSizes) {

    let elemContent = $('#' + id + '-content');

    for(let index = 0; index < contentSizes.length; index++) {
        if(elemContent.hasClass(contentSizes[index])) {
            elemContent.removeClass(contentSizes[index]);
            let indexNew = (index + 1) % contentSizes.length;
            elemContent.addClass(contentSizes[indexNew]);
            return;
        }
    }

}



// Generate tree display and functionality
function genTree(id, items) {

    let elemContent = $('#' + id + '-content');
    let elemTable = $('<table></table>').appendTo(elemContent)
        .attr('id', id + '-table')
        .addClass('tree-table')
        .addClass('fixed-header');

    let elemTHead = $('<thead></thead>').appendTo(elemTable).attr('id', id + '-thead').addClass('tree-thead');
    let elemTBody = $('<tbody></tbody>').appendTo(elemTable).attr('id', id + '-tbody').addClass('tree-tbody');

    elemContent.closest('.panel-top').addClass('tree');

    if(settings[id].hideTreeColumns) $('#' + id).addClass('tree-columns-hidden');

    genTreeHeaders(id, elemTHead);
    (id, elemTBody, items);
    genTreePath(id);
    genRefDesColumn(id, elemTHead);
    enableTreeToggles(id);

    if(settings[id].hideTableHeader) elemTHead.remove();
    if(settings[id].collapseContents) collapseAllNodes(id);

    return elemTable;

}
// Reference designators : add a column with the number of entries stored in a field (separated by ';') and expand them on click
function getRefDesFieldValue(item, column, layout) {

    if(isBlank(item) || isBlank(column)) return null;

    let value = null;

    if(layout === 'tree') {
        if(!isBlank(item.details)) value = item.details[column.fieldId];
    } else if(!isBlank(item.data)) {
        for(let field of item.data) {
            if(field.fieldId === column.fieldId) { value = field.value; break; }
        }
    }

    if(isBlank(value)) return null;
    if(typeof value === 'object') value = value.title || '';

    return value;

}
// The layout is not a setting of all panels (e.g. insertBOM), trees are identified by their table
function getRefDesLayout(id) {

    if(settings[id].layout === 'tree') return 'tree';
    if($('#' + id + '-table').hasClass('tree-table')) return 'tree';

    return settings[id].layout || 'table';

}
function findRefDesColumn(id, label) {

    if(isBlank(label)) return null;

    const normalize = function(text) { return (text || '').toString().replace(/\s+/g, ' ').trim().toLowerCase(); }

    label = normalize(label);

    // Match the display name first, the field ID and name as fallbacks
    for(let key of ['displayName', 'fieldId', 'name']) {
        for(let column of settings[id].columns || []) {
            if(column.included === false) continue;
            if(normalize(column[key]) === label) return column;
        }
    }

    return null;

}
function genRefDesColumn(id, elemTHead) {

    if(isBlank(settings[id].expandRefDes)) return;

    let columnRefDes = findRefDesColumn(id, settings[id].expandRefDes);

    if(columnRefDes === null) {
        console.warn('expandRefDes : no column found with the label "' + settings[id].expandRefDes + '" in panel "' + id + '". Available columns :', (settings[id].columns || []).map(function(column) { return column.displayName + ' (' + column.fieldId + ')'; }));
        return;
    }

    let layout        = getRefDesLayout(id);
    let labelCompare  = settings[id].compareRefDesAgainst || settings[id].compareReferenceDesignatorAgainst;
    let columnCompare = findRefDesColumn(id, labelCompare);
    let elemTBody     = $('#' + id + '-tbody');
    let elemTHRow     = elemTHead.children('tr').first();

    // Tables get a leading column, trees show the toggle where the tree navigation is displayed
    if(layout !== 'tree' && elemTHRow.length > 0 && elemTHRow.children('.refdes-toggle').length === 0) {
        $('<th></th>').prependTo(elemTHRow).addClass('refdes-toggle');
    }

    console.log('RefDes : panel "' + id + '", layout "' + layout + '", column "' + columnRefDes.fieldId + '", rows ' + elemTBody.children('tr.content-item').length + ', header rows ' + elemTHRow.length);

    elemTBody.children('tr.content-item').each(function() {

        let elemRow = $(this);

        if(elemRow.data('refdesDone')) return;
        elemRow.data('refdesDone', true);

        let elemCell = (layout === 'tree') ? null : $('<td></td>').prependTo(elemRow).addClass('refdes-toggle');

        if(elemRow.hasClass('node')) return;

        let item    = elemRow.data('item');
        let value   = getRefDesFieldValue(item, columnRefDes, layout);
        let entries = isBlank(value) ? [] : value.toString().split((value.toString().indexOf(';') >= 0) ? ';' : ',').map(function(entry) { return entry.trim(); }).filter(function(entry) { return entry !== ''; });

        // Expected number of instances (trees : total quantity)
        let expected = null;

        if(columnCompare !== null) {
            let compareValue = getRefDesFieldValue(item, columnCompare, layout);
            if(!isBlank(compareValue)) {
                let number = parseFloat(compareValue.toString().replace(',', '.'));
                if(!isNaN(number)) expected = number;
            }
        }
        // The quantity of the BOM entry is not necessarily a column of the view
        else if(['quantity', 'qty'].includes((labelCompare || '').toString().trim().toLowerCase()) && !isBlank(item) && !isBlank(item.quantity)) {
            let number = Number(item.quantity);
            if(!isNaN(number)) expected = number;
        }

        // Trees : total quantities, the entries are listed per BOM entry
        let factor = 1;
        let actual = entries.length;

        if(layout === 'tree' && expected !== null && !isBlank(item) && Number(item.quantity) > 0 && !isBlank(item.totalQuantity)) {
            factor   = Number(item.totalQuantity) / Number(item.quantity);
            expected = expected * factor;
            actual   = actual   * factor;
        }

        elemRow.attr('data-refdes-toggle', entries.length);
        elemRow.data('refdes', { entries : entries, expected : (expected === null) ? null : Math.round(expected * 1000) / 1000, actual : actual, perEntry : factor });

        let elemLink = $('<span></span>').addClass('refdes-toggle').addClass('icon').addClass('icon-plus')
            .attr('title', entries.length + ' reference designator' + ((entries.length === 1) ? '' : 's') + ((expected === null) ? '' : ' of ' + (Math.round(expected * 1000) / 1000 / factor) + ' expected'))
            .click(function(e) {
                e.stopPropagation();
                e.preventDefault();
                toggleRefDesRows(id, elemRow);
            });

        if(layout === 'tree') {
            elemLink.addClass('tree-nav').prependTo(elemRow.children('td.tree-first-col').first());
        } else elemLink.appendTo(elemCell);

        if(expected !== null) {
            if(actual > expected) elemLink.addClass('refdes-over');
            else if(actual < expected) elemLink.addClass('refdes-under');
        }

    });

}
function toggleRefDesRows(id, elemRow) {

    let elemNext = elemRow.next();

    if(elemNext.hasClass('refdes-row')) {
        elemNext.remove();
        elemRow.removeClass('refdes-expanded');
        elemRow.find('.refdes-toggle').removeClass('icon-minus').addClass('icon-plus');
        return;
    }

    let refDes = elemRow.data('refdes');

    if(isBlank(refDes)) return;

    let layout   = getRefDesLayout(id);
    let count    = refDes.entries.length;
    let expected = refDes.expected;
    let total    = count;
    let limit    = count;

    // Entries above the expected quantity are marked, missing ones get placeholders
    if(expected !== null) {
        limit = Math.round(expected / refDes.perEntry);
        total = Math.max(count, limit);
    }

    // One row and one cell, the entries are displayed as divs inside of it
    let elemSub = $('<tr></tr>').insertAfter(elemRow).addClass('refdes-row');

    if(layout === 'tree') {
        let level = Number(elemRow.attr('data-level')) + 1;
        elemSub.attr('data-level', level).addClass('level-' + level);
    }

    let elemCell = $('<td></td>').appendTo(elemSub).addClass('refdes-cell').attr('colspan', elemRow.children('td').length);

    if(total === 0) $('<div></div>').appendTo(elemCell).addClass('refdes-none').text('No reference designators defined');

    for(let index = 0; index < total; index++) {

        let isMissing = (index >= count);
        let isOver    = (!isMissing && expected !== null && index >= limit);
        let elemEntry = $('<div></div>').appendTo(elemCell).addClass('refdes-entry')
            .attr('data-link'        , elemRow.attr('data-link'))
            .attr('data-part-number' , elemRow.attr('data-part-number'))
            .attr('data-refdes'      , isMissing ? '' : refDes.entries[index])
            .attr('data-refdes-index', index + 1)
            .text(isMissing ? 'Missing' : refDes.entries[index]);

        if(isMissing) elemEntry.addClass('refdes-missing');
        if(isOver   ) elemEntry.addClass('refdes-exceeding');

        // Missing instances can only be dropped, existing ones follow the settings of the panel
        if(settings[id].dragable && !isMissing) {
            elemEntry.attr('draggable'  , 'true');
            elemEntry.attr('ondragstart', settings[id].onDragStart);
            elemEntry.attr('ondragend'  , settings[id].onDragEnd  );
        }

        if(settings[id].dropable) {
            elemEntry.attr('ondragenter', settings[id].onDragEnter);
            elemEntry.attr('ondragover' , settings[id].onDragOver );
            elemEntry.attr('ondragleave', settings[id].onDragLeave);
            elemEntry.attr('ondrop'     , settings[id].onDrop     );
        }

    }

    elemRow.addClass('refdes-expanded');
    elemRow.find('.refdes-toggle').removeClass('icon-plus').addClass('icon-minus');

}
function genTreeHeaders(id, elemTHead) {
    
    let elemTHRow = $('<tr></tr>').appendTo(elemTHead);

    if(settings[id].multiSelect) {

        let elemToggleAll = $('<th></th>')
            .attr('id', id + '-select-all')
            .addClass('content-select-all')
            .addClass('icon')
            .addClass('icon-check-box')
            .click(function(e) {
                clickSelectAllCheckbox(e, $(this));
            });


        $('<th></th>').addClass('content-item-check-box').appendTo(elemTHRow).append(elemToggleAll);

    }

    $('<th></th>').appendTo(elemTHRow)
        .html('Item')
        .attr('data-id', 'descriptor').attr('data-title', 'Item').attr('data-type', 'string');

}
//TODO : alignment of genBOMRows and genTreeRows : replaces the tbody creation formerly done in genBOMRows
function genTreeTBody(id, elemTable) {

    return $('<tbody></tbody>').appendTo(elemTable).attr('id', id + '-tbody').addClass('tree-tbody').addClass('bom-tbody');

}
function genTreeRows(id, elemTBody, items) {   

    if(elemTBody == null) elemTBody = $('#' + id + '-tbody');

    settings[id].skipRootItem   = settings[id].skipRootItem   || true;
    settings[id].hideTreeNumber = settings[id].hideTreeNumber || true;

    let index = (settings[id].skipRootItem) ? 1 : 0;

    //TODO : alignment of genBOMRows and genTreeRows : state variables moved here from genBOMRows
    let firstLeaf = true;
    let hideLevel = -1;

    for(index; index < items.length; index++) {

        let item = items[index];

        //TODO : alignment of genBOMRows and genTreeRows : filtering by hideItems / hideChildren / workspacesIn / workspacesEx moved here from genBOMRows
        let hideItem      = false;
        let classesList   = [];
        let hideItemsList = settings[id].hideItems    || [];
        let hideChildList = settings[id].hideChildren || [];
        let workspacesIn  = settings[id].workspacesIn || [];
        let workspacesEx  = settings[id].workspacesEx || [];
        let details       = item.details || {};

        if(item.level <= hideLevel) {
            hideLevel = -1;
            hideItem  = false;
        } else if(hideLevel > -1) { hideItem = true; }

        for(let filter of hideItemsList) {
            if(details[filter.fieldId] == filter.value) {
                hideItem  = true;
                hideLevel = item.level;
                break;
            }
        }

        if(!hideItem) {
            for(let filter of hideChildList) {
                if(details[filter.fieldId] == filter.value) {
                    item.hasChildren = false;
                    hideLevel        = item.level;
                    if(filter.hasOwnProperty('className')) classesList.push(filter.className);
                    break;
                }
            }
        }

        if(hideItem) {
            item.hidenItem = true;
            continue;
        }

        //TODO : alignment of genBOMRows and genTreeRows : revision suffix and workspace filters moved here from genBOMRows
        if(settings[id].hideDescriptorRev && !isBlank(item.title)) item.title = item.title.split(' [REV')[0];

        if((workspacesIn.length > 0) || (workspacesEx.length > 0)) {

            let workspaceLink = (item.link || '').split('/items/')[0];
            let workspaceName = '';

            if(!isBlank(settings[id].workspaces)) {
                for(let ws of settings[id].workspaces.items) if(ws.link === workspaceLink) { workspaceName = ws.title; break; }
            }

            if((workspacesIn.length > 0) && (!workspacesIn.includes(workspaceName))) continue;
            if((workspacesEx.length > 0) && ( workspacesEx.includes(workspaceName))) continue;

        }

        let elemRow = genTreeRow(id, item);
            elemRow.appendTo(elemTBody);

        //TODO : alignment of genBOMRows and genTreeRows : first-leaf and custom classes of hideChildren filters moved here from genBOMRows
        if(!item.hasChildren) {
            if(firstLeaf) elemRow.addClass('first-leaf');
            firstLeaf = false;
        }

        for(let className of classesList) elemRow.addClass(className);

        // let elemRow = $('<tr></tr>').appendTo(elemTBody)
        //     .attr('data-part-number', item.partNumber)
        //     .attr('data-link'       , item.link)
        //     .attr('data-title'      , item.title)
        //     .attr('data-title'      , item.title)
        //     .attr('data-level'      , item.level)
        //     .addClass('level-' + item.level)
        //     .addClass('content-item')
        //     .click(function (e) {
        //         clickContentItem(e, $(this));
        //     }).dblclick(function(e) {
        //         e.preventDefault();
        //         e.stopPropagation();
        //         if(!isBlank(settings[id].onDblClickItem)) settings[id].onDblClickItem($(this));
        //         else if(settings[id].openOnDblClick) openItemByLink($(this).attr('data-link'));
        //     });


        // if(!isBlank(item.domProperties)) {
        //     for(domProperty of item.domProperties) {
        //         elemRow.attr('data-' + domProperty.key, domProperty.value);
        //     }
        // }

        // if(settings[id].multiSelect) {

        //     $('<td></td>').appendTo(elemRow)
        //         .html('<div class="icon icon-check-box xxs"></div>')
        //         .addClass('content-item-check-box')
        //         .click(function(e) {
        //             clickContentItemCheckbox(e, $(this));
        //         });
    
        // }        

        // $('<td></td>').appendTo(elemRow).addClass('tree-color');

        // let elemFirstCol = $('<td></td>').appendTo(elemRow).addClass('tree-first-col');

        // if(item.hasChildren) {
        //     $('<span></span>').appendTo(elemFirstCol).addClass('tree-nav').addClass('icon');
        //     elemRow.addClass('node');
        // } else elemRow.addClass('leaf');

        // if(!settings[id].hideTreeNumber) $('<span></span>').appendTo(elemFirstCol).addClass('tree-number');

        // $('<span></span>').appendTo(elemFirstCol).addClass('tree-title').html(item.title);

    }

}
function genTreeRow(id, item, level, flagNew) {

    item = item || {
        partNumber : '',
        link       : '',
        title      : '',
        level      : level || 1
    }

    flagNew = flagNew || false;

    let elemRow = $('<tr></tr>')
        .attr('data-part-number', item.partNumber)
        .attr('data-link'       , item.link)
        .attr('data-title'      , item.title)
        .attr('data-level'      , item.level)
        .addClass('level-' + item.level)
        .addClass('content-item')
        .addClass('tree-item')
        //TODO : alignment of genBOMRows and genTreeRows : class bom-item added as used by BOM styles and selectors
        .addClass('bom-item')
        .click(function (e) {
            clickContentItem(e, $(this));
        }).dblclick(function(e) {
            e.preventDefault();
            e.stopPropagation();
            if(!isBlank(settings[id].onDblClickItem)) settings[id].onDblClickItem($(this));
            else if(settings[id].openOnDblClick) openItemByLink($(this).attr('data-link'));
        });

    //TODO : alignment of genBOMRows and genTreeRows : BOM data attributes moved here from genBOMRows, only set if available in the item
    const bomAttributes = {
        'data-number'        : item.number,
        'data-number-path'   : item.path,
        'data-level-path'    : item.numberPath,
        'data-revision'      : item.revision,
        'data-dmsId'         : isBlank(item.link) ? undefined : item.link.split('/')[6],
        'data-root-link'     : item.root,
        'data-parent'        : item.linkParent,
        'data-edgeId'        : item.edgeId,
        'data-quantity'      : item.quantity,
        'data-total-quantity': item.totalQuantity,
        'data-modelid'       : item.modelId,
        'data-componentid'   : item.componentId
    }

    for(let [key, value] of Object.entries(bomAttributes)) {
        if(typeof value !== 'undefined') elemRow.attr(key, value);
    }

    if(!isBlank(item.domProperties)) {
        for(domProperty of item.domProperties) {
            elemRow.attr('data-' + domProperty.key, domProperty.value);
        }
    }

    if(settings[id].multiSelect) {

        $('<td></td>').appendTo(elemRow)
            .html('<div class="icon icon-check-box xxs"></div>')
            .addClass('content-item-check-box')
            .click(function(e) {
                clickContentItemCheckbox(e, $(this));
            });

    }        

    if(settings[id].dragable) {

        elemRow.attr('draggable'  , 'true');
        elemRow.attr('ondragstart', settings[id].onDragStart);
        elemRow.attr('ondragend'  , settings[id].onDragEnd  );

    }

    if(settings[id].dropable) {

        elemRow.attr('ondragenter', settings[id].onDragEnter);
        elemRow.attr('ondragover' , settings[id].onDragOver );
        elemRow.attr('ondragleave', settings[id].onDragLeave);
        elemRow.attr('ondrop'     , settings[id].onDrop     );

    }


    $('<td></td>').appendTo(elemRow).addClass('tree-color');

    //TODO : alignment of genBOMRows and genTreeRows : class bom-first-col added as used by BOM styles and selectors
    let elemFirstCol = $('<td></td>').appendTo(elemRow).addClass('tree-first-col').addClass('bom-first-col');

    if(item.hasChildren) {
        elemRow.addClass('node');
        $('<span></span>').appendTo(elemFirstCol)
        .addClass('tree-nav')
        .addClass('icon')
        .click(function(e) {
            clickTreeToggle(e, $(this))
        });
    } else {
        elemRow.addClass('leaf');
    }

    if(!settings[id].hideTreeNumber) {
        let elemTreeNumber = $('<span></span>').appendTo(elemFirstCol).addClass('tree-number');
        if(typeof item.number !== 'undefined') elemTreeNumber.html(item.level + '.' + item.number);
    }

    if(!settings[id].hideDescriptor  ) $('<span></span>').appendTo(elemFirstCol).addClass('tree-descriptor').html(item.title);
    if( settings[id].treeShowQuantity) $('<span></span>').appendTo(elemRow).addClass('tree-quantity').html(bomQuantity);

    if(settings[id].editable) {
        // elemFirstCol.children('.tree-descriptor').attr('contenteditable', true);
        // elemFirstCol.children('.tree-quantity').attr('contenteditable', true);

    }

    if(settings[id].treeShowRestricted) {
        $('<td></td>').appendTo(elemRow)
            .addClass('tree-icon')
            .addClass('tree-column-locks')
            //TODO : alignment of genBOMRows and genTreeRows : class bom-column-locks added to match genBOMHeaders
            .addClass('bom-column-locks');
    }

    genTreeRowCells(id, item, elemRow, elemFirstCol);
    genTreeRowActions(id, elemFirstCol);

    if(flagNew) treeSetItemChanged(elemRow);

    elemRow.data('item', item);

    // $('<span></span>').appendTo(elemFirstCol).addClass('tree-title').html(item.title);

    return elemRow;

}
function genTreeRowActions(id, elemRow) {

    if(!settings[id].editStructure) return;

    let elemActions = $('<div></div>').appendTo(elemRow)
        .addClass('tree-actions')
        .addClass('content-item-actions');

    if(settings[id].openSelectedInPLM) {
        $('<div></div>').appendTo(elemActions)
            .addClass('content-item-action-open')
            .addClass('button')
            .addClass('icon')
            .addClass('icon-open')
            .click(function(e) {
                e.stopPropagation();
                openItemByLink($(this).closest('.content-item').attr('data-link'));
            });
    }

    $('<div></div>').appendTo(elemActions)
        .addClass('content-item-action-add')
        .addClass('button')
        .addClass('icon')
        .addClass('icon-create')        
        .click(function(e) {
            e.stopPropagation();
            treeAddRow(id, $(this));
            treeUpdateNumbersAndLevels(id);
        });     

    $('<div></div>').appendTo(elemActions)
        .addClass('content-item-action-delete')
        .addClass('button')
        .addClass('icon')
        .addClass('icon-delete')
        .click(function(e) {
            e.stopPropagation();
            treeDeleteNode($(this));
            treeUpdateNumbersAndLevels(id);
        });        

    $('<div></div>').appendTo(elemActions)
        .addClass('content-item-action-undelete')
        .addClass('button')
        .addClass('icon')
        .addClass('icon-undo')
        .click(function(e) {
            e.stopPropagation();
            treeUndeleteNode($(this));
            treeUpdateNumbersAndLevels(id);
        });        

}
function genTreeRowCells(id, item, elemRow, elemFirstCol) {

    let index = 0;

    item.details = item.details || [];

    for(let column of settings[id].columns) {

        if(column.included) {

            let value      = item.details[column.fieldId];
            let elemCell   = $('<td></td>');
            let isEditable = false;

            if(column.hasOwnProperty('editability')) {
                if(column.editability === 'ALWAYS') {
                    isEditable = true;
                }
            }

            if(!settings[id].hideDescriptor || (index > 0)) {
                elemCell.appendTo(elemRow);
            } else {
                elemCell = $('<span></span>').appendTo(elemFirstCol).addClass('bom-descriptor');
            }

            if(settings[id].editable && isEditable) {

                if(column.type.title === 'Radio Button') {
                    column.type.title = 'Single Selection';
                }

                // column.id = column.fieldId;
                // let data = [{ id : column.fieldId, value : getBOMCellValue(edge.child, column.__self__.urn, bom.nodes, 'title')}];
                insertField(settings[id], elemCell, column, item.details, settings[id].picklists, false, false);

            } else {

                // if(column.fieldTab === 'STANDARD_BOM') value = getBOMEdgeValue(edge, column.__self__.urn, null, '');
                // else value = getBOMCellValue(edge.child, column.__self__.urn, bom.nodes, 'title');

                //TODO : alignment of genBOMRows and genTreeRows : formula field handling moved here from genBOMRowCells
                if(column.formulaField) {
                    elemCell.addClass('field-computed');
                    elemCell.addClass('no-scrollbar');
                    elemCell.html($('<div></div>').html(value).text());
                } else elemCell.html(value);

                elemCell.addClass('bom-column-'  + column.fieldId.toLowerCase())
                    .addClass('tree-column-' + column.fieldId.toLowerCase());

            }

            index++;

        }

    }

}
function genTreePath(id) {

    if(!settings[id].hasOwnProperty('treePath')) return;
    if(!settings[id].treePath) return;

    $('<div></div>').appendTo($('#' + id))
        .attr('id', id + '-tree-path')
        .addClass('tree-path-empty')
        .addClass('tree-path')
        .addClass('no-scrollbar');

    let elemTreeGoTo = $('<div></div>').appendTo($('#' + id))
        .attr('id', id + '-tree-goto')
        .addClass('tree-go-to');

    $('<div></div>').appendTo(elemTreeGoTo)
        .attr('id', id + '-tree-go-to-top')
        .addClass('tree-go-to-top')
        .addClass('button')
        .addClass('icon')
        .addClass('icon-top')
        .attr('title', 'Scroll to top')
        .click(function() {
            treeScrollToTop(id);
        });

    $('<div></div>').appendTo(elemTreeGoTo)
        .attr('id', id + '-tree-go-to-bottom')
        .addClass('tree-go-to-bottom')
        .addClass('button')
        .addClass('icon')
        .addClass('icon-bottom')
        .attr('title', 'Scroll to bottom')
        .click(function() {
            treeScrollToBottom(id);
        });

    $('#' + id).addClass('with-tree-path');

}
function enableTreeToggles(id) {

//     $('#' + id).find('.tree-nav').click(function(e) {
//         clickTreeToggle(e, $(this))
//     });

}
function clickTreeToggle(e, elemClicked) {

    e.stopPropagation();
    e.preventDefault();

    let elemItem    = elemClicked.closest('tr');
    let elemTop     = elemItem.closest('.panel-top');
    let id          = elemTop.attr('id');
    let level       = Number(elemItem.attr('data-level'));
    let levelNext   = level - 1;
    let levelHide   = level + 2;
    let elemNext    = elemClicked.closest('tr');
    let elemSearch  = $('#' + id + '-search-input');
    let filterValue = (elemSearch.length > 0) ? elemSearch.val().toLowerCase() : '';
    let doExpand    = elemItem.hasClass('collapsed');
    let isFiltered  = (isBlank(filterValue)) ? false : true;

    if(e.shiftKey) levelHide = 100;

    elemItem.toggleClass('collapsed');

    do {

        elemNext  = elemNext.next();
        levelNext = Number(elemNext.attr('data-level'));

        if(levelNext > level) {
            if(doExpand) {
                if(levelHide > levelNext) {
                    if((!isFiltered) || elemNext.hasClass('result') || elemNext.hasClass('result-parent')) {
                        elemNext.removeClass('hidden');
                        if(e.shiftKey) {
                            elemNext.removeClass('collapsed');
                        }
                    }
                }
            } else {
                elemNext.addClass('hidden');
                elemNext.addClass('collapsed');
            }
        }

    } while(levelNext > level);

}
function expandAllNodes(id) {

    $('#' + id + '-content').find('.content-item').removeClass('hidden').removeClass('collapsed');
    filterPanelContent(id);
    
}
function collapseAllNodes(id) {

    $('#' + id + '-content').find('.content-item').each(function() {
        if(!$(this).hasClass('level-1')) {
            $(this).addClass('hidden');
        }
        if($(this).hasClass('node')) $(this).addClass('collapsed');
    });
    
}
function getTreeItemParent(elemItem, selector) {

    if(isBlank(selector)) selector = '.tree-item';

    let level = Number(elemItem.attr('data-level'));
    
    elemItem.prevAll(selector).each(function() {

        let elemNext  = $(this);
        let nextLevel = Number(elemNext.attr('data-level'));

        if(nextLevel < level) {

            return elemNext;

        }

    });

    return null;

}
function getTreeItemPath(elemItem, pathSeparator) {

    if(isBlank(pathSeparator)) pathSeparator = '|'

    let title = elemItem.attr('data-part-number') || elemItem.attr('data-title');
    let level = Number(elemItem.attr('data-level'));
    let link  = elemItem.attr('data-link');

    let result = {
        link   : link,
        links  : [link],
        title  : title,
        level  : level,
        items  : [elemItem],
        titles : [title],
        levels : [level],
        string : title
    }
    
    elemItem.prevAll('tr.content-item').each(function() {

        let elemNext  = $(this);
        let nextLevel = Number(elemNext.attr('data-level'));

        if(nextLevel < level) {

            title = elemNext.attr('data-part-number') || elemNext.attr('data-title');
            result.links.unshift(elemNext.attr('data-link'));
            result.string = title + pathSeparator + result.string;
            result.items.unshift(elemNext);
            result.titles.unshift(title);
            result.levels.unshift(nextLevel);

            level = nextLevel;

        }

    });

    return result;

}
function treeUpdatePath(elemClicked) {

    let elemTop  = elemClicked.closest('.panel-top');
    let id       = elemTop.attr('id');
    let elemPath = $('#' + id + '-tree-path');

    if(!elemTop.hasClass('tree')) return;
    if(elemPath.length   ===   0) return;
    
    elemPath.html('').addClass('tree-path-empty');
    
    if(!elemClicked.hasClass('selected')) return;
    
    let path      = getTreeItemPath(elemClicked);
    let index     = 0;
    let pathTitle = settings[id].treePathTitle;

    elemPath.removeClass('tree-path-empty');

    for(let item of path.items) {

        let title = item.attr('data-part-number') || item.attr('data-title') || '';

        if(title !== '') title = title.split(' - ')[0];
       
        if(pathTitle == 'dynamic') {
            if(index < path.items.length - 1) {
                title = item.children('.tree-first-col').find('.tree-number').html();
            } else {
                title = item.children('.tree-first-col').children().last().html();
            }
        }

        if(title === '') {
            let elemNumber = item.find('.tree-number').first();
            if(elemNumber.length > 0) title = elemNumber.html();
        }

        let elemItem = $('<div></div>').appendTo(elemPath)
            .attr('data-number', item.attr('data-number'))
            .attr('data-index', item.index())
            .html(title);

        if(path.items.length === 1) elemItem.addClass('tree-path-selected-single');

        if(index < path.items.length - 1) {
            elemItem.addClass('tree-path-parent');
            elemItem.click(function() {
                let index = $(this).attr('data-index');
                let elemItem = $('#' + id + '-tbody').find('.content-item').eq(index);
                treeScrollToItem($(this));
                elemItem.click();
            });
        } else {
            elemItem.addClass('tree-path-selected');
            elemItem.click(function() {
                treeScrollToItem($(this));
            });
        }

        index++;

    }

}
function treeResetPath(id) {

    let elemPath = $('#' + id + '-tree-path');

    if(elemPath.length === 0) return;
    
    elemPath.html('').addClass('tree-path-empty');
    
}
function treeAddRow(id, elemClicked) {

    let elemCurrent = elemClicked.closest('.content-item');
    let nextLevel   = Number(elemCurrent.attr('data-level')) + 1;
    let elemNewRow  = genTreeRow(id, null, nextLevel, true);
    let children    = treeGetItemChildren(elemCurrent, false);

    if(children.length === 0) {
        elemNewRow.insertAfter(elemCurrent);
    } else elemNewRow.insertAfter(children[children.length - 1]);

    treeToggleItemNodeClass(elemCurrent);

    return elemNewRow;

}
function treeDeleteNode(elemClicked) {

    let elemRow    = elemClicked.closest('.content-item');
    let link       = elemRow.attr('data-link');
    let children   = treeGetItemChildren(elemRow, false);
    let elemParent = treeGetItemParent(elemRow);

    if(link === '') {
        elemRow.remove();
        for(let child of children) child.remove();
    } else {
         elemRow.addClass('deleted');
        for(let child of children) child.addClass('deleted');
    }

    if(elemParent !== null) treeToggleItemNodeClass(elemParent);

}
function treeUndeleteNode(elemClicked) {

    let elemRow    = elemClicked.closest('.content-item');
    let children   = treeGetItemChildren(elemRow, false);
    let elemParent = treeGetItemParent(elemRow);

    elemRow.removeClass('deleted');
    for(let child of children) child.removeClass('deleted');

    if(elemParent !== null) treeToggleItemNodeClass(elemParent);

}
function treeUpdateNumbersAndLevels(id) {

    let numbers   = [];
    let elemTBody = $('#' + id + '-tbody');

    elemTBody.children('.content-item').each(function() {

        const elemRow    = $(this);
        const elemNumber = elemRow.find('.tree-number');
        const rowLevel   = Number(elemRow.attr('data-level'));
        const nextLevel  = (numbers.length < rowLevel);

        if(elemRow.hasClass('deleted')) {

            elemNumber.html('');

        } else {

            if(nextLevel) {
                numbers.push(1);
            } else {
                numbers[rowLevel - 1]++;
                numbers.splice(rowLevel);
            }

            let result = numbers.join(".");

            if(rowLevel === 1) result = '1.' + result;

            elemNumber.html(result);
            elemRow.attr('data-position', numbers[numbers.length - 1]);

        }

    });

}
function treeSaveChanges(id, callback) {

    if(settings[id].editStructure) {

        treeUpdateNumbersAndLevels(id);
        setSaveActions(id);
        hideMessage();
        showSaveDialog(settings[id].saveActions);
        treeRunSaveActionCreate(id);

    } else {

        let elemTBody   = $('#' + id + '-tbody');
        let requests    = [];
        let updateLinks = [];
        let elements    = [];

        elemTBody.children('.content-item').each(function() {

            let elemRow      = $(this);
            let elemsChanged = elemRow.children('.changed');
            let link         = elemRow.attr('data-link');

            if(elemsChanged.length > 0) {
                if(!updateLinks.includes(link)) {

                    updateLinks.push(link);

                    let params = { 
                        link     : link,
                        sections : settings[id].sections,
                        fields   : []
                    };

                    elemsChanged.each(function() {
                        let elemField = $(this);
                        params.fields.push(getFieldValue(elemField));
                        elements.push(elemField);
                    });

                    requests.push($.post('/plm/edit', params));

                }
            }

        });

        Promise.all(requests).then(function(responses) {
            printResponsesErrorMessagesToConsole(responses);
            for(let element of elements) element.removeClass('changed');
            callback();
        });

    }

}
function treeRunSaveActionCreate(id) {

    const action = settings[id].saveActions.create;
    let pending  = updateSaveProgressBar(action);
    let requests = [];
    let elements = [];

    if(pending.length === 0) { treeRunSaveActionEdit(id); }
    else {
        
        pending.each(function() {

            if(requests.length < action.maxRequests) {

                let elemItem = $(this);
                let params   = {
                    wsId     : settings[id].workspaceId,
                    sections : settings[id].sections,
                    fields   : []
                }

                elemItem.find('.field-editable').each(function() {
                    const field = getFieldValue($(this));
                    params.fields.push({ 
                        fieldId : field.fieldId,
                        value    : field.value
                     });
                });

                console.log(params);

                requests.push($.post('/plm/create', params));
                elements.push(elemItem);                

            }

        });

        Promise.all(requests).then(function(responses) {

            for(let response of responses) {
                if(response.error) {
                    showErrorMessage('Error', response.data.message);
                    endSaveProcessing();
                }
            }      

            storeNewItemLinks(action, elements, responses);
            treeRunSaveActionCreate(id); 

        });

    }

}
function treeRunSaveActionEdit(id) {      
    
    const action = settings[id].saveActions.edit;
    let pending  = updateSaveProgressBar(action);
    let requests = [];

    if(pending.length === 0) { treeRunSaveActionRemove(id); }
    else {

        pending.each(function() {

            if(requests.length < action.maxRequests) {

                let elemItem   = $(this);
                let params     = {
                    link     : elemItem.attr('data-link'),
                    sections : settings[id].sections,
                    fields   : []
                }

                elemItem.find('.field-editable').each(function() {
                    const field = getFieldValue($(this));
                    params.fields.push({ 
                        fieldId : field.fieldId,
                        value    : field.value
                     });
                });                

                if(params.fields.length > 0) {
                    requests.push($.post('/plm/edit', params));
                }
                elemItem.removeClass(action.className)
                treeSetItemUnchanged(elemItem);

            }

        });

        Promise.all(requests).then(function(responses) { treeRunSaveActionEdit(id); });

    }
    
}
function treeRunSaveActionRemove(id) {

    const action = settings[id].saveActions.remove;
    let pending  = updateSaveProgressBar(action);
    let requests = [];

    if(pending.length === 0) { treeRunSaveActionLink(id); }
    else {
        
        pending.each(function() {

            if(requests.length < action.maxRequests) {

                let elemItem   = $(this);
                let linkParent = elemItem.attr('data-parent');
 
                if(!isBlank(linkParent)) {
                    requests.push($.post('/plm/bom-remove', {
                        link   : linkParent,
                        edgeId : elemItem.attr('data-edgeid')
                    }));
                }

                elemItem.remove();

            }

        });

        Promise.all(requests).then(function() { treeRunSaveActionRemove(id); });        

    }

}  
function treeRunSaveActionLink(id) {

    const action = settings[id].saveActions.link;
    let pending  = updateSaveProgressBar(action);
    let requests = [];
    let elements = [];

    if(pending.length === 0) {        
        
        endSaveProcessing();
        treeSetAllItemsUnchanged(id);

    } else {
        
        pending.each(function() {

            if(requests.length < action.maxRequests) {

                const elemItem      = $(this);
                const link          = elemItem.attr('data-link');
                const edgeId        = elemItem.attr('data-edgeid');
                const linkPLMParent = elemItem.attr('data-parent');
                const number        = elemItem.attr('data-number');
                const position      = elemItem.attr('data-position');
                const elemParent    = treeGetItemParent(elemItem);
                const linkDOMParent = (elemParent !== null) ? elemParent.attr('data-link') : settings[id].link;

                let params = {
                    linkParent : linkDOMParent,
                    linkChild  : link,
                    number     : position,
                    pinned     : false
                };

                if(linkPLMParent === linkDOMParent) {
                    if(position !== number) {
                
                        params.edgeId     = edgeId,

                        requests.push($.post('/plm/bom-update', params));

                        elemItem.removeClass(action.className);
                        elemItem.attr('data-number', position);

                    }
                } else {

                    requests.push($.post('/plm/bom-add', params));
                    elements.push(elemItem);

                    if(!isBlank(linkPLMParent)) {
                        requests.push($.post('/plm/bom-remove', {
                            link   : linkPLMParent,
                            edgeId : edgeId
                        }));
                    }

                }
            }
        });

        Promise.all(requests).then(function(responses) {

            for(let response of responses) {
                if(response.error) {
                    showErrorMessage('Error', response.data.message);
                    endSaveProcessing();
                }
            }

            storeNewBOMEdgeId(action, elements, responses);
            treeRunSaveActionLink(id);

        });
    }

}
function treeScrollToTop(id) {

    let elemTree = $('#' + id + '-content');

    elemTree.animate({ scrollTop: 0 }, 200);

}
function treeScrollToBottom(id) {

    let elemTree = $('#' + id + '-content');
    let elemItem = elemTree.find('.content-item').last();
    let top      = elemItem.position().top;

    elemTree.animate({ scrollTop: top }, 200);

}
function treeScrollToItem(elemClicked, duration) {

    let index    = elemClicked.attr('data-index') || elemClicked.index();
    let panel    = elemClicked.closest('.panel-top');
    let id       = panel.attr('id');
    let elemTree = $('#' + id + '-content');
    let elemItem = $('#' + id + '-tbody').find('.content-item').eq(index);
    let top      = elemTree.innerHeight() / 2;

    top = elemItem.position().top - top;

    elemTree.animate({ scrollTop: top }, duration || 500);

}
function treeDisplayItemByPropertyValue(id, property, value, select, deselect) {

    if(isBlank(id      )) return;
    if(isBlank(property)) property = 'data-part-number';
    if(isBlank(value   )) return;
    if(isBlank(select  )) select   = true;
    if(isBlank(deselect)) deselect = true;

    let proceed = true;
    let elemTop = $('#' + id);

    let result = {
        elements : [],
        links    : []
    }

    elemTop.find('.content-item').each(function() {
        if(value == $(this).attr(property)) {
            result.links.push($(this).attr('data-link'));
            result.elements.push($(this));
            if(select) $(this).addClass('selected');
            if(proceed) treeDisplayItem($(this));
            proceed = false;
        } else {
            if(deselect) $(this).removeClass('selected');
        }
    });

    return result;

}
function treeDisplayItem(elemItem) {

    if(elemItem.length === 0) return;

    let level = Number(elemItem.attr('data-level'));
    let panel = elemItem.closest('.panel-top');
    let id    = panel.attr('id');

    treeExpandParents(level - 1, elemItem);
    
    let elemTree = elemItem.closest('.panel-content');
    let top     = elemItem.position().top - (elemTree.innerHeight() / 2);
    
    elemTree.animate({ scrollTop: top }, 500);

    if(settings[id].treePath) treeUpdatePath(elemItem);

}
function treeDisplayItemByPath(id, path, select, deselect) {

    if(isBlank(path)) return;

    id       = id       || 'bom';
    select   = select   || true;
    deselect = deselect || true;

    let split    = path.split('|');
    let result   = {
        elements : [],
        links    : []
    }

    if(deselect) $('.tree-item').removeClass('selected');

    $('#' + id + ' .tree-item.level-1').each(function() {

        let partNumber = $(this).attr('data-part-number');

        if(partNumber === split[1]) {
            getTreePathElements(split, 1, result, $(this), select, deselect);
        }

    });    

    return result;

}
function getTreePathElements(path, index, result, elemItem, select, deselect) {

    result.elements.push(elemItem);
    result.links.push(elemItem.attr('data-link'));

    if(index === (path.length - 1)) {

        if(select) elemItem.addClass('selected');
        treeDisplayItem(elemItem);

    } else {
        
        let children = treeGetItemChildren(elemItem, true);

        for(let child of children) {

            let partNumber = child.attr('data-part-number');

            if(partNumber === path[index + 1]) {
                getTreePathElements(path, index + 1, result, child, select, deselect);
            }

        }
    }

}
function treeExpandParents(level, elem) {

    elem.prevAll('.content-item.node').each(function() {

        let prevLevel   = Number($(this).attr('data-level'));
        let isNode      = $(this).hasClass('node');
        let isCollapsed = $(this).hasClass('collapsed');

        if(level === prevLevel) {
            level--;
            $(this).show();
            if(isNode) {
                if(isCollapsed) {
                    $(this).find('.tree-nav').click();
                }
            }
        }

    });

}
function treeUnhideParents(elem) {

    let level   = Number(elem.attr('data-level')) - 1;
    let parents = [];

    elem.prevAll().each(function() {

        let prevLevel = Number($(this).attr('data-level'));

        if(level === prevLevel) {
            level--;
            $(this).show();
            parents.push($(this));
        }

    });

    return parents;

}
function treeToggleDownloadPanelAndColumn(id) {

    let elemTHRow           = $('#' + id + '-thead-row');
    let elmTHStatus         = elemTHRow.children('.tree-files-download-status');
    let elemTBody           = $('#' + id + '-tbody');
    let elemDownloadOptions = $('#' + id + '-tree-files-download-options');
    let elemTop             = $('#' + id);

    elemTop.toggleClass('with-files-download');

    if(!elemTop.hasClass('with-files-download')) {
        if(elemDownloadOptions.length > 0) elemDownloadOptions.addClass('hidden');
        elemTop.find('.tree-files-download-status').remove();
        elemTop.removeClass('with-files-download-preview');
        return;
    }

    if(elmTHStatus.length === 0) {
        elmTHStatus = $('<th></th>').appendTo(elemTHRow).addClass('tree-files-download-status');
        elmTHStatus.html('Files Download');
    }  

    elemTBody.children().each(function() {

        let elemRow  = $(this);
        let elemCell = elemRow.find('.tree-files-download-status');

        if(elemCell.length === 0) {
            $('<td></td>').appendTo(elemRow).addClass('tree-files-download-status');
        }

    });

    if(elemDownloadOptions.length === 0) {

        elemDownloadOptions  = $('<div></div>').appendTo($('#' + id))
            .addClass('hidden')
            .addClass('tree-files-download-panel')
            .addClass('tree-files-download-options')
            .addClass('surface-level-3')
            .attr('id', id + '-tree-files-download-options');

        let elemDownloadProgress = $('<div></div>').appendTo($('#' + id))    
            .addClass('hidden')
            .addClass('tree-files-download-panel')
            .addClass('tree-files-download-progress')
            .attr('id', id + '-tree-files-download-progress');


        // Items Selector
        let elemSelectItems = $('<select></select>')
            .addClass('button')
            .addClass('tree-files-download-selected')
            .append($('<option value="all">All Items</option>'))
            .append($('<option value="selected">Selected Items</option>'))
            .append($('<option value="selected-subs">Selected Items & Sub Components</option>'))
            .append($('<option value="deselected">Deselected Items</option>'))
            .append($('<option value="filtered">Filtered Items</option>'))
            .attr('id', id + '-tree-files-download-selected')
            .change(() => updateDownloadPanelPreview(id));
        
        $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-options-label')
            .html('Download Files Of'); 
            
        $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-options-value')
            .append(elemSelectItems);             


        // Date Range Selector
        let elemSelectRange = $('<select></select>')
            .addClass('button')
            .addClass('tree-files-download-range')
            .attr('id', id + '-tree-files-download-range')
            .change(() => updateDownloadPanelPreview(id));

        let now = new Date();

        insertDateRangeFilter(elemSelectRange, 'Anytime', 3650);
        insertDateRangeFilter(elemSelectRange, 'Today', 0);
        insertDateRangeFilter(elemSelectRange, 'Yesterday', 1);
        insertDateRangeFilter(elemSelectRange, 'This Week', now.getDay());
        insertDateRangeFilter(elemSelectRange, 'This Month', now.getDate());
        insertDateRangeFilter(elemSelectRange, 'This Year', getDayOfYear());
        insertDateRangeFilter(elemSelectRange, 'Last 30 Days', 30);
        insertDateRangeFilter(elemSelectRange, 'Last 90 Days', 90);
        insertDateRangeFilter(elemSelectRange, 'Last 180 Days', 180);
        insertDateRangeFilter(elemSelectRange, 'Last 365 Days', 365);

        $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-options-label')
            .html('Last File Change');
        
        $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-options-value')
            .append(elemSelectRange);


        // File Format Selector
        $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-options-label')
            .html('Filter File Format');
        
        let elemFormats = $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-options-value')
            .addClass('tree-files-download-formats')
            .attr('id', id + '-tree-files-download-formats');


        for(let fileFormat of settings[id].downloadFormats) {
            
            let elemFormat = $('<div></div>').appendTo(elemFormats)
                .addClass('tree-files-download-format')
                .addClass('button')
                .addClass('with-icon')
                .addClass('icon-check-box')
                .attr('data-filter', fileFormat.filter)
                .html(fileFormat.label)
                .click(function() {
                    $(this).toggleClass('icon-check-box').toggleClass('icon-check-box-checked');
                    updateDownloadPanelPreview(id);
                });

            if(!isBlank(fileFormat.tooltip)) elemFormat.attr('title', fileFormat.tooltip);

        }

        $('<input></input>').appendTo(elemFormats)
            .addClass('button')
            .addClass('tree-files-download-format-filter')
            .attr('id', id + '-tree-files-download-format-filter')
            .attr('placeholder', 'Custom')
            .attr('title', 'Provide any text string that must be included in the filename; asterisks (*) will be appended automatically')
            .on('keyup', () => updateDownloadPanelPreview(id))
            .change(() => updateDownloadPanelPreview(id));


        // Download Folder Selector
        let elemSelectFolder = $('<select></select>')
            .addClass('button')
            .attr('id', id + '-tree-files-download-folder-selector');

        $('<option></option>').appendTo(elemSelectFolder)
            .attr('value', 'local-drive')
            .html('Local Drive');            

        for(let folder of settings[id].downloadFolders) {
            $('<option></option>').appendTo(elemSelectFolder)
                .attr('value', folder)
                .html(folder);
        }

        $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-options-label')
            .html('Download Folder');
        
        $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-options-value')
            .append(elemSelectFolder);


        // Subfolder Options
        let elemSelectSubfolders = $('<select></select>')
            .addClass('button')
            .addClass('tree-files-download-subfolders')
            .attr('id', id + '-tree-files-download-subfolders');

        $('<option></option>').appendTo(elemSelectSubfolders).attr('value', 'no'  ).html('No');
        $('<option></option>').appendTo(elemSelectSubfolders).attr('value', 'item').html('Yes - per Item');
        $('<option></option>').appendTo(elemSelectSubfolders).attr('value', 'top' ).html('Yes - per Top Level Item');
        $('<option></option>').appendTo(elemSelectSubfolders).attr('value', 'path').html('Yes - matching the BOM Path');

        $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-options-label')
            .html('Create Sub Folders');
        
        $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-options-value')
            .append(elemSelectSubfolders);

        
        // File Rename Options
        let elemSelectRename = $('<select></select>')
            .addClass('button')
            .addClass('tree-files-download-rename')
            .attr('id', id + '-tree-files-download-rename');
        
            $('<option></option>').appendTo(elemSelectRename).attr('value', 'no'  ).html('No');

        for(let option of settings[id].downloadPatterns) {

            let value = 'cust-' + elemSelectRename.children().length;

            $('<option></option>').appendTo(elemSelectRename).attr('value', value).html(option.label);
            
        }

        $('<option></option>').appendTo(elemSelectRename).attr('value', 'fd'  ).html('Filename Date');
        $('<option></option>').appendTo(elemSelectRename).attr('value', 'df'  ).html('Date Filename');
        $('<option></option>').appendTo(elemSelectRename).attr('value', 'fv'  ).html('Filename Version');
        $('<option></option>').appendTo(elemSelectRename).attr('value', 'fvd' ).html('Filename Version Date');
        $('<option></option>').appendTo(elemSelectRename).attr('value', 'frv' ).html('Filename Revision.Version');
        $('<option></option>').appendTo(elemSelectRename).attr('value', 'frvd').html('Filename Revision.Version Date');
        $('<option></option>').appendTo(elemSelectRename).attr('value', 'd'   ).html('Descriptor');
        $('<option></option>').appendTo(elemSelectRename).attr('value', 'dd'  ).html('Descriptor Date');
        $('<option></option>').appendTo(elemSelectRename).attr('value', 'dv'  ).html('Descriptor Version');
        $('<option></option>').appendTo(elemSelectRename).attr('value', 'dvd' ).html('Descriptor Version Date');
        $('<option></option>').appendTo(elemSelectRename).attr('value', 'drv' ).html('Descriptor Revision.Version');
        $('<option></option>').appendTo(elemSelectRename).attr('value', 'drvd').html('Descriptor Revision.Version Date');

        $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-options-label')
            .html('Rename Files');
        
        $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-options-value')
            .append(elemSelectRename);


        $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-preview');

        let elemPreview = $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-preview');

        $('<div></div>').appendTo(elemPreview)
            .attr('id', id + '-tree-files-download-preview-selected')
            .addClass('tree-files-download-preview-selected')
            .html('-');

        $('<div></div>').appendTo(elemPreview)
            .addClass('tree-files-download-preview-of')
            .html('of');

        $('<div></div>').appendTo(elemPreview)
            .addClass('tree-files-download-preview-total')
            .html('-');

        $('<div></div>').appendTo(elemPreview)
            .attr('id', id + '-tree-files-download-preview-message')        
            .addClass('tree-files-download-preview-message')
            .html('files will be downloaded');

        $('<div></div>').appendTo(elemDownloadOptions);

        let elemOptionsActions = $('<div></div>').appendTo(elemDownloadOptions)
            .addClass('tree-files-download-options-actions');   
        
        $('<div></div>').appendTo(elemOptionsActions)
            .addClass('button')
            .addClass('with-icon')
            .addClass('icon-start')
            .addClass('default')
            .addClass('tree-files-download-start')
            .html('Start Downloads')
            .click(function(){ 
                startTreeDownload(id);
            });

        let elemProgressCounters = $('<div></div').appendTo(elemDownloadProgress)
            .addClass('pos-abs-left')
            .addClass('surface-level-3')
            .addClass('tree-files-download-counters');

        $('<div></div').appendTo(elemProgressCounters)
            .addClass('tree-files-download-counters-value')
            .attr('id', id + '-tree-files-download-counters-total')
            .html('0');

        $('<div></div').appendTo(elemProgressCounters)
            .addClass('tree-files-download-counters-label')
            .html('Items to process in total');

        $('<div></div').appendTo(elemProgressCounters)
            .addClass('tree-files-download-counters-value')
            .attr('id', id + '-tree-files-download-counters-skipped')
            .html('0');

        $('<div></div').appendTo(elemProgressCounters)
            .addClass('tree-files-download-counters-label')
            .html('Items being skipped');

        $('<div></div').appendTo(elemProgressCounters)
            .addClass('tree-files-download-counters-value')
            .attr('id', id + '-tree-files-download-counters-pending')
            .html('0');

        $('<div></div').appendTo(elemProgressCounters)
            .addClass('tree-files-download-counters-label')
            .html('Items remaining');            
              
        $('<div></div').appendTo(elemProgressCounters)
            .addClass('tree-files-download-counters-value')
            .attr('id', id + '-tree-files-download-counters-files')  
            .html('0');

        $('<div></div').appendTo(elemProgressCounters)
            .addClass('tree-files-download-counters-label')
            .html('Files Downloaded'); 

        let elemCountersProgress = $('<div></div').appendTo(elemProgressCounters)
            .addClass('tree-files-download-counters-progress-bar')   
            .attr('id', id + '-tree-files-download-counters-progress-bar')
            .attr('title', 'Click to scroll to current download processes')
            .click(function() {
                scrollToDownloadInProgress(id);
            });


        $('<div></div').appendTo(elemCountersProgress).addClass('tree-files-download-counters-progress-done').attr('id', id + '-tree-files-download-counters-progress-done');
        $('<div></div').appendTo(elemCountersProgress).addClass('tree-files-download-counters-progress-curr').attr('id', id + '-tree-files-download-counters-progress-curr');
        $('<div></div').appendTo(elemCountersProgress).addClass('tree-files-download-counters-progress-pend').attr('id', id + '-tree-files-download-counters-progress-pend');
        $('<div></div').appendTo(elemCountersProgress).addClass('tree-files-download-counters-progress-text').attr('id', id + '-tree-files-download-counters-progress-text');

        let elemCountersActions = $('<div></div').appendTo(elemProgressCounters)
            .addClass('tree-files-download-counters-actions');   

        $('<div></div').appendTo(elemCountersActions)
            .attr('id', id + '-tree-files-download-auto-scroll')
            .addClass('tree-files-download-auto-scroll')   
            .addClass('button')
            .addClass('with-toggle')
            .addClass('toggle-off')
            .html('Auto-Scroll Tree')
            .attr('id', id + '-tree-files-download-auto-scroll')
            .attr('title', 'Click to enable automatic scrolling in tree to current download processes')
            .click(function(e) {
                $(this).toggleClass('toggle-on').toggleClass('toggle-off');
            });          

        $('<div></div>').appendTo(elemCountersActions)
            .addClass('button')
            .addClass('with-icon')
            .addClass('icon-stop')
            .addClass('disabled')
            .addClass('tree-files-download-stop')
            .attr('id', id + '-tree-files-download-stop')
            .html('Stop Downloads')
            .click(function(){ 
                stopTreeDownloads(id);
            });  

        let elemClosingActions = $('<div></div').appendTo(elemCountersActions)
            .addClass('tree-files-download-completion-actions');

        $('<div></div>').appendTo(elemClosingActions)
            .addClass('button')
            .addClass('default')
            .addClass('with-icon')
            .addClass('icon-chevron-left')
            .addClass('tree-files-download-return')
            .addClass('tree-files-download-completion-action')
            .attr('id', id + '-tree-files-download-return')
            .html('Return')
            .click(function(){ 
                returnToTreeDownloadOptions(id);
            }); 

        $('<div></div>').appendTo(elemClosingActions)
            .addClass('button')
            .addClass('with-icon')
            .addClass('icon-close')
            .addClass('tree-files-download-close')
            .addClass('tree-files-download-completion-action')
            .attr('id', id + '-tree-files-download-close')
            .html('Close')
            .click(function(){ 
                closeTreeDownloadPanel(id);
            });   
            
        let elemProgressFiles = $('<div></div').appendTo(elemDownloadProgress)
            .addClass('pos-abs-right')
            .addClass('surface-level-4')
            .addClass('tree-files-download-files');
        
        $('<div></div').appendTo(elemProgressFiles)
            .addClass('tree-files-download-files-header')
            .attr('id', id + '-tree-files-download-files-header')
            .html('File Downloads Completed');

        $('<div></div').appendTo(elemProgressFiles)
            .addClass('tree-files-download-files-list')
            .addClass('no-scrollbar')
            .attr('id', id + '-tree-files-download-files-list');

    }

    if(settings[id].bomPartsList.length > 0) {
        if(settings[id].bomPartsList[0].attachments !== null) {

            let count     = 0;
            let prevLinks = [];

            for(let part of settings[id].bomPartsList) {
                if(!prevLinks.includes(part.link)) {
                    count += part.attachments.length;
                    prevLinks.push(part.link);
                }
            }

            elemDownloadOptions.find('.tree-files-download-preview-total').html(count);
            elemDownloadOptions.addClass('with-preview');
            $('#' + id).addClass('with-files-download-preview');
            updateDownloadPanelPreview(id);
        }
    }

    elemDownloadOptions.removeClass('hidden');

}
function insertDateRangeFilter(elemSelectRange, label, days) {

    let date = new Date();
        date.setHours(0,0,0,0);
        date.setDate(date.getDate() - days);
    
    elemSelectRange.append($('<option value="' + date.getTime() + '">' + label + '</option>'));

}
function updateDownloadPanelPreview(id) {

    if(!$('#' + id).hasClass('with-files-download-preview')) return;

    const selection = $('#' + id + '-tree-files-download-selected').val();
    const elemRange = $('#' + id + '-tree-files-download-range');
    const formats   = getTreeDownloadSelectedFormats(id);
    let elemMessage = $('#' + id + '-tree-files-download-preview-message');
    let elemTBody   = $('#' + id + '-tbody');
    
    let countTotal = 0;
    let prevLinks  = [];

    countTotal += includeRootFilesInDownload(id, selection, formats) || 0;

    elemTBody.children().each(function() {

        const elemRow   = $(this);

        elemRow.removeClass('tree-files-download-include').removeClass('tree-files-download-skip');

        let countFiles = includeFilesInDownload(id, elemRow, selection, formats, prevLinks);

        countTotal += countFiles || 0;

    });

    $('#' + id + '-tree-files-download-preview-selected').html(countTotal);

    if (elemRange.prop('selectedIndex') === 0) {
        elemMessage.html('files will be downloaded');
    } else {
        elemMessage.html('files will be downloaded at max (depends on file date)');
    }

}
async function startTreeDownload(id) {

    if (!window.showDirectoryPicker) {
        alert("Your browser does not support the File System Access API.");
        return;
    }

    try {
        
        const elemTBody = $('#' + id + '-tbody');
        const selection = $('#' + id + '-tree-files-download-selected').val();
        const formats   = getTreeDownloadSelectedFormats(id);
        let fileHandler = null;
        let subFolders  = $('#' + id + '-tree-files-download-subfolders').val();
        let items       = [];
        let prevLinks   = [];

        downloadQueue = {
            id         : id,
            requests   : settings[id].downloadRequests || 3,
            folder     : $('#' + id + '-tree-files-download-folder-selector').val(),
            rootFolder : 'downloads/' + $('#' + id + '-tree-files-download-folder-selector').val(),
            subFolders : $('#' + id + '-tree-files-download-subfolders').val(),
            range      : $('#' + id + '-tree-files-download-range').val(),
            pending    : [],
            skipped    : [],
            success    : [],
            failed     : [],
            formats    : [],
            stopped    : false,
            elemTBody  : elemTBody,
            endpoint   : '/plm/export-attachments',
            method     : 'post',
            counters   : {
                total     : 0,
                skipped   : 0,
                completed : 0,
                files     : 0
            }
        };

        downloadQueue.formats = getTreeDownloadSelectedFormats(id);

        if(downloadQueue.folder === 'local-drive') {
            downloadQueue.formats  = downloadQueue.formats.toString();
            downloadQueue.endpoint = '/plm/attachments';
            downloadQueue.method   = 'get'
            fileHandler            = await window.showDirectoryPicker() ;
        }

        elemTBody.find('.tree-download-complete').removeClass('tree-download-complete');
        elemTBody.find('.tree-files-download-status').html('');

        $('#' + id + '-tree-files-download-stop').removeClass('disabled').addClass('red');
        $('#' + id + '-tree-files-download-files-list').html('');
        $('#' + id + '-tree-files-download-files-header').html('Downloading files of ' + $('#' + id + '-tree-files-download-selected').children(':selected').html());        


        if(selection === 'all') {
     
            let subFolder = '';

            if(subFolders === 'item') subFolder = settings[id].descriptor;
     
            downloadQueue.pending.push( {
                link      : settings[id].link,
                title     : settings[id].descriptor,
                subFolder : subFolder.trim(),
                version   : getItemRevisionFromDescriptor('title ' + settings[id].version)
            });

        }

        let topLevelFolder = '';
        let bomTreeFolders = [];
        let previousLevel  = 0;

        elemTBody.children().each(function() {

            let elemRow = $(this);
            let link    = elemRow.attr('data-link');
            let level   = Number(elemRow.attr('data-level'));
            let title   = elemRow.attr('data-title').split(' [REV:')[0];
            let count   = includeFilesInDownload(id, elemRow, selection, formats, prevLinks);
            let valid   = (count > 0);

            if(level === 1) topLevelFolder = title;
            if(level > previousLevel) bomTreeFolders.push(title); else { bomTreeFolders.length = (level - 1); bomTreeFolders.push(title); }

            previousLevel = level;         

            if(!elemRow.hasClass('tree-files-download-skip')) {
                if(!elemRow.hasClass('tree-download-complete')) {

                    if(!items.includes(link)) {
                        if(valid) {
                                
                            if(subFolders !== 'top') {
                                if(subFolders !== 'path') {
                                    items.push(link);
                                }
                            }

                            let subFolder = '';

                                 if(subFolders === 'item') subFolder = elemRow.attr('data-title').split(' [REV:')[0];
                            else if(subFolders === 'top' ) subFolder = topLevelFolder;
                            else if(subFolders === 'path') subFolder = bomTreeFolders.toString().replaceAll(',', '/');

                            downloadQueue.pending.push({
                                link      : link,
                                title     : elemRow.attr('data-title'),
                                version   : getItemRevisionFromDescriptor(elemRow.attr('data-title')),
                                subFolder : subFolder.trim(),
                                index     : elemRow.index()
                            });

                        } 
                    }
                }
            }

            if(!valid) {
                downloadQueue.skipped.push(link);
                downloadQueue.counters.skipped++;
                let elemCell = elemRow.find('.tree-files-download-status');
                if(elemCell.length > 0) {
                    elemCell.html('');
                    $('<div></div>').appendTo(elemCell)
                        .addClass('tree-file-downloaded')
                        .addClass('with-icon')
                        .addClass('icon-skip')
                        .addClass('filled')
                        .html('Skipped');
                }
            }

        });

        downloadQueue.counters.total = downloadQueue.pending.length;

        $('#' + id + '-tree-files-download-options' ).toggleClass('hidden');
        $('#' + id + '-tree-files-download-progress').toggleClass('hidden');
        $('#' + id + '-tree-files-download-auto-scroll').removeClass('hidden');
        $('#' + id + '-tree-files-download-stop').removeClass('hidden');
        $('#' + id + '-tree-files-download-counters-progress-bar').removeClass('hidden');
        $('#' + id + '-tree-files-download-progress').find('.tree-files-download-completion-actions').addClass('hidden');
        $('#' + id + '-tree-files-download-counters-total').html(downloadQueue.counters.total);
        $('#' + id + '-tree-files-download-counters-skipped').html(downloadQueue.counters.skipped);
        $('#' + id + '-tree-files-download-counters-files').html('0');
        $('#' + downloadQueue.id + '-tree-files-download-counters-progress-done').css('width', '0%');
        $('#' + downloadQueue.id + '-tree-files-download-counters-progress-curr').css('width', '0%');

        for(let i = 0; i < downloadQueue.requests; i++) processTreeDownloads(fileHandler, downloadQueue, settings[id]);

    } catch (err) {}

}
function getTreeDownloadSelectedFormats(id) {

    let result   = [];
    let selected = $('#' + id + '-tree-files-download-formats').children('.icon-check-box-checked');
    let custom   = $('#' + id + '-tree-files-download-format-filter').val();
    
    selected.each(function() {
        let filters    = $(this).attr('data-filter').split(',');
        for(let filter of filters) result.push(filter);
    });


    if(!isBlank(custom)) result.push(custom);

    return result;

}  
function includeRootFilesInDownload(id, selection, formats) {

    formats = formats || [];

    if(selection !== 'all') return 0;

    let count = 0;

    for(let fileName of settings[id].bomPartsList[0].attachments) {

        let included = (formats.length === 0);

        for(let format of formats) {
            if((fileName.toLowerCase().indexOf(format.toLowerCase()) >= 0)) {
                included = true;
            }
        }

        if(included) count++;

    }

    return count;

}
function includeFilesInDownload(id, elemRow, selection, formats, prevLinks) {

    formats = formats || [];

    const linkRow = elemRow.attr('data-link');
    let   valid   = (selection === 'all');
    let   count   = 0;

    if(selection === 'selected-subs') {
        if(elemRow.hasClass('selected')) { 
            valid = true;
        } else {
            let path = getTreeItemPath(elemRow, ';');
            for(let parent of path.items) {
                if(parent.hasClass('selected')) {
                    valid = true;
                    break;
                }
            }
        }                
    } else if(elemRow.hasClass('selected')) { 
        if(selection === 'selected') valid = true; 
    } else if(selection === 'deselected') {
        valid = true; 
    } 

    if(elemRow.hasClass('result')) {
        if(selection === 'filtered') valid = true;
    }    

    for(let part of settings[id].bomPartsList) {

        if(linkRow === part.link) {

            if(part.attachments === null) return 1;

            for(let fileName of part.attachments) {

                let included = (formats.length === 0);

                for(let format of formats) {
                    if((fileName.toLowerCase().indexOf(format.toLowerCase()) >= 0)) {
                        included = true;
                    }
                }

                if(included && valid) count++;

            }

            if(count > 0) elemRow.addClass('tree-files-download-include')
                     else elemRow.addClass('tree-files-download-skip');
            
            let elemCell = elemRow.find('.tree-files-download-status');
                elemCell.html('');

            $('<div></div>').appendTo(elemCell)
                .addClass('tree-files-download-status-preview')
                .html(count + ' / ' + part.attachments.length);

            break;

        }

    }

    if(prevLinks.includes(linkRow)) return 0;
    
    prevLinks.push(linkRow);

    return count;

}
async function processTreeDownloads(fileHandler, downloadQueue, settings) {

    $('#' + downloadQueue.id + '-tree-files-download-counters-pending').html(downloadQueue.pending.length);

    if(downloadQueue.stopped) return;

    if(downloadQueue.pending.length === 0) {

        if($('.tree-files-download-processing').length === 0) {

            if($('#' + downloadQueue.id + '-tree-files-download-auto-scroll').hasClass('toggle-on')) scrollToDownloadInProgress(downloadQueue.id);

            $('#' + downloadQueue.id + '-tree-files-download-counters-progress-bar').addClass('hidden');
            $('#' + downloadQueue.id + '-tree-files-download-auto-scroll').addClass('hidden');
            $('#' + downloadQueue.id + '-tree-files-download-stop').addClass('hidden');
            $('#' + downloadQueue.id + '-tree-files-download-progress').find('.tree-files-download-completion-actions').removeClass('hidden');

            downloadQueue.stopped = true;

        }

    } else {

        let link      = downloadQueue.pending[0].link;
        let widthDone = (downloadQueue.counters.completed * 100 / downloadQueue.counters.total);
        let widthCurr = (1 * 100 / downloadQueue.counters.total);
        let elemFiles = $('<div></div>').addClass('tree-files-downloaded');
        let rename    = $('#' + downloadQueue.id + '-tree-files-download-rename').val();

        $('#' + downloadQueue.id + '-tree-files-download-counters-progress-done').css('width', widthDone + '%');
        $('#' + downloadQueue.id + '-tree-files-download-counters-progress-curr').css('width', widthCurr + '%');
        $('#' + downloadQueue.id + '-tree-files-download-counters-progress-curr').css('left' , widthDone + '%');

        let params = {
            link          : link,
            title         : downloadQueue.pending[0].title,
            version       : downloadQueue.pending[0].version,
            subFolder     : downloadQueue.pending[0].subFolder,
            index         : downloadQueue.pending[0].index,
            rootFolder    : downloadQueue.rootFolder,
            filenamesIn   : downloadQueue.formats,
            range         : downloadQueue.range,
            getDetails    : (rename.indexOf('cust-') === 0),
            rename        : $('#' + downloadQueue.id + '-tree-files-download-rename').val(),
            folderPerItem : false,
            indexFile     : false,
            clearFolder   : false
        }

        if((downloadQueue.subFolders === 'top') || (downloadQueue.subFolders === 'path')) {

            if(typeof downloadQueue.pending[0].index !== 'undefined') {

                let elemRow  = downloadQueue.elemTBody.children(':eq(' + downloadQueue.pending[0].index + ')');
                let elemCell = elemRow.find('.tree-files-download-status');

                if(elemCell.length > 0) {
                    elemCell.html('');

                    let elemProcessing = $('<div></div>').appendTo(elemCell)
                        .addClass('tree-files-download-processing')
                        .addClass('processing');

                    $('<div></div>').addClass('bounce1').appendTo(elemProcessing);
                    $('<div></div>').addClass('bounce2').appendTo(elemProcessing);
                    $('<div></div>').addClass('bounce3').appendTo(elemProcessing);
                    
                }

            }

        } else {

            downloadQueue.elemTBody.children().each(function() {
                if(link === $(this).attr('data-link')) {

                    let elemCell = $(this).find('.tree-files-download-status');
                        elemCell.html('');

                    let elemProcessing = $('<div></div>').appendTo(elemCell)
                        .addClass('tree-files-download-processing')
                        .addClass('processing');

                    $('<div></div>').addClass('bounce1').appendTo(elemProcessing);
                    $('<div></div>').addClass('bounce2').appendTo(elemProcessing);
                    $('<div></div>').addClass('bounce3').appendTo(elemProcessing);
                    
                }
            });

        }

        downloadQueue.pending.splice(0,1);

        let response = await $.get({
            method : downloadQueue.method,
            url    : downloadQueue.endpoint
        }, params);

        if(rename !== 'no') {
            for(let attachment of response.data) {

                let date       = attachment.created.timeStamp.split('T')[0];
                let descriptor = response.params.title;
                let split      = descriptor.split(' [REV:');
                let title      = split[0];
                let revision   = response.params.version;
                let index      = attachment.name.lastIndexOf('.');
                let fileName   = attachment.name.substring(0, index);
                let fileSuffix = attachment.name.substring(index);            

                switch(rename) {
                    case 'fd'  : attachment.name = fileName + ' ' + date + fileSuffix; break;
                    case 'df'  : attachment.name = date + ' ' + fileName + fileSuffix; break;
                    case 'fv'  : attachment.name = fileName + ' V' + attachment.version + fileSuffix; break;
                    case 'fvd' : attachment.name = fileName + ' V' + attachment.version + ' ' + date + fileSuffix; break;
                    case 'frv' : attachment.name = fileName + ' ' + revision + '.' + attachment.version + ' ' + date + fileSuffix; break;
                    case 'frvd': attachment.name = fileName + ' ' + revision + '.' + attachment.version + ' ' + date + fileSuffix; break;
                    case 'd'   : attachment.name = title + fileSuffix; break;
                    case 'dv'  : attachment.name = title + ' V' + attachment.version + fileSuffix; break;
                    case 'dd'  : attachment.name = title + ' ' + date + fileSuffix; break;
                    case 'dvd' : attachment.name = title + ' V' + attachment.version + ' ' + date + fileSuffix; break;
                    case 'drv' : attachment.name = title + ' ' + revision + '.' + attachment.version + fileSuffix; break;
                    case 'drvd': attachment.name = title + ' ' + revision + '.' + attachment.version + ' ' + date + fileSuffix; break;
                    default : 
                        genNewCustomFilename(rename, attachment, settings);
                        break;
                }

            }
        }

        if(downloadQueue.folder === 'local-drive') {
            for(let attachment of response.data) {
                sanitizeFilename(attachment);
                await saveAttachment(fileHandler, attachment, response.params.subFolder);
            }
        }

        if(response.data.length === 0) {

            $('<div></div>').appendTo(elemFiles)
                .addClass('tree-file-downloaded')
                .addClass('with-icon')
                .addClass('icon-cancel')
                .addClass('filled')
                .attr('title', 'No files found to download')
                .html('No match')

        } else if(response.data.length < 3) {
            
            for(let file of response.data) {
                let suffix = file.name.split('.').pop().toUpperCase();
                $('<div></div>').appendTo(elemFiles)
                    .addClass('tree-file-downloaded')
                    .addClass('with-icon')
                    .addClass('icon-check')
                    .addClass('filled')
                    .attr('title', file.name)
                    .html(suffix);
            }
        
        } else {

            let tooltip = '';

            for(let file of response.data) {
                if(tooltip !== '') tooltip += ', ';
                tooltip += file.name;
            }

            $('<div></div>').appendTo(elemFiles)
                .addClass('tree-file-counter')
                .addClass('tree-file-downloaded')
                .addClass('with-icon')
                .addClass('icon-check')
                .addClass('filled')
                .attr('title', tooltip)
                .html(response.data.length)

        }

        for(let file of response.data) {
            
            let elemList = $('#' + downloadQueue.id + '-tree-files-download-files-list');
            let elemFile = $('<div></div>').appendTo(elemList).html(file.name);

            elemFile.get(0).scrollIntoView({ behavior: "smooth"});

        }

        if($('#' + downloadQueue.id + '-tree-files-download-auto-scroll').hasClass('toggle-on')) scrollToDownloadInProgress(downloadQueue.id);

        downloadQueue.counters.completed++;
        downloadQueue.counters.files += response.data.length;

        $('#' + downloadQueue.id + '-tree-files-download-counters-files').html(downloadQueue.counters.files);
        
        if((downloadQueue.subFolders === 'top') || (downloadQueue.subFolders === 'path')) {

            if(typeof response.params.index !== 'undefined') {

                let elemRow  = downloadQueue.elemTBody.children(':eq(' + response.params.index + ')');
                let elemCell = elemRow.find('.tree-files-download-status');

                elemRow.addClass('tree-download-complete');

                if(elemCell.length > 0) {
                    elemCell.html('');
                    elemCell.append(elemFiles.clone());
                }

            }

        } else {

            downloadQueue.elemTBody.children().each(function() {

                let elemRow  = $(this);
                let elemCell = elemRow.find('.tree-files-download-status');
                let linkRow  = elemRow.attr('data-link');

                if(link === linkRow) {
                    elemRow.addClass('tree-download-complete');
                    if(elemCell.length > 0) {
                        elemCell.html('');
                        elemCell.append(elemFiles.clone());
                    }
                }

            });

        }

        downloadQueue.success.push(response.params.link);
        processTreeDownloads(fileHandler, downloadQueue, settings);

    }

}
function genNewCustomFilename(rename, attachment, settings) {

    let index = Number(rename.split('-')[1]) - 1;
    let cust = settings.downloadPatterns[index];

    attachment.name = '';

    for(let field of cust.fields) {

        let value = getSectionFieldValue(attachment.details.sections, field, '');

        if(attachment.name !== '') attachment.name += cust.separator;

        attachment.name += value;

    }

    attachment.name += attachment.type.extension;

}
function sanitizeFilename(attachment) {
  
    let replacement = '_';
    let filename    = attachment.name;
    let lastDot     = filename.lastIndexOf('.');
    let name        = filename.slice(0, lastDot);
    let ext         = filename.slice(lastDot);

    name = name.replace(/[\\\/:*?"<>|]/g, replacement)
        .replace(/[\x00-\x1F\x80-\x9F]/g, replacement)
        .replace(new RegExp(`${replacement}{2,}`, "g"), replacement)
        .trim()
        .replace(/[. ]+$/, "");

    
    attachment.name = name + ext;

}
async function saveAttachment(fileHandler, attachment, folder) {

    let dirHandler = await createDirectory(fileHandler, folder);
    let blob       = await treeDowonloadBinary(attachment.url);
    let fileHandle = await dirHandler.getFileHandle(attachment.name, { create: true });
    let writable   = await fileHandle.createWritable();

    await writable.write(blob);
    await writable.close();

    return true;

}
async function treeDowonloadBinary(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }
    return await response.blob(); 
}
async function createDirectory(fileHandler, path) {

    if(path === '') return fileHandler;

    try {
        const parts = path.split('/').filter(Boolean);
        let dirHandler = fileHandler;
        for (const name of parts) {
            dirHandler = await dirHandler.getDirectoryHandle(name.trim(), { create: true });
        }
        return dirHandler;

    } catch (err) {
        console.error("Failed to create directory:", err.message);
    }
}
function scrollToDownloadInProgress(id) {

    let elemTBody    = $('#' + id + '-tbody');
    let elemProgress = elemTBody.find('.tree-files-download-processing').first();

    if(elemProgress.length === 0) {

        treeScrollToBottom(id);

    } else {

        let elemTree = $('#' + id + '-content');
        let elemItem = elemProgress.closest('.content-item');
        let top      = elemTree.innerHeight() / 2;

        top = elemItem.position().top - top;

        elemTree.animate({ scrollTop: top }, 50);

    }

}
function stopTreeDownloads(id) {

    downloadQueue.stopped        = true;
    downloadQueue.pending.length = [];

    $('#' + id + '-tree-files-download-stop'    ).addClass('disabled').removeClass('red');
    $('#' + id + '-tree-files-download-options' ).toggleClass('hidden');
    $('#' + id + '-tree-files-download-progress').toggleClass('hidden');
    $('#' + id + '-tree-files-download-counters-progress-bar').addClass('hidden');

}
function returnToTreeDownloadOptions(id) {

    $('#' + id + '-tree-files-download-options').removeClass('hidden');
    $('#' + id + '-tree-files-download-progress').addClass('hidden');

}
function closeTreeDownloadPanel(id) {

    $('#' + id).removeClass('with-files-download');
    $('#' + id).removeClass('with-files-download-preview');
    $('#' + id + '-tree-files-download-options').addClass('hidden');
    $('#' + id + '-tree-files-download-progress').addClass('hidden');

}
function treeGetItemChildren(elemRef, firstLevelOnly, classFilter) {

    firstLevelOnly = firstLevelOnly || false;
    classFilter    = classFilter    || '';

    let level     = Number(elemRef.attr('data-level'));
    let levelNext = level - 1;
    let elemNext  = elemRef;
    let children  = [];

    do {

        elemNext  = elemNext.next();
        levelNext = Number(elemNext.attr('data-level'));

        if(levelNext > level) {
            if(firstLevelOnly) {
                if((levelNext - level) === 1 ) {
                    if(classFilter === '' || elemNext.hasClass(classFilter)) {
                        children.push(elemNext); 
                    }
                }
            } else if(classFilter === '' || elemNext.hasClass(classFilter)) { 
                children.push(elemNext);
            }
        }

    } while(levelNext > level);

    return children;

}
function treeGetItemParent(elemItem) {

    const level = Number(elemItem.attr('data-level'));
    let elemParent = null;

    elemItem.prevAll().each(function() {
        let nextLevel = Number($(this).attr('data-level'));
        if(elemParent === null) {
        if(nextLevel < level) {
            elemParent = $(this);
        }
    }
    });

    return elemParent;

}
function treeToggleItemNodeClass(elemItem) {

    if(elemItem        === null) return;
    if(elemItem.length ===    0) return;

    const listChildren = treeGetItemChildren(elemItem, false);

    if(listChildren.length > 0) {
        if(elemItem.hasClass('leaf')) {
            elemItem.addClass('node').removeClass('leaf').removeClass('first-leaf');
            const elemFirstCol = elemItem.find('.tree-first-col');
            $('<span></span>').prependTo(elemFirstCol)
                .addClass('tree-nav')
                .addClass('icon')
                .click(function(e) {
                    clickTreeToggle(e, $(this));
                })
        }
    } else {
        if(elemItem.hasClass('node')) {
            elemItem.addClass('leaf').removeClass('node');
            elemItem.find('.tree-nav').remove();
        }        
    }

}
function treeSetItemLevelClass(elem, level) {

    for(let level = 1; level < 100; level++)  elem.removeClass('level-' + level);
    
    elem.addClass('level-' + level);

}
function treeSetItemChanged(elemItem) {

    if(elemItem       === null) return;
    if(elemItem.length ===   0) return;

    let elemChangeIndicator = elemItem.find('.tree-change-indicator');
    
    if(elemChangeIndicator.length === 0) {
        let elemCellLast = elemItem.children('.tree-first-col');
        elemChangeIndicator = $('<span></span>').appendTo(elemCellLast).addClass('tree-change-indicator');
    }

    elemItem.addClass('changed');

    return elemChangeIndicator;

}
function treeSetItemUnchanged(elemItem) {

    if(elemItem       === null) return;
    if(elemItem.length ===   0) return;

    elemItem.find('.tree-change-indicator').remove();
    elemItem.removeClass('new');
    elemItem.removeClass('changed');
    elemItem.find('.changed').removeClass('changed');

}
function treeSetAllItemsUnchanged(id) {

    $('#' + id).find('.changed').each(function() {
        treeSetItemUnchanged($(this));
    });

}
function treeInsertIconColumn(id, filled, icon) {

    filled = filled || false;
    icon   = icon   || '';

    $('#' + id + ' .tree-item').each(function() {

        let elemCell = $('<td></td>').appendTo($(this))
            .addClass('tree-icon');

        let elemIcon = $('<div></div>').appendTo(elemCell)
            .addClass('icon');
            
        if(filled) elemIcon.addClass('filled');
        if(icon !== '') elemIcon.addClass(icon);

    });

}
function onTreeDragEnter(e) {

    e.preventDefault();
    e.stopPropagation();

    let elemTarget = $(e.target);

    if(!elemTarget.hasClass('tree-item')) elemTarget = elemTarget.closest('.tree-item');

    elemTarget.addClass('drag-hover');

}
function onTreeDragOver(e) {

    e.preventDefault();
    e.stopPropagation();

    let elemTarget = $(e.target);

    if(!elemTarget.hasClass('tree-item')) elemTarget = elemTarget.closest('.tree-item');

    elemTarget.addClass('drag-hover');

}
function onTreeDragLeave(e) {

    $('.drag-hover').removeClass('drag-hover');

}
function onTreeDrop(e) {

    e.preventDefault();
    e.stopPropagation();

}


// Generate list of tiles
function genTiles(id, items) {

    let elemGroupList;
    let groupName   = null;
    let elemContent = $('#' + id + '-content');
    let countPrev   = elemContent.find('.content-item').length ;
    let count       = countPrev + 1;

    // Fields available for dynamic grouping, sorting and filtering (see enablePanelControls)
    if(countPrev === 0 || isBlank(settings[id].tileFields)) settings[id].tileFields = [];

    if(!isBlank(settings[id].groupBy)) {
        sortArray(items, 'group', 'string', 'ascending');
        elemContent.addClass('contains-groups');
    }
    
    if(!isBlank(settings[id].groupLayout)) elemContent.addClass(settings[id].groupLayout);
    
    if(items.length === 0);

    for(let item of items) {

        if(!isBlank(settings[id].groupBy)) {

            if(groupName !== item.group) {

                let elemGroup = $('<div></div>').appendTo(elemContent)
                    .addClass('tiles-group');

                let elemGroupTitle = $('<div></div>').appendTo(elemGroup)
                    .addClass('tiles-group-title')
                    .html(isBlank(item.group) ? 'n/a' : item.group);

                if(settings[id].layout === 'list') {
                    elemGroupTitle.addClass('with-icon').addClass('icon-chevron-down');
                    elemGroupTitle.click(function() {
                        $(this).toggleClass('icon-chevron-down').toggleClass('icon-chevron-right');
                        $(this).next().toggleClass('hidden');
                    });
                }                    

                elemGroupList = $('<div></div>').appendTo(elemGroup)
                    .addClass('tiles-group-list')
                    .addClass('tiles')
                    .addClass(settings[id].layout)
                    .addClass(settings[id].contentSize)
                    .addClass(settings[id].surfaceLevel)
                    .addClass(getSurfaceLevel(elemContent));

                if(settings[id].layout === 'list') elemGroupList.addClass('list')
                else if(settings[id].layout === 'grid') elemGroupList.addClass('wide');

            }

            groupName = item.group;

        }

        if(item.partNumber === '') item.partNumber = item.title.split(' - ')[0];

        // if(!isBlank(item.image)) {

        //     if(item.image.indexOf('/') < 0) {

        //         item.image = '/api/v2/' 
        //             + item.link.split('/v3/')[1] 
        //             + '/field-values/' 
        //             + settings[id].fieldIdTileImage 
        //             + '/image/' 
        //             + item.image;
        //     }

        // }

        // let image    = (settings[id].workspaceViews[id].fieldIdImage === '') ? null : getWorkspaceViewRowValue(row, settings[id].workspaceViews[id].fieldIdImage, '', 'link');
        // let details  = [];

        let elemTile = genSingleTile({
            link        : item.link, 
            edge        : item.edge, 
            descriptor  : item.descriptor, 
            tileIcon    : settings[id].tileIcon, 
            tileNumber  : count++, 
            number      : settings[id].number, 
            partNumber  : item.partNumber,
            revision    : item.revision,
            imageId     : item.imageId, 
            imageLink   : item.imageLink, 
            imageFile   : item.imageFile, 
            pretitle    : item.pretitle, 
            title       : item.title, 
            subtitle    : item.subtitle,
            details     : item.details,
            attributes  : item.attributes,
            status      : item.status
        }, settings[id]).appendTo(elemContent);

        
        if(!isBlank(settings[id].groupBy)) elemTile.appendTo(elemGroupList);

        if(!isBlank(item.filters)) {
            for(let filter of item.filters) {
                elemTile.attr('data-filter-' + filter.key, filter.value);
            }
        }

        setTileViewValues(id, elemTile, item);

        elemTile.click(function(e) {
            clickContentItem(e, $(this));
        }).dblclick(function(e) {
            e.preventDefault();
            e.stopPropagation();
            if(!isBlank(settings[id].onDblClickItem)) settings[id].onDblClickItem($(this));
            else if(settings[id].openOnDblClick) openItemByLink($(this).attr('data-link'));
        });

        //  if(elemFirst === null) { elemFirst = elemTile;

        // for(let fieldidDetail of settings[id].workspaceViews[id].fieldIdsDetails) {
        //     details.push([
        //         fieldidDetail[0],
        //         getWorkspaceViewRowValue(row, fieldidDetail[1], '', 'title'),
        //         fieldidDetail[2]
        //     ]);
        // }

        // for(let fieldAttribute of settings[id].workspaceViews[id].fieldIdsAttributes) {
        //     elemTile.attr('data-' + fieldAttribute.toLowerCase(), getWorkspaceViewRowValue(row, fieldAttribute, '', 'link'),)
        // }

        // if(details.length > 0) appendTileDetails(elemTile, details);

    }

    if(settings[id].mode !== 'initial') {

        elemContent.show();
        let elemFirstNew = elemContent.find('.content-item:eq(' + countPrev + ')');
        if(elemFirstNew.length > 0) elemFirstNew.get(0).scrollIntoView({ behavior : 'smooth', block: 'start', container : 'nearest' });

    }

    addTilesListImages(id);

}
function setTileViewValues(id, elemTile, item) {

    // Remembers the values of a genTiles tile by field, so that tiles can be grouped, sorted and filtered
    let entries = [{ fieldId : 'title', title : 'Title', value : item.title }];

    if(!isBlank(item.pretitle)) entries.push({ fieldId : 'pretitle', title : 'Pretitle', value : item.pretitle });
    if(!isBlank(item.subtitle)) entries.push({ fieldId : 'subtitle', title : 'Subtitle', value : item.subtitle });
    if(!isBlank(item.status  )) entries.push({ fieldId : 'status'  , title : 'Status'  , value : item.status   });

    if(settings[id].tileRevision) entries.push({ fieldId : 'revision', title : 'Revision', value : item.revision });

    if(!isBlank(item.details)) {
        item.details.forEach(function(detail, index) {
            let label = detail.label || detail.prefix || '';
            entries.push({
                fieldId : 'detail-' + (isBlank(label) ? index : label),
                title   : isBlank(label) ? 'Detail ' + (index + 1) : label,
                value   : detail.value
            });
        });
    }

    setPanelTileViewValues(id, elemTile, entries);

}
function setPanelTileViewValues(id, elemTile, entries) {

    // entries : [{ fieldId, title, value, sort }] where the optional sort value (number or text) is used instead of the displayed value when sorting
    if(!settings[id].grouping && !settings[id].sorting && !settings[id].filtering) return;
    if(!Array.isArray(settings[id].tileFields)) settings[id].tileFields = [];

    let values = {};
    let sorts  = {};

    for(let entry of entries) {

        let value = entry.value;

        if(isBlank(value)) value = '';
        if(typeof value === 'object') value = isBlank(value.title) ? '' : value.title;

        values[entry.fieldId] = $('<div></div>').html(String(value)).text().trim();

        if(entry.sort !== undefined && entry.sort !== null) sorts[entry.fieldId] = entry.sort;

        if(!settings[id].tileFields.some(function(field) { return field.fieldId === entry.fieldId; })) {
            settings[id].tileFields.push({ fieldId : entry.fieldId, title : entry.title });
        }

    }

    elemTile.data('view-values', values).data('view-sort', sorts);

}
function genSingleTile(params, panelSettings) {

    if(isBlank(panelSettings   )) panelSettings    = {};
    if(isBlank(params          )) params           = {};
    if(isBlank(params.tileIcon )) params.tileIcon  = 'icon-product';
    if(isBlank(params.imageLink)) params.imageLink = '';

    let elemTile        = $('<div></div>').addClass('tile').addClass('content-item');
    let elemTileImage   = $('<div></div>').appendTo(elemTile).addClass('tile-image');
    let elemTileDetails = $('<div></div>').appendTo(elemTile).addClass('tile-details');
    let elemTitle       = $('<div></div>').appendTo(elemTileDetails).addClass('tile-title');

    if(!isBlank(params.link      )) elemTile.attr('data-link'       , params.link);
    if(!isBlank(params.edge      )) elemTile.attr('data-edge'       , params.edge);
    if(!isBlank(params.partNumber)) elemTile.attr('data-part-number', params.partNumber);

    if(!isBlank(params.descriptor)) { 
        elemTile.attr('data-descriptor', params.descriptor); 
    }

    if(!isBlank(params.pretitle)) { 
        $('<div></div>').prependTo(elemTileDetails)
        .addClass('tile-pretitle')
        .html(params.pretitle); 
    }

    if(!isBlank(params.title)) { 
        elemTile.attr('data-title', params.title); 
        elemTitle.html(params.title); 
    }

    if(!isBlank(params.subtitle)) {
        $('<div></div>')
            .addClass('tile-subtitle')
            .addClass('no-scrollbar')
            .html(params.subtitle)
            .appendTo(elemTileDetails);
    }

    if(!isBlank(params.details)) {

        let elemData = $('<div></div>').appendTo(elemTileDetails).addClass('tile-data');
        let isTable  = false;
        
        for(let detail of params.details) {

            let elemDetails = $('<div></div>').appendTo(elemData).addClass('tile-data-row');
            let detailValue = $('<div></div>').html(detail.value);
            
            if(!isBlank(detail.icon)) {
                detailValue = $('<div></div>').appendTo(elemDetails)
                    .addClass('with-icon')
                    .addClass(detail.icon)
                    .html(detail.value);
            } else {
                detailValue.appendTo(elemDetails);
            } 

            if(!isBlank(detail.label)) {
                $('<div></div>').html(detail.label).prependTo(elemDetails);
                isTable = true;
            } else if(!isBlank(detail.prefix)) {
                $('<div></div>').html(':').prependTo(elemDetails);
                $('<div></div>').html(detail.prefix).prependTo(elemDetails);
            }

            // if(!isBlank(detail.icon)) elemDetails.addClass('with-icon').addClass(detail.icon).html(detail.value);
            // else if(!isBlank(detail.prefix)) elemDetails.html(detail.prefix + ': ' + detail.value);
        }

        if(isTable) elemData.css('display', 'table').addClass('table');
            
    }

    if(!isBlank(params.attributes)) {
       for(let attribute of params.attributes) {
        let value = (typeof attribute.value === 'object') ? attribute.value.link : attribute.value;
        elemTile.attr('data-' + attribute.key, value);
       }
    }

    if(panelSettings.tileRevision) {
        $('<div></div>')
            .addClass('tile-revision')
            .html(params.revision)
            .appendTo(elemTile);
    }


    if(!isBlank(panelSettings.stateColors)) {

        if(panelSettings.stateColors.length > 0) {

            if(isBlank(params.status)) params.status = '';

            let color = 'transparent';
            let label = params.status;

            for(let stateColor of panelSettings.stateColors) {
                if(!isBlank(stateColor.state)) {
                    if(!isBlank(params.status)) {
                        if(stateColor.state.toLowerCase() === params.status.toLowerCase()) {
                            color = stateColor.color;
                            if(!isBlank(stateColor.label)) label = stateColor.label;
                        }
                    }
                } else if(!isBlank(stateColor.states)) {
                    if(stateColor.states.includes(params.status)) {
                        color = stateColor.color;
                        if(!isBlank(stateColor.label)) label = stateColor.label;
                    }
                }
            }

            let elemTileStatus = $('<div></div>').appendTo(elemTile)
                .addClass('tile-status')
                .css('background-color', color)
                .attr('title', label);
                
            $('<div></div>').appendTo(elemTileStatus)
                .addClass('tile-status-label')
                .html(label);

            elemTile.addClass('with-status');

        }

    }


    // TODO : REMOVE
    // if(!isBlank(params.status)) {

    //     if(isBlank(params.status.color)) params.status.color = 'transparent';

    //     let elemTileStatus = $('<div></div>').appendTo(elemTile)
    //         .addClass('tile-status')
    //         .css('background-color', params.status.color);
            
    //     $('<div></div>').appendTo(elemTileStatus)
    //         .addClass('tile-status-label')
    //         .html(params.status.label);

    // }

    if(isBlank(params.imageFile)) {

        if(isBlank(params.imageId)) {
            if(isBlank(params.imageLink)) {
                if(!isBlank(params.link)) {
                    if(params.link.indexOf('@') < 0) {
                        elemTile.addClass('no-image');
                    }
                }
            } else elemTile.attr('data-image-link'   , params.imageLink).addClass('has-image');
        } else elemTile.attr('data-image-id' , params.imageId).addClass('has-image');

        if(params.imageLink.indexOf('https://images.profile.autodesk.com') === 0) {

            $('<img>').appendTo(elemTileImage).attr('src', params.imageLink);
            
        } else {

            if(params.number) {
                $('<div></div>').appendTo(elemTileImage)
                    .addClass('tile-counter')
                    .html(params.tileNumber);
            } else {
                $('<span></span>').appendTo(elemTileImage)
                    .addClass('icon')
                    .addClass(params.tileIcon);
            }
        
            // appendImageFromCache(elemTileImage, panelSettings, params, function() {});

        }

    } else {

        $('<img>').appendTo(elemTileImage).attr('src', '/storage/images/' + params.imageFile);

    }

    if(panelSettings.dragable) {

        elemTile.attr('draggable'  , 'true');
        elemTile.attr('ondragstart', panelSettings.onDragStart);
        elemTile.attr('ondragend'  , panelSettings.onDragEnd  );

    }        
    
    if(panelSettings.dropable) {

        elemTile.attr('ondragenter', panelSettings.onDragEnter);
        elemTile.attr('ondragover' , panelSettings.onDragOver );
        elemTile.attr('ondragleave', panelSettings.onDragLeave);
        elemTile.attr('ondrop'     , panelSettings.onDrop     );

    }      

    addTileActions(params, elemTile);

    return elemTile;

}
function addTilesListImages(id) {

    if(!settings[id].hasOwnProperty('tileImage')) return;

    if(typeof settings[id].tileImage === 'string') return;
    if(typeof settings[id].tileImage === 'boolean') {
        if(!settings[id].tileImage) return;
    }

    $('#' + id + '-content').find('.tile.has-image').each(function() {
        
        let elemTile  = $(this);
        let elemImage = elemTile.find('.tile-image').first();
        let imageLink = elemTile.attr('data-image-link');
        let imageId   = elemTile.attr('data-image-id');

        appendImageFromCache(elemImage, settings[id], { 
            imageLink : imageLink, 
            imageId   : imageId, 
            number    : settings[id].number,
            icon      : settings[id].tileIcon,
            link      : elemTile.attr('data-link')
        }, function() {});

    });

    $('#' + id + '-content').find('.tile.no-image').each(function() {
        let elemTile = $(this);
        $.get('/plm/details', { link : elemTile.attr('data-link'), useCache : true }, function(response) {
            let linkImage   = getFirstImageFieldValue(response.data.sections);
            let elemImage   = elemTile.find('.tile-image').first();
            appendImageFromCache(elemImage, settings[id], { 
                imageLink   : linkImage, 
                number      : settings[id].number,
                icon        : settings[id].tileIcon,
                link        : response.params.link
            }, function() {});
        });
    });

}
function addTileThumbnail(elemTile) {

    const link      =  elemTile.attr('data-link');
    const dmsId     = link.split('/').pop();
    const elemImage = elemTile.find('.tile-image');

    $.get('/plm/image-cache', {
        link     : link,
        fileName : dmsId + '.jpg'
    }, function(response) {

        if(response.error) return;

        $('<img>').attr('src', response.data.url).on('load', function() {
            elemImage.html('');
            elemImage.append($(this));
        });

    });    

}
function addTilesListChevrons(id, callback) {

    if(!settings[id].tileToggle) return;

    $('#' + id + '-content').children('.tile').each(function() {
        
        let elemTile = $(this);
        
        $('<div></div>').prependTo(elemTile)
            .addClass('icon')
            .addClass('icon-expand')
            .addClass('tile-toggle')
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                $(this).toggleClass('icon-expand').toggleClass('icon-collapse');
                callback($(this));
            })
            .dblclick(function(e) {
                e.preventDefault();
                e.stopPropagation();
            });

    });

}
function addTileActions(params, elemTile) {

    if(isBlank(params.link)) return;
    if(typeof genAddinPLMItemTileActions !== 'function') return;
    if(typeof host !== 'string') return;

    let workspaceId = params.link.split('/')[4];

    if(workspaceId != common.workspaceIds.items) return;

    host = (urlParameters.host || '').toLowerCase();

    if(!isValidHost()) return;

    let elemActions = $('<div></div>').appendTo(elemTile).addClass('tile-actions');

    genAddinPLMItemTileActions(elemActions);

}


// Generate HTML Table & interactions
function genTable(id, items) {

    settings[id].multiSelect       = settings[id].multiSelect       || false;
    settings[id].editable          = settings[id].editable          || false;
    settings[id].position          = settings[id].position          || false;
    settings[id].descriptor        = settings[id].descriptor        || false;
    settings[id].hideTableColumns  = settings[id].hideTableColumns  || false;
    settings[id].tableColumnsLimit = settings[id].tableColumnsLimit || 100;
    settings[id].quantity          = settings[id].quantity          || false;
    settings[id].mode              = settings[id].mode              || 'initial';

    let elemContent = $('#' + id + '-content');
    let elemTBody   = $('#' + id + '-tbody');

    elemContent.show();

    if(settings[id].mode === 'initial') {

        elemContent.html('');

        let elemTable = $('<table></table>').appendTo(elemContent)
            .addClass('content-table')
            .addClass('fixed-header')
            .addClass('row-hovering')
            .attr('id', id + '-table');

        let elemTHead = $('<thead></thead>').appendTo(elemTable)
            .addClass('content-thead')
            .attr('id', id + '-thead');

        if(!settings[id].tableHeaders) { elemTHead.hide(); } else { genTableHeaders(id, elemTHead); }

        elemTBody = $('<tbody></tbody>').appendTo(elemTable)
            .addClass('content-tbody')
            .attr('id', id + '-tbody');

    }

    let editableFields = (settings[id].editable) ? getEditableFields(settings[id].columns) : [];

    genTableRows(id, elemTBody, items, editableFields);
    genRefDesColumn(id, $('#' + id + '-thead'));

    updatePanelCalculations(id);

}
function genTableHeaders(id, elemTHead) {

    let elemTHRow = $('<tr></tr>').appendTo(elemTHead);

    if(settings[id].editable && settings[id].multiSelect) {

        let elemToggleAll = $('<div></div>')
            .attr('id', id + '-select-all')
            .addClass('content-select-all')
            .addClass('icon')
            .addClass('icon-check-box')
            .click(function(e) {
                clickSelectAllCheckbox(e, $(this));
            });


        $('<th></th>').addClass('content-item-check-box').appendTo(elemTHRow).append(elemToggleAll);

    }

    if(settings[id].expandContents) $('<th></th>').appendTo(elemTHRow);

    if(settings[id].number    ) $('<th></th>').appendTo(elemTHRow).addClass('content-column-number'    ).html('Nr');
    if(settings[id].descriptor) $('<th></th>').appendTo(elemTHRow).addClass('content-column-descriptor').html('Item')
        .attr('data-id', 'descriptor').attr('data-title', 'Item').attr('data-type', 'string');
    if(settings[id].quantity  ) $('<th></th>').appendTo(elemTHRow).addClass('content-column-quantity'  ).html('Qty')
        .attr('data-id', 'quantity').attr('data-title', 'Qty').attr('data-type', 'float');

    if(!settings[id].hideTableColumns) {

        for(let column of settings[id].columns) {
            
            $('<th></th>').appendTo(elemTHRow)
                .html(column.displayName)
                .attr('data-id', column.fieldId)
                .attr('data-title', column.displayName)
                .attr('data-type', getPanelColumnDataType(column))
                .addClass('content-column-' + column.fieldId.toLowerCase());

        }

    }

    if(settings[id].tableTotals) genTableTotals(elemTHead, settings[id]);
    if(settings[id].tableRanges) genTableRanges(elemTHead, settings[id]);

}
function getPanelColumnDataType(column) {

    const types = {
        'Single Line Text'          : 'string',
        'Date'                      : 'date',
        'Integer'                   : 'integer',
        'Float'                     : 'float',
        'Money'                     : 'money',
        'Paragraph'                 : 'paragraph',
        'Paragraph w/o Line Breaks' : 'paragraph-nlb',
        'Check Box'                 : 'checkbox',
        'Image'                     : 'image'
    };

    if(isBlank(column.type)) return 'string';

    return types[column.type.title] || 'string';

}
function genTableTotals(elemTHead, params) {

    let elemTotals = $('<tr></tr>').addClass('panel-totals').appendTo(elemTHead);

    if(params.editable || params.multiSelect) $('<th></th>').appendTo(elemTotals); 
    if(params.number    ) $('<th></th>').appendTo(elemTotals)
    if(params.descriptor) $('<th></th>').appendTo(elemTotals).html('Totals');
    if(params.quantity  ) $('<th></th>').appendTo(elemTotals).html(0).addClass('panel-total').attr('data-id', 'quantity');

    if(!params.hideTableColumns) {

        for(let column of params.columns) {

            let elemCell = $('<th></th>').appendTo(elemTotals);

            if(!isBlank(column.type)) {
                if((column.type.title === 'Integer') || (column.type.title === 'Float')) {
                    elemCell.html(0);
                    elemCell.addClass('panel-total')
                    elemCell.attr('data-id', column.fieldId)
                }
            }
            
        }

    }

}
function genTableRanges(elemTHead, params) {

    let elemRanges = $('<tr></tr>').addClass('panel-ranges').appendTo(elemTHead);

    if(params.editable || params.multiSelect) $('<th></th>').appendTo(elemRanges); 
    if(params.number    ) $('<th></th>').appendTo(elemRanges)
    if(params.descriptor) $('<th></th>').appendTo(elemRanges).html('Range');
    if(params.quantity  ) $('<th></th>').appendTo(elemRanges).html(0).addClass('panel-range').attr('data-id', 'quantity');

    if(!params.hideTableColumns) {

        for(let column of params.columns) {
            
            let elemCell = $('<th></th>').appendTo(elemRanges);

            if(!isBlank(column.type)) {

                if((column.type.title === 'Integer') || (column.type.title === 'Float')) {
                    elemCell.addClass('penale-range').attr('data-id', column.fieldId);
                }
            }
            
        }

    }

}
function genTableRows(id, elemTBody, items, editableFields) {

    let count = elemTBody.children().length + 1;
    let first = null;

    for(let item of items) {

        let quantity = Number(item.quantity).toFixed(2);

        let elemRow = $('<tr></tr>').appendTo(elemTBody)
            .addClass('content-item')
            .attr('data-link', item.link)
            .attr('data-title', item.title)
            .attr('data-part-number', item.partNumber)
            .click(function(e) {
                clickContentItem(e, $(this));
            }).dblclick(function(e) {
                e.preventDefault();
                e.stopPropagation();
                if(!isBlank(settings[id].onDblClickItem)) settings[id].onDblClickItem($(this));
                else if(settings[id].openOnDblClick) openItemByLink($(this).attr('data-link'));
            });

        elemRow.data('item', item);

        if(!isBlank(item.edge)) elemRow.attr('data-edge', item.edge);
        if(!isBlank(item.root)) elemRow.attr('data-root-link', item.root);

        if(settings[id].multiSelect) {

            $('<td></td>').appendTo(elemRow)
                .html('<div class="icon icon-check-box xxs"></div>')
                .addClass('content-item-check-box')
                .click(function(e) {
                    clickContentItemCheckbox(e, $(this));
                });
    
        }

        if(settings[id].expandContents) {
            $('<td></td>').prependTo(elemRow)
                .html('<div class="icon icon-right"></div>')
                .addClass('content-item-expand')
                .click(function(e) {
                    clickContentItemExpand(e, $(this));
                });                        
        }

        if(settings[id].number    ) $('<td></td>').appendTo(elemRow).addClass('content-column-number').html(count++);
        if(settings[id].descriptor) $('<td></td>').appendTo(elemRow).addClass('content-column-descriptor').html(item.title);                
        if(settings[id].quantity  ) $('<td></td>').appendTo(elemRow).addClass('content-column-quantity').html(quantity);

        if(!settings[id].hideTableColumns) {

            for(let column of settings[id].columns) {

                let isEditable  = false;
                let value       = '';
                let elemRowCell = $('<td></td>').appendTo(elemRow)
                    .attr('data-id', column.fieldId)
                    .addClass('list-column-' + column.fieldId.toLowerCase())
                    .addClass('content-column-' + column.fieldId.toLowerCase());

                for(let field of item.data) {
                    
                    if(field.fieldId === column.fieldId) {
                        
                        value = field.value;

                        if(settings[id].editable) {

                            for(let editableField of editableFields) {
                                
                                if(field.fieldId === editableField.id) {

                                    if(!isBlank(editableField.control)) {
                                
                                        let elemControl = editableField.control.clone();
                                            elemControl.appendTo(elemRowCell)
                                            .attr('data-id', editableField.id)
                                            .click(function(e) {
                                                e.stopPropagation();
                                                $(this).select();
                                            })
                                            .dblclick(function(e) {
                                                e.stopPropagation()
                                            })
                                            .change(function() {
                                                panelTableCellValueChanged($(this));
                                            });

                                        switch (editableField.type) {
                                            
                                            case 'Single Selection':
                                            // case 'Radio Button':
                                                // console.log(field);
                                                // value = getFlatBOMCellValue(response.data, itemLink, field.__self__.urn, 'link');
                                                elemControl.val(value);
                                                break;
                
                                            default:
                                                elemControl.val(value);
                                                break;
                
                                        }
                
                                        isEditable = true;
                                    }
                
                                }
                            }
                        } else if(typeof value === 'object') {
                            value = value.title || '';
                        }

                        if(!isBlank(field.classNames)) {
                            for(let className of field.classNames) elemRowCell.addClass(className);
                        }

                        break;
                   
                    }

                }

                if(!isEditable) elemRowCell.html($('<div></div>').html(value).text());

            }
        }

        if(!isBlank(item.filters)) {
            for(let filter of item.filters) {
                elemRow.attr('data-filter-' + filter.key, filter.value);
            }
        }

        if(!isBlank(item.classNames)) {
            for(let className of item.classNames) elemRow.addClass(className);
        }

        addTableActions(item, elemRow, settings[id]);

        if(first === null) first = elemRow.position().top;

        if(settings[id].dragable) {

            elemRow.attr('draggable'  , 'true');
            elemRow.attr('ondragstart', settings[id].onDragStart);
            elemRow.attr('ondragend'  , settings[id].onDragEnd  );

        }        
        
        if(settings[id].dropable) {

            elemRow.attr('ondragenter', settings[id].onDragEnter);
            elemRow.attr('ondragover' , settings[id].onDragOver );
            elemRow.attr('ondragleave', settings[id].onDragLeave);
            elemRow.attr('ondrop'     , settings[id].onDrop     );

        }           

    }

    if(settings[id].mode !== 'initial') {
        let elemContent = $('#' + id + '-content');
        let top = first - (elemContent.innerHeight() / 2);
        elemContent.animate({ scrollTop: top }, 500);
    }

}
function addTableActions(item, elemRow, panelSettings) {

    // console.log(addTableActions);

    if(isBlank(item.link)) return;
    if(typeof genAddinPLMItemTileActions !== 'function') return;
    if(typeof host !== 'string') return;

    let workspaceId = item.link.split('/')[4];

    if(workspaceId != common.workspaceIds.items) return;

    host = (urlParameters.host || '').toLowerCase();

    if(!isValidHost()) return;

    let elemColumn  = $(elemRow).find('.content-column-descriptor');

    if(elemColumn.length === 0) {
        if(panelSettings.number) elemColumn = elemRow.find('.content-column-number');
        else elemColumn =elemRow.children().first();
    }

    if(elemColumn.length === 0) return;
    
    let elemActions = $('<div></div>').appendTo(elemColumn).addClass('table-actions');

    genAddinPLMItemTileActions(elemActions);


}
function panelTableCellValueChanged(elemControl) {

    let elemTop = elemControl.closest('.panel-top');
    let id      = elemTop.attr('id');
    let index   = elemControl.parent().index();
    let value   = elemControl.val();

    elemControl.parent().addClass('changed');
    elemControl.closest('tr').addClass('changed');

    $('#' + id + '-save').show();

    elemTop.find('.content-item.checked').each(function() {
        $(this).addClass('changed');
        $(this).children().eq(index).addClass('changed');
        $(this).children().eq(index).children().first().val(value);
    });

    updatePanelCalculations(id);

}
function togglePanelToolbarActions(id) {

    let elemTop             = $('#' + id);
    let elemToggleAll       = elemTop.find('.list-select-all');
    let actionsMultiSelect  = elemTop.find('.multi-select-action');
    let actionsSingleSelect = elemTop.find('.single-select-action');
    let countSelected       = elemTop.find('.content-item.selected').length;
    let countSelectedLast   = elemTop.find('.content-item.selected.last').length;
    let countAll            = elemTop.find('.content-item').length;

         if(countSelected     === 1 ) { togglePanelToolbarActionButton('show', actionsSingleSelect);  }
    else if(countSelectedLast === 1 ) { togglePanelToolbarActionButton('show', actionsSingleSelect);  }
    else                              { togglePanelToolbarActionButton('hide', actionsSingleSelect);  }
    
    togglePanelToolbarActionButton((countSelected > 0) ? 'show' : 'hide', actionsMultiSelect);

    if(elemToggleAll.length === 0) return;

    if(countSelected === countAll) elemToggleAll.removeClass('icon-check-box').addClass('icon-check-box-checked');
    else                           elemToggleAll.addClass('icon-check-box').removeClass('icon-check-box-checked');

}
function togglePanelToolbarActionButton(action, elems) {

    if(action === 'hide') {

        elems.addClass('hidden');

    } else {

        elems.each(function() {

            let elemAction = $(this);

            if(elemAction.hasClass('hidden')) elemAction.removeClass('hidden');
            if(elemAction.hasClass('with-icon')) elemAction.css('display', 'flex'); else elemAction.show();

        });

    }

}
function expandAllTableGroups(id) {

    $('#' + id + '-content').find('.content-item').removeClass('hidden');
    $('#' + id + '-content').find('.table-group-title').removeClass('collapsed');
    
}
function collapseAllTableGroups(id) {

    $('#' + id + '-content').find('.content-item').addClass('hidden');
    $('#' + id + '-content').find('.table-group-title').addClass('collapsed');

}


// Set Alternate Layouts
function applyDisplayMode(id) {

    let elemPanel = $('#' + id);
    
    elemPanel.removeClass('display-mode-table')
        .removeClass('display-mode-rotated')
        .removeClass('display-mode-singe');

    elemPanel.addClass('display-mode-' + settings[id].tableDisplayMode);

    switch(settings[id].panelClassName) {
     
        case 'grid': 
            applyGridLayout(id);
            break;

    }

}


// Panel Controls : DYNAMIC GROUPING, SORTING & FILTERING -------------------------------
// Lets users group the rows of a table panel by one or more columns
// (enabled per panel with setting 'grouping'). The functions work on
// the rendered table (thead th[data-id] / tbody tr.content-item) so
// they can be reused by any panel that renders a table.
//
// Note: collapsed rows get the class 'group-collapsed' and not 'hidden',
// as 'hidden' marks deleted rows in grid panels.
// --------------------------------------------------------------------------------------
const GROUPING_SEPARATOR      = '␟';
const GROUPING_NUMERIC_TYPES  = ['integer', 'float', 'money'];
const GROUPING_EXCLUDED_TYPES = ['image', 'paragraph', 'paragraph-nlb'];

function toggleViewControlsPanel(id) {

    let elemTop  = $('#' + id);
    let elemSide = $('#' + id + '-view-controls-panel');

    if(elemSide.length > 0 && elemTop.hasClass('with-view-controls-panel')) {
        elemTop.removeClass('with-view-controls-panel');
        elemSide.remove();
        $('#' + id + '-action-grouping').removeClass('open');
        closePanelFilterPopover();
        return;
    }

    elemTop.addClass('with-view-controls-panel');
    $('#' + id + '-action-grouping').addClass('open');

    renderViewControlsPanel(id);

}
function closePanelFilterPopover() {

    $('.panel-filter-popover').remove();
    $(document).off('mousedown.panelfilter keyup.panelfilter');

}
function renderViewControlsPanel(id) {

    let elemTop = $('#' + id);

    if(!elemTop.hasClass('with-view-controls-panel')) return;

    let elemSide = $('#' + id + '-view-controls-panel');

    if(elemSide.length === 0) elemSide = $('<div></div>').appendTo(elemTop).attr('id', id + '-view-controls-panel').addClass('view-controls-panel');

    elemSide.html('');

    let scrollTop  = elemSide.children('.view-controls-panel-body').scrollTop() || 0;
    let columns    = getPanelGroupingColumns(id).filter(function(column) { return column.groupable; });
    let elemHeader = $('<div></div>').appendTo(elemSide).addClass('view-controls-panel-header');

    $('<div></div>').appendTo(elemHeader).addClass('view-controls-panel-title').html('View Options');
    $('<div></div>').appendTo(elemHeader).addClass('button').addClass('icon').addClass('xs').html('close')
        .attr('title', 'Close')
        .click(function() { toggleViewControlsPanel(id); });

    let elemBody = $('<div></div>').appendTo(elemSide).addClass('view-controls-panel-body');

    // Grouping
    if(settings[id].grouping) {

        let levels      = settings[id].groupLevels;
        let elemSection = genViewControlsPanelSection(elemBody, 'Grouping');

        genViewControlsPanelLevelList(elemSection, 
            levels.map(function(fieldId) { return { title : getPanelColumnTitle(columns, fieldId) }; }),
            'No grouping active. Use the group icon in a column header or add a level below.',
            {
                move   : function(from, to) { movePanelGroupLevel(id, from, to); },
                remove : function(index   ) { removePanelGroupLevel(id, index); }
            }
        );

        // if(levels.length > 0) {
        //     let elemLinks = $('<div></div>').appendTo(elemSection.children('.view-controls-panel-levels')).addClass('grouping-section-links');
        //     $('<span></span>').appendTo(elemLinks).html('Expand all'  ).click(function() { expandAllPanelGroups(id);   });
        //     $('<span></span>').appendTo(elemLinks).html('Collapse all').click(function() { collapseAllPanelGroups(id); });
        // }        

        genViewControlsPanelAddSelect(elemSection, 'Add grouping level ...', columns, levels, function(fieldId) { addPanelGroupLevel(id, fieldId); });

    }

    // Sorting
    if(settings[id].sorting) {

        let levels      = settings[id].sortLevels;
        let elemSection = genViewControlsPanelSection(elemBody, 'Sorting');

        genViewControlsPanelLevelList(elemSection, 
            levels.map(function(level) { return { title : getPanelColumnTitle(columns, level.fieldId), direction : level.direction }; }),
            'No sorting active. Use the sort icon in a column header or add a level below.',
            {
                move      : function(from, to) { movePanelSortLevel(id, from, to); },
                remove    : function(index   ) { removePanelSortLevel(id, index); },
                direction : function(index   ) { togglePanelSortDirection(id, index); }
            }
        );

        genViewControlsPanelAddSelect(elemSection, 'Add sort level ...', columns, levels.map(function(level) { return level.fieldId; }), function(fieldId) { addPanelSortLevel(id, fieldId); });

    }

    // Filtering
    if(settings[id].filtering) {

        let filtered    = Object.keys(settings[id].filterLevels);
        let elemSection = genViewControlsPanelSection(elemBody, 'Filtering');
        let elemList    = $('<div></div>').appendTo(elemSection).addClass('view-controls-panel-levels');

        if(filtered.length > 0) {
            $('<span></span>').appendTo($('<div></div>').appendTo(elemSection.children('.grouping-section-title')).addClass('grouping-section-links'))
                .html('Clear filters')
                .click(function() { clearPanelFilters(id); });
        } else {
            $('<div></div>').appendTo(elemList).addClass('view-controls-panel-empty')
                .html('No filters active. Use the filter icon in a column header or add a filter below.');
        }

        for(let fieldId of filtered) {

            let values    = settings[id].filterLevels[fieldId];
            let elemLevel = $('<div></div>').appendTo(elemList).addClass('view-controls-panel-level');

            $('<span></span>').appendTo(elemLevel).addClass('view-controls-panel-level-title').html(getPanelColumnTitle(columns, fieldId));
            $('<span></span>').appendTo(elemLevel).addClass('view-controls-panel-level-summary').html(values.length + ((values.length === 1) ? ' value' : ' values'));

            $('<span></span>').appendTo(elemLevel).addClass('view-controls-panel-level-action').html('edit').attr('title', 'Edit the values shown')
                .click(function() { openPanelFilterPopover(id, fieldId, $(this)); });

            $('<span></span>').appendTo(elemLevel).addClass('view-controls-panel-level-action').html('close').attr('title', 'Remove this filter')
                .click(function() { setPanelColumnFilter(id, fieldId, null); });

        }

        genViewControlsPanelAddSelect(elemSection, 'Add filter ...', columns, filtered, function(fieldId, elemSelect) {
            openPanelFilterPopover(id, fieldId, elemSelect);
        });

    }

    // Charts
    if(settings[id].charts) {

        let levels      = settings[id].chartLevels;
        let elemSection = genViewControlsPanelSection(elemBody, 'Charts');

        genViewControlsPanelLevelList(elemSection,
            levels.map(function(level) { return { title : getPanelColumnTitle(columns, level.fieldId) }; }),
            'No charts. Use the chart icon in a column header or add a chart below.',
            {
                move   : function(from, to) { movePanelChart(id, from, to); },
                remove : function(index   ) { removePanelChart(id, levels[index].fieldId); }
            }
        );

        genViewControlsPanelAddSelect(elemSection, 'Add chart ...', columns, levels.map(function(level) { return level.fieldId; }), function(fieldId) { addPanelChart(id, fieldId); });

        if(settings[id].multiSelect) {

            let elemOption = $('<label></label>').appendTo(elemSection).addClass('view-controls-panel-option');

            $('<input type="checkbox"></input>').appendTo(elemOption)
                .prop('checked', settings[id].chartSelectedOnly)
                .change(function() { setPanelChartsSelectedOnly(id, $(this).prop('checked')); });

            $('<span></span>').appendTo(elemOption).html('Charts show selected data only');

        }

    }

    elemBody.scrollTop(scrollTop);

    // Footer
    let elemFooter = $('<div></div>').appendTo(elemSide).addClass('view-controls-panel-footer');
    let isSaved    = isViewControlPanelPreferenceSaved(id);
    let isActive   = hasPanelViewActive(id);
    
    $('<div></div>').appendTo(elemFooter).addClass('view-controls-panel-footer-status')
    .html(isSaved ? (isActive ? 'Matches your saved preferences' : 'Nothing active or saved') : 'Not saved');
    
    let elemActions = $('<div></div>').appendTo(elemFooter).addClass('view-controls-panel-footer-actions');

    $('<div></div>').appendTo(elemActions).addClass('button').html('Clear All')
        .toggleClass('disabled', !isActive)
        .click(function() { clearPanelView(id); });

    $('<div></div>').appendTo(elemActions).addClass('button').addClass('default').html('Save')
        .attr('title', 'Remember this view for this application')
        .toggleClass('disabled', isSaved)
        .click(function() {
            if(isSaved) return;
            saveViewControlPanelPreference(id);
            updatePanelGroupingControls(id);
        });

}
function getPanelColumnTitle(columns, fieldId) {

    let column = columns.find(function(c) { return c.fieldId === fieldId; });

    return isBlank(column) ? fieldId : column.title;

}
function genViewControlsPanelSection(elemParent, title) {

    let elemSection = $('<div></div>').appendTo(elemParent).addClass('view-controls-panel-section');

    $('<div></div>').appendTo(elemSection).addClass('view-controls-panel-section-title').append($('<span></span>').html(title));

    return elemSection;

}
function genViewControlsPanelAddSelect(elemParent, placeholder, columns, excludedIds, callback) {

    let elemSelect = $('<select></select>').appendTo(elemParent).addClass('view-controls-panel-add').addClass('button');

    $('<option></option>').appendTo(elemSelect).attr('value', '').html(placeholder);

    for(let column of columns) {
        if(excludedIds.includes(column.fieldId)) continue;
        $('<option></option>').appendTo(elemSelect).attr('value', column.fieldId).html(column.title);
    }

    elemSelect.change(function() {
        let value = $(this).val();
        if(value === '') return;
        $(this).val('');
        callback(value, $(this));
    });

    return elemSelect;

}
function genViewControlsPanelLevelList(elemParent, entries, emptyText, handlers) {

    let elemList  = $('<div></div>').appendTo(elemParent).addClass('view-controls-panel-levels');
    let dragIndex = null;

    if(entries.length === 0) $('<div></div>').appendTo(elemList).addClass('view-controls-panel-empty').html(emptyText);

    entries.forEach(function(entry, index) {

        let elemLevel = $('<div></div>').appendTo(elemList)
            .addClass('view-controls-panel-level')
            .attr('draggable', 'true')
            .on('dragstart', function(e) {
                dragIndex = index;
                e.originalEvent.dataTransfer.effectAllowed = 'move';
                $(this).addClass('dragging');
            })
            .on('dragend', function() {
                $(this).removeClass('dragging');
                elemList.children().removeClass('drag-over');
            })
            .on('dragover', function(e) {
                e.preventDefault();
                $(this).addClass('drag-over');
            })
            .on('dragleave', function() {
                $(this).removeClass('drag-over');
            })
            .on('drop', function(e) {
                e.preventDefault();
                if(dragIndex !== null) handlers.move(dragIndex, index);
                dragIndex = null;
            });

        $('<span></span>').appendTo(elemLevel).addClass('view-controls-panel-level-handle').html('drag_indicator');
        $('<span></span>').appendTo(elemLevel).addClass('view-controls-panel-level-number').html((index + 1) + '.');
        $('<span></span>').appendTo(elemLevel).addClass('view-controls-panel-level-title').html(entry.title);

        if(typeof handlers.direction === 'function') {
            $('<span></span>').appendTo(elemLevel).addClass('view-controls-panel-level-direction')
                .html((entry.direction === 'desc') ? 'Desc' : 'Asc')
                .attr('title', 'Click to change the sort direction')
                .click(function() { handlers.direction(index); });
        }

        $('<span></span>').appendTo(elemLevel).addClass('view-controls-panel-level-action').html('arrow_upward').attr('title', 'Move up')
            .toggleClass('disabled', index === 0)
            .click(function() { handlers.move(index, index - 1); });

        $('<span></span>').appendTo(elemLevel).addClass('view-controls-panel-level-action').html('arrow_downward').attr('title', 'Move down')
            .toggleClass('disabled', index === entries.length - 1)
            .click(function() { handlers.move(index, index + 1); });

        $('<span></span>').appendTo(elemLevel).addClass('view-controls-panel-level-action').html('close').attr('title', 'Remove')
            .click(function() { handlers.remove(index); });

    });

}
function updatePanelGroupingControls(id) {

    let hasGroups = (settings[id].groupLevels.length > 0);

    $('#' + id + '-action-expand-all'  ).toggleClass('hidden'  , !hasGroups);
    $('#' + id + '-action-collapse-all').toggleClass('hidden'  , !hasGroups);

    $('#' + id + '-grouping-clear'     ).toggleClass('hidden'  , !hasGroups);
    $('#' + id + '-grouping-expand'    ).toggleClass('hidden'  , !hasGroups);
    $('#' + id + '-grouping-collapse'  ).toggleClass('hidden'  , !hasGroups);

    // Highlight the button when the view is refined, e.g. when loaded with saved preferences
    $('#' + id + '-action-grouping').toggleClass('selected', hasPanelViewActive(id));

    renderViewControlsPanel(id);
    refreshPanelCharts(id);

}
function enablePanelControls(id) {

    if(!settings[id].grouping && !settings[id].sorting && !settings[id].filtering && !settings[id].charts) return false;

    if(isPanelTiles(id)) return enablePanelTilesControls(id);

    let elemTable = $('#' + id + '-table');

    if(elemTable.length === 0) return false;
    if(elemTable.hasClass('rotated')) return false;

    // Trees (genTree, insertBOM) support charts only: rows must keep their order and hierarchy
    let isTree = isPanelTree(id);

    getPanelTableHeaders(id).each(function() {

        let elemHeader = $(this);
        let type       = elemHeader.attr('data-type');

        elemHeader.children('.panel-view-control-actions').remove();
        elemHeader.removeClass('groupable').removeClass('sortable').removeClass('filterable').removeClass('chartable');

        if(isBlank(elemHeader.attr('data-id'))) return;
        if(elemHeader.hasClass('hidden')) return;
        if(GROUPING_EXCLUDED_TYPES.includes(type)) return;

        let elemActions = $('<div></div>').appendTo(elemHeader).addClass('panel-view-control-actions');

        if(settings[id].grouping && !isTree) {

            elemHeader.addClass('groupable');

            $('<div></div>').appendTo(elemActions)
                .addClass('panel-view-control-action-group')
                .addClass('icon-grouping-add')
                .addClass('icon')
                .addClass('button')
                .attr('title', 'Group by this column')
                .click(function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    addPanelGroupLevel(id, elemHeader.attr('data-id'));
                });

        }

        if(settings[id].filtering && !isTree) {

            elemHeader.addClass('filterable');

            $('<div></div>').appendTo(elemActions)
                .addClass('panel-view-control-action-filter')
                .addClass('icon-filter-alt')
                .addClass('icon')
                .addClass('button')
                .click(function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    openPanelFilterPopover(id, elemHeader.attr('data-id'), $(this));
                });

        } 

        if(settings[id].sorting && !isTree) {

            elemHeader.addClass('sortable');

            $('<div></div>').appendTo(elemActions)
                .addClass('panel-view-control-action-sort')
                .addClass('icon')
                .addClass('button')
                .click(function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    togglePanelSort(id, elemHeader.attr('data-id'), e.shiftKey);
                });

        }

        if(settings[id].charts) {

            elemHeader.addClass('chartable');

            $('<div></div>').appendTo(elemActions)
                .addClass('panel-view-control-action-chart')
                .addClass('icon-bar-chart')
                .addClass('icon')
                .addClass('button')
                .click(function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    togglePanelChart(id, elemHeader.attr('data-id'));
                });

        }

    });

    // Keep group totals in sync with edits of numeric cells
    let timer = null;

    elemTable.children('tbody').off('input.grouping change.grouping').on('input.grouping change.grouping', function() {
        clearTimeout(timer);
        timer = setTimeout(function() { updatePanelGroupRollups(id); refreshPanelCharts(id); }, 150);
    });

    $('#' + id + '-action-grouping').removeClass('hidden');

    applyPanelGrouping(id);

    return true;

}
function addPanelGroupLevel(id, fieldId) {

    if(settings[id].groupLevels.includes(fieldId)) return;

    settings[id].groupLevels.push(fieldId);

    applyPanelGrouping(id);

}
function isPanelTree(id) {

    return $('#' + id + '-table').hasClass('tree-table');

}
function applyPanelTreeFilter(id) {

    // Filters of trees (set by clicking chart elements) hide rows but never move them. Rows of collapsed nodes are shown while filtering
    let elemTable = $('#' + id + '-table');

    if(elemTable.length === 0) return;

    let columns = getPanelGroupingColumns(id);
    let filters = [];

    for(let fieldId of Object.keys(settings[id].filterLevels || {})) {
        let column = columns.find(function(c) { return c.fieldId === fieldId && c.groupable; });
        if(isBlank(column)) delete settings[id].filterLevels[fieldId];
        else filters.push({ column : column, values : new Set(settings[id].filterLevels[fieldId]) });
    }

    let elemRows = elemTable.children('tbody').children('tr.content-item');

    elemRows.removeClass('column-filtered');

    if(filters.length > 0) {

        elemRows.each(function() {
            let elemRow = $(this);
            let match   = filters.every(function(filter) {
                return filter.values.has(getPanelGroupCellValue(elemRow.children().eq(filter.column.index)));
            });
            elemRow.toggleClass('column-filtered', !match);
        });

        expandAllNodes(id);

    }

    updatePanelCalculations(id);
    updatePanelGroupingControls(id);

}
function applyPanelGrouping(id) {

    if(isPanelTiles(id)) return applyPanelTilesGrouping(id);
    if(isPanelTree (id)) return applyPanelTreeFilter(id);

    let elemTable = $('#' + id + '-table');

    if(elemTable.length === 0) return;

    let elemTBody = elemTable.children('tbody');
    let columns   = getPanelGroupingColumns(id);
    let levels    = [];
    let expand    = [];

    for(let fieldId of settings[id].groupLevels) {
        let column = columns.find(function(c) { return c.fieldId === fieldId && c.groupable; });
        if(!isBlank(column)) levels.push(column);
    }

    settings[id].groupLevels = levels.map(function(level) { return level.fieldId; });

    // Reset previous grouping and restore the original row order
    elemTBody.children('tr.table-group-dynamic').remove();

    let entries = [];

    elemTBody.children('tr.content-item').each(function() {

        let elemRow = $(this);
        let seq     = elemRow.attr('data-group-seq');

        if(isBlank(seq)) {
            seq = settings[id].groupSeq++;
            elemRow.attr('data-group-seq', seq);
            if(elemRow.hasClass('new')) expand.push(elemRow);
        }

        entries.push({ elem : elemRow, extra : elemRow.next('.expanded-contents-row'), seq : Number(seq), deleted : elemRow.hasClass('hidden') });

    });

    entries.sort(function(a, b) { return a.seq - b.seq; });

    let deleted = entries.filter(function(entry) { return  entry.deleted; });
    let active  = entries.filter(function(entry) { return !entry.deleted; });

    for(let entry of active) {
        entry.values = levels.map(function(level) {
            return getPanelGroupCellValue(entry.elem.children().eq(level.index));
        });
        entry.elem.removeAttr('data-group-path').removeClass('group-collapsed').removeClass('column-filtered');
        entry.extra.removeClass('column-filtered');
    }

    // Apply column filters: rows not matching are hidden and excluded from groups and totals.
    // Rows added by the user stay visible until they are saved.
    let filtered      = [];
    let filterColumns = [];

    for(let fieldId of Object.keys(settings[id].filterLevels || {})) {
        let column = columns.find(function(c) { return c.fieldId === fieldId && c.groupable; });
        if(isBlank(column)) delete settings[id].filterLevels[fieldId];
        else filterColumns.push({ column : column, values : new Set(settings[id].filterLevels[fieldId]) });
    }

    if(filterColumns.length > 0) {

        let kept = [];

        for(let entry of active) {

            let match = entry.elem.hasClass('new') || filterColumns.every(function(filter) {
                return filter.values.has(getPanelGroupCellValue(entry.elem.children().eq(filter.column.index)));
            });

            if(match) {
                kept.push(entry);
            } else {
                entry.elem.addClass('column-filtered');
                entry.extra.addClass('column-filtered');
                filtered.push(entry);
            }

        }

        active = kept;

    }

    // Build the groups recursively, sorted alphabetically (empty values last)
    const collator = new Intl.Collator(undefined, { numeric : true, sensitivity : 'base' });

    // Sort rows (also determines the row order within groups), empty values last
    let sortColumns = [];

    for(let sortLevel of (settings[id].sortLevels || [])) {
        let column = columns.find(function(c) { return c.fieldId === sortLevel.fieldId && c.groupable; });
        if(!isBlank(column)) sortColumns.push({ column : column, direction : sortLevel.direction });
    }

    settings[id].sortLevels = sortColumns.map(function(sort) { return { fieldId : sort.column.fieldId, direction : sort.direction }; });

    sortPanelViewEntries(active, sortColumns, function(entry, column) {
        return getPanelSortValue(entry.elem.children().eq(column.index), column);
    });

    let visibleColumns = [];

    getPanelTableHeaders(id).each(function(index) {
        let isGrouped = levels.some(function(level) { return level.index === index; });
        if(!$(this).hasClass('hidden') && !isGrouped) visibleColumns.push(index);
    });

    function appendEntry(entry) {
        elemTBody.append(entry.elem);
        if(entry.extra.length > 0) elemTBody.append(entry.extra);
    }

    function addGroups(list, depth, parentPath) {

        if(depth === levels.length) {
            for(let entry of list) {
                appendEntry(entry);
                entry.elem.attr('data-group-path', parentPath.join(GROUPING_SEPARATOR));
            }
            return;
        }

        let groups = new Map();

        for(let entry of list) {
            let key = entry.values[depth];
            if(!groups.has(key)) groups.set(key, []);
            groups.get(key).push(entry);
        }

        let keys = Array.from(groups.keys()).sort(function(a, b) {
            if(a === '' && b !== '') return  1;
            if(b === '' && a !== '') return -1;
            return collator.compare(a, b);
        });

        for(let key of keys) {
            let path = parentPath.concat([key]);
            elemTBody.append(genPanelGroupRow(id, depth, levels[depth], key, path, columns, visibleColumns));
            addGroups(groups.get(key), depth + 1, path);
        }

    }

    addGroups(active, 0, []);

    for(let entry of deleted ) appendEntry(entry);
    for(let entry of filtered) appendEntry(entry);

    // Do not show grouped columns in the table
    let groupedIndexes = levels.map(function(level) { return level.index; });

    elemTable.find('tr').not('.table-group-dynamic').not('.expanded-contents-row').each(function() {
        $(this).children().each(function(index) {
            $(this).toggleClass('column-grouped', groupedIndexes.includes(index));
        });
    });

    // Make sure newly added rows are not hidden by a collapsed group
    for(let elemRow of expand) {
        let path = (elemRow.attr('data-group-path') || '').split(GROUPING_SEPARATOR);
        for(let i = 1; i <= path.length; i++) delete settings[id].groupCollapsed[path.slice(0, i).join(GROUPING_SEPARATOR)];
    }

    updatePanelSortIndicators(id);
    updatePanelFilterIndicators(id);
    updatePanelGroupRollups(id);
    updatePanelGroupVisibility(id);
    updatePanelCalculations(id);
    updatePanelGroupingControls(id);

}
function updatePanelFilterIndicators(id) {

    $('#' + id + '-table').find('thead th.filterable').each(function() {

        let elemHeader = $(this);
        let values     = (settings[id].filterLevels || {})[elemHeader.attr('data-id')];
        let elemIcon   = elemHeader.find('.panel-view-control-action-filter');

        elemIcon.toggleClass('active', !isBlank(values));

        if(isBlank(values)) elemIcon.attr('title', 'Filter this column');
        else elemIcon.attr('title', 'Filtered: showing ' + values.length + ' selected value' + ((values.length === 1) ? '' : 's'));

    });

}
function setPanelColumnFilter(id, fieldId, values) {

    if(isBlank(values)) delete settings[id].filterLevels[fieldId];
    else settings[id].filterLevels[fieldId] = values;

    applyPanelGrouping(id);

}
function clearPanelFilters(id) {

    settings[id].filterLevels = {};

    applyPanelGrouping(id);

}
function openPanelFilterPopover(id, fieldId, elemAnchor) {

    let isOpenForHeader = $('.panel-filter-popover').attr('data-header') === id + ':' + fieldId;

    closePanelFilterPopover();

    if(isOpenForHeader) return;

    let column   = getPanelGroupingColumns(id).find(function(c) { return c.fieldId === fieldId; });
    let counts   = new Map();
    let existing = settings[id].filterLevels[fieldId];

    if(isPanelTiles(id)) {

        $('#' + id + '-content').find('.tile.content-item').each(function() {
            let value = getTileViewValue($(this), column.fieldId);
            counts.set(value, (counts.get(value) || 0) + 1);
        });

    } else {

        $('#' + id + '-table').children('tbody').children('tr.content-item:not(.hidden)').each(function() {
            let value = getPanelGroupCellValue($(this).children().eq(column.index));
            counts.set(value, (counts.get(value) || 0) + 1);
        });

    }

    // All values of the column are listed (also those hidden by other filters) so users can always widen this filter
    const collator = new Intl.Collator(undefined, { numeric : true, sensitivity : 'base' });

    let values = Array.from(counts.keys()).sort(function(a, b) {
        if(a === '' && b !== '') return  1;
        if(b === '' && a !== '') return -1;
        return collator.compare(a, b);
    });

    let selected = new Set(isBlank(existing) ? values : existing);

    let rect = elemAnchor.get(0).getBoundingClientRect();

    let elemPopover = $('<div></div>').appendTo('body')
        .addClass('panel-filter-popover')
        .addClass('box-shadow')
        .attr('data-header', id + ':' + fieldId)
        .css('top',  Math.min(rect.bottom - 10, window.innerHeight - 290))
        .css('left', Math.max(8, Math.min(rect.left, window.innerWidth - 320)))
        .on('mousedown', function(e) { e.stopPropagation(); });

    $('<div></div>').appendTo(elemPopover).addClass('panel-filter-title').html('Filter Column <span>' + column.title + '</span>');

    let elemSearch = $('<input></input>').appendTo(elemPopover).attr('placeholder', 'Search values').addClass('panel-filter-search');
    let elemLinks  = $('<div></div>').appendTo(elemPopover).addClass('panel-filter-links');
    let elemList   = $('<div></div>').appendTo(elemPopover).addClass('panel-filter-list');
    let elemFooter = $('<div></div>').appendTo(elemPopover).addClass('panel-filter-footer');
    let elemApply  = $('<div></div>').appendTo(elemFooter).addClass('button').addClass('default').html('Apply');

    function updateApply() {
        elemApply.toggleClass('disabled', selected.size === 0);
    }
    function setVisible(isSelected) {
        elemList.children(':not(.hidden)').each(function() {
            let value = $(this).attr('data-value');
            if(isSelected) selected.add(value); else selected.delete(value);
            $(this).find('input').prop('checked', isSelected);
        });
        updateApply();
    }

    $('<span></span>').appendTo(elemLinks).html('Select All').click(function() { setVisible(true);  });
    $('<span></span>').appendTo(elemLinks).html('Clear'     ).click(function() { setVisible(false); });

    for(let value of values) {

        let elemItem = $('<label></label>').appendTo(elemList).addClass('panel-filter-item').attr('data-value', value);

        $('<input type="checkbox"></input>').appendTo(elemItem)
            .prop('checked', selected.has(value))
            .change(function() {
                if($(this).prop('checked')) selected.add(value); else selected.delete(value);
                updateApply();
            });

        $('<span></span>').appendTo(elemItem).addClass('panel-filter-value').text(value === '' ? '(empty)' : value);
        $('<span></span>').appendTo(elemItem).addClass('panel-filter-count').text(counts.get(value));

    }

    elemSearch.on('keyup input', function() {
        let search = $(this).val().toLowerCase();
        elemList.children().each(function() {
            let label = ($(this).attr('data-value') || '(empty)').toLowerCase();
            $(this).toggleClass('hidden', label.indexOf(search) < 0);
        });
    });

    elemApply.click(function() {
        if(selected.size === 0) return;
        setPanelColumnFilter(id, fieldId, (selected.size === values.length) ? null : Array.from(selected));
        closePanelFilterPopover();
    });

    $('<div></div>').appendTo(elemFooter).addClass('button').html('Clear filter')
        .toggleClass('disabled', isBlank(existing))
        .click(function() {
            setPanelColumnFilter(id, fieldId, null);
            closePanelFilterPopover();
        });

    updateApply();
    elemSearch.focus();

    $(document).on('mousedown.panelfilter', function() { closePanelFilterPopover(); });
    $(document).on('keyup.panelfilter', function(e) { if(e.key === 'Escape') closePanelFilterPopover(); });

}
function sortPanelViewEntries(entries, sortColumns, getKey) {

    // Multi-level sort, empty values last, original order (seq) as final tie breaker
    if(sortColumns.length === 0) return;

    const collator = new Intl.Collator(undefined, { numeric : true, sensitivity : 'base' });

    for(let entry of entries) {
        entry.sortKeys = sortColumns.map(function(sort) { return getKey(entry, sort.column); });
    }

    entries.sort(function(a, b) {
        for(let i = 0; i < sortColumns.length; i++) {
            let keyA   = a.sortKeys[i];
            let keyB   = b.sortKeys[i];
            let emptyA = (keyA === null || keyA === '');
            let emptyB = (keyB === null || keyB === '');
            if(emptyA && emptyB) continue;
            if(emptyA) return  1;
            if(emptyB) return -1;
            let result = (typeof keyA === 'number') ? keyA - keyB : collator.compare(keyA, keyB);
            if(result !== 0) return (sortColumns[i].direction === 'desc') ? -result : result;
        }
        return a.seq - b.seq;
    });

}
function getPanelSortValue(elemCell, column) {

    if(column.numeric) return getPanelGroupCellNumber(elemCell);

    if(column.type === 'date') {
        let value = elemCell.attr('data-value');
        if(!isBlank(value)) return String(value);
    }

    return getPanelGroupCellValue(elemCell);

}
function togglePanelSort(id, fieldId, exclusive) {

    let levels  = settings[id].sortLevels;
    let index   = levels.findIndex(function(level) { return level.fieldId === fieldId; });
    let current = (index >= 0) ? levels[index].direction : null;
    let next    = (current === null) ? 'asc' : ((current === 'asc') ? 'desc' : null);

    if(exclusive) { // shift+click: sort by this column only
        levels = (next === null) ? [] : [{ fieldId : fieldId, direction : next }];
    } else if(index >= 0) {
        if(next === null) levels.splice(index, 1); else levels[index].direction = next;
    } else {
        levels.push({ fieldId : fieldId, direction : next });
    }

    settings[id].sortLevels = levels;

    applyPanelGrouping(id);

}
function updatePanelSortIndicators(id) {

    $('#' + id + '-table').find('thead th.sortable').each(function() {

        let elemHeader = $(this);
        let level      = settings[id].sortLevels.find(function(l) { return l.fieldId === elemHeader.attr('data-id'); });
        let elemIcon   = elemHeader.find('.panel-view-control-action-sort');

        let levels     = settings[id].sortLevels;
        let position   = isBlank(level) ? 0 : levels.indexOf(level) + 1;
        let nextLevel  = (levels.length === 0) ? 'sort by this column' : 'add this column as sort level ' + (levels.length + 1);

        elemIcon.toggleClass('active', !isBlank(level));

        // Priority number is only shown when sorting on more than one column
        if(levels.length > 1 && position > 0) elemIcon.attr('data-level', position); else elemIcon.removeAttr('data-level');

        if(isBlank(level)) {
            elemIcon.html('swap_vert').attr('title', 'Click to ' + nextLevel + ', shift+click to sort by this column only');
        } else if(level.direction === 'asc') {
            elemIcon.html('arrow_upward').attr('title', 'Sort level ' + position + ': ascending. Click for descending, shift+click to sort by this column only');
        } else {
            elemIcon.html('arrow_downward').attr('title', 'Sort level ' + position + ': descending. Click to remove, shift+click to sort by this column only');
        }

    });

}
function getPanelTableHeaders(id) {

    // Only the first header row defines the columns (further rows hold totals or ranges)
    return $('#' + id + '-table').children('thead').children('tr').first().children('th');

}
function getPanelGroupingColumns(id) {

    if(isPanelTiles(id)) return settings[id].tileColumns || [];

    let columns = [];

    getPanelTableHeaders(id).each(function(index) {

        let elemHeader = $(this);
        let fieldId    = elemHeader.attr('data-id');
        let type       = elemHeader.attr('data-type') || 'string';

        if(isBlank(fieldId)) return;

        columns.push({
            index     : index,
            fieldId   : fieldId,
            title     : elemHeader.attr('data-title') || elemHeader.clone().children().remove().end().text(),
            type      : type,
            numeric   : GROUPING_NUMERIC_TYPES.includes(type),
            groupable : !elemHeader.hasClass('hidden') && !GROUPING_EXCLUDED_TYPES.includes(type)
        });

    });

    return columns;

}
function getPanelGroupCellValue(elemCell) {

    // First column of trees holds the toggle, number and descriptor
    if(elemCell.hasClass('tree-first-col')) {
        let elemDescriptor = elemCell.children('.bom-descriptor, .tree-descriptor').first();
        if(elemDescriptor.length > 0) return elemDescriptor.text().trim();
    }

    let elemSelect = elemCell.find('select').first();

    if(elemSelect.length > 0) return elemSelect.find('option:selected').text().trim();

    let elemInput = elemCell.find('input:not([type=checkbox]), textarea').first();

    if(elemInput.length > 0) return String(elemInput.val() || '').trim();

    let display = elemCell.attr('data-display');
    if(!isBlank(display)) return String(display).trim();

    return elemCell.text().trim();

}
function getPanelGroupCellNumber(elemCell) {

    let value = elemCell.find('input').first().val();

    if(isBlank(value)) value = elemCell.attr('data-value');
    if(isBlank(value)) value = elemCell.text();

    value = String(value).replace(/\s/g, '');

    if(value === '') return null;

    value = Number(value);

    return isNaN(value) ? null : value;

}
function genPanelGroupRow(id, depth, column, key, path, columns, visibleColumns) {

    let pathKey = path.join(GROUPING_SEPARATOR);

    let elemRow = $('<tr></tr>')
        .addClass('table-group-dynamic')
        .attr('data-level', depth)
        .attr('data-path', pathKey);

    // Title spans all columns up to the first numeric column so that totals line up with their columns
    let firstNumeric = visibleColumns.findIndex(function(index) {
        return columns.some(function(c) { return c.index === index && c.numeric; });
    });

    let span = (firstNumeric === -1) ? visibleColumns.length : Math.max(1, firstNumeric);

    let elemTitle = $('<td></td>').appendTo(elemRow)
        .addClass('table-group-title')
        .attr('colspan', span)
        .css('--group-level', depth)
        .click(function(e) {
            togglePanelGroup(id, pathKey, e.shiftKey);
        });
        

    $('<span></span>').appendTo(elemTitle).addClass('group-title-column').html(column.title);
    $('<span></span>').appendTo(elemTitle).addClass('group-title-separator').html('▪︎');
    $('<span></span>').appendTo(elemTitle).addClass('group-title-name').html(isBlank(key) ? '(empty)' : key);
    $('<span></span>').appendTo(elemTitle).addClass('group-title-count');

    $('<span></span>').appendTo(elemTitle)
        .addClass('group-title-remove')
        // .addClass('button')
        .addClass('icon')
        .addClass('icon-close')
        .attr('title', 'Remove this grouping level')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            removePanelGroupLevel(id, depth);
        });

    elemTitle.attr('title', 'Click to collapse or expand, shift+click to include all subgroups');

    // First column is numeric: total cannot get its own cell, so it is shown within the title
    if(firstNumeric === 0) {
        $('<span></span>').appendTo(elemTitle).addClass('group-total').addClass('inline').attr('data-col-index', visibleColumns[0]);
    }

    for(let i = span; i < visibleColumns.length; i++) {
        $('<td></td>').appendTo(elemRow)
            .addClass('table-group-total')
            .append($('<span></span>').addClass('group-total').attr('data-col-index', visibleColumns[i]));
    }

    return elemRow;

}
function updatePanelGroupRollups(id) {

    let elemTBody   = $('#' + id + '-tbody');
    let numericCols = getPanelGroupingColumns(id).filter(function(c) { return c.numeric; });
    let totals      = {};

    elemTBody.children('tr.content-item[data-group-path]:not(.hidden)').each(function() {

        let elemRow = $(this);
        let path    = elemRow.attr('data-group-path').split(GROUPING_SEPARATOR);
        let values  = {};

        for(let column of numericCols) {
            values[column.index] = getPanelGroupCellNumber(elemRow.children().eq(column.index));
        }

        for(let i = 1; i <= path.length; i++) {

            let key = path.slice(0, i).join(GROUPING_SEPARATOR);

            if(!totals.hasOwnProperty(key)) totals[key] = { count : 0, sums : {} };

            totals[key].count++;

            for(let column of numericCols) {
                if(values[column.index] === null) continue;
                totals[key].sums[column.index] = (totals[key].sums[column.index] || 0) + values[column.index];
            }

        }

    });

    elemTBody.children('tr.table-group-dynamic').each(function() {

        let elemGroup = $(this);
        let total     = totals[elemGroup.attr('data-path')] || { count : 0, sums : {} };

        elemGroup.find('.group-title-count').html('(' + total.count + ')');

        elemGroup.find('.group-total').each(function() {
            let sum = total.sums[$(this).attr('data-col-index')];
            $(this).html(isBlank(sum) ? '' : (Math.round(sum * 1e6) / 1e6).toLocaleString());
        });

    });

}
function updatePanelGroupVisibility(id) {

    if(isPanelTiles(id)) return updatePanelTilesGroupVisibility(id);

    let elemTBody      = $('#' + id + '-tbody');
    let collapsed      = settings[id].groupCollapsed;
    let collapsedLevel = Infinity; // level of the collapsed group currently being skipped

    elemTBody.children('tr').each(function() {

        let elemRow = $(this);

        if(elemRow.hasClass('table-group-dynamic')) {

            let level   = Number(elemRow.attr('data-level'));
            let isCollapsed = !!collapsed[elemRow.attr('data-path')];

            if(level > collapsedLevel) {
                elemRow.addClass('group-collapsed');
            } else {
                collapsedLevel = Infinity;
                elemRow.removeClass('group-collapsed');
                if(isCollapsed) collapsedLevel = level;
            }

            elemRow.children('.table-group-title').toggleClass('collapsed', isCollapsed);

        } else if(elemRow.attr('data-group-path') !== undefined) {

            elemRow.toggleClass('group-collapsed', collapsedLevel !== Infinity);

        } else if(elemRow.hasClass('expanded-contents-row')) {

            elemRow.toggleClass('group-collapsed', elemRow.prev().hasClass('group-collapsed'));

        }

    });

}
function togglePanelGroup(id, pathKey, includeSubgroups) {

    let collapsed = settings[id].groupCollapsed;
    let collapse  = !collapsed[pathKey];

    let paths = [pathKey];

    if(includeSubgroups) {
        for(let path of getPanelGroupPaths(id)) {
            if(path.startsWith(pathKey + GROUPING_SEPARATOR)) paths.push(path);
        }
    }

    for(let path of paths) {
        if(collapse) collapsed[path] = true; else delete collapsed[path];
    }

    updatePanelGroupVisibility(id);

}
function getPanelGroupPaths(id) {

    let paths = [];

    if(isPanelTiles(id)) {
        $('#' + id + '-content').find('.tiles-group-dynamic').each(function() { paths.push($(this).attr('data-path')); });
    } else {
        $('#' + id + '-table').children('tbody').children('tr.table-group-dynamic').each(function() { paths.push($(this).attr('data-path')); });
    }

    return paths;

}
function expandAllPanelGroups(id) {

    settings[id].groupCollapsed = {};
    updatePanelGroupVisibility(id);

}
function collapseAllPanelGroups(id) {

    settings[id].groupCollapsed = {};

    for(let path of getPanelGroupPaths(id)) settings[id].groupCollapsed[path] = true;

    updatePanelGroupVisibility(id);

}
function removePanelGroupLevel(id, index) {

    settings[id].groupLevels.splice(index, 1);
    settings[id].groupCollapsed = {};

    applyPanelGrouping(id);

}
function movePanelGroupLevel(id, from, to) {

    let levels = settings[id].groupLevels;

    if(to < 0 || to >= levels.length || from === to) return;

    levels.splice(to, 0, levels.splice(from, 1)[0]);
    settings[id].groupCollapsed = {};

    applyPanelGrouping(id);

}
function clearPanelGroupLevels(id) {

    settings[id].groupLevels    = [];
    settings[id].groupCollapsed = {};

    applyPanelGrouping(id);

}

// Dynamic grouping, sorting and filtering of tiles (genTiles) : no table headers, so only the View Options panel is used
function isPanelTiles(id) {

    return Array.isArray(settings[id].tileFields) && ($('#' + id + '-table').length === 0);

}
function getTileViewValue(elemTile, fieldId) {

    let values = elemTile.data('view-values') || {};

    return isBlank(values[fieldId]) ? '' : values[fieldId];

}
function enablePanelTilesControls(id) {

    let elemTiles = $('#' + id + '-content').find('.tile.content-item');

    if(elemTiles.length === 0) return false;

    let columns = [];

    // Only fields with content are offered. Fields containing numbers only are sorted numerically
    for(let field of settings[id].tileFields) {

        let hasValue  = false;
        let hasSort   = false;
        let isNumeric = true;

        elemTiles.each(function() {

            if(($(this).data('view-sort') || {})[field.fieldId] !== undefined) hasSort = true;

            let value = getTileViewValue($(this), field.fieldId);

            if(value === '') return;

            hasValue = true;

            if(!/^-?\d+(\.\d+)?$/.test(value)) isNumeric = false;

        });

        if(!hasValue) continue;

        columns.push({
            index     : columns.length,
            fieldId   : field.fieldId,
            title     : field.title,
            type      : isNumeric ? 'float' : 'string',
            numeric   : isNumeric,
            hasSort   : hasSort,
            groupable : true
        });

    }

    settings[id].tileColumns = columns;

    $('#' + id + '-action-grouping').removeClass('hidden');

    applyPanelGrouping(id);

    return true;

}
function applyPanelTilesGrouping(id) {

    let elemContent = $('#' + id + '-content');
    let columns     = getPanelGroupingColumns(id);
    let levels      = [];
    let entries     = [];

    for(let fieldId of settings[id].groupLevels) {
        let column = columns.find(function(c) { return c.fieldId === fieldId; });
        if(!isBlank(column)) levels.push(column);
    }

    settings[id].groupLevels = levels.map(function(level) { return level.fieldId; });

    // Take all tiles out of the previous groups, restoring the original order
    elemContent.find('.tile.content-item').each(function() {

        let elemTile = $(this);
        let seq      = elemTile.attr('data-group-seq');

        if(isBlank(seq)) {
            seq = settings[id].groupSeq++;
            elemTile.attr('data-group-seq', seq);
        }

        entries.push({ elem : elemTile, seq : Number(seq) });

    });

    for(let entry of entries) {
        entry.elem.detach().removeClass('column-filtered').removeAttr('data-group-path');
        entry.values = {};
        for(let column of columns) entry.values[column.fieldId] = getTileViewValue(entry.elem, column.fieldId);
    }

    elemContent.children('.tiles-group-dynamic').remove();
    elemContent.children('.attachments-separator').remove();

    entries.sort(function(a, b) { return a.seq - b.seq; });

    // Filters : tiles not matching are kept (hidden) outside of the groups
    let active        = entries;
    let filtered      = [];
    let filterColumns = [];

    for(let fieldId of Object.keys(settings[id].filterLevels || {})) {
        let column = columns.find(function(c) { return c.fieldId === fieldId; });
        if(isBlank(column)) delete settings[id].filterLevels[fieldId];
        else filterColumns.push({ column : column, values : new Set(settings[id].filterLevels[fieldId]) });
    }

    if(filterColumns.length > 0) {

        active = [];

        for(let entry of entries) {

            let match = filterColumns.every(function(filter) { return filter.values.has(entry.values[filter.column.fieldId]); });

            if(match) {
                active.push(entry);
            } else {
                entry.elem.addClass('column-filtered');
                filtered.push(entry);
            }

        }

    }

    // Sorting
    let sortColumns = [];

    for(let sortLevel of (settings[id].sortLevels || [])) {
        let column = columns.find(function(c) { return c.fieldId === sortLevel.fieldId; });
        if(!isBlank(column)) sortColumns.push({ column : column, direction : sortLevel.direction });
    }

    settings[id].sortLevels = sortColumns.map(function(sort) { return { fieldId : sort.column.fieldId, direction : sort.direction }; });

    sortPanelViewEntries(active, sortColumns, function(entry, column) {
        let value = entry.values[column.fieldId];
        if(column.hasSort) {
            let sort = (entry.elem.data('view-sort') || {})[column.fieldId];
            return (sort === undefined) ? null : sort;
        }
        if(column.numeric) return (value === '') ? null : Number(value);
        return value;
    });

    // Groups (nested, alphabetical, empty values last)
    const collator = new Intl.Collator(undefined, { numeric : true, sensitivity : 'base' });

    function addGroups(list, depth, parentPath, elemParent) {

        if(levels.length === 0) {

            let section = '';

            for(let entry of list) {

                // Attachments : related and Vault files are separated by a title, unless the view is sorted
                let entrySection = entry.elem.attr('data-section') || '';

                if(sortColumns.length === 0 && entrySection !== section) {
                    section = entrySection;
                    if(section !== '') $('<div></div>').appendTo(elemParent).addClass('attachments-separator').html(section);
                }

                entry.elem.appendTo(elemParent);

            }

            return;

        }

        if(depth === levels.length) {

            let elemList = $('<div></div>').appendTo(elemParent)
                .addClass('tiles-group-list')
                .addClass('tiles')
                .addClass(settings[id].layout)
                .addClass(settings[id].contentSize)
                .addClass(settings[id].surfaceLevel)
                .addClass(getSurfaceLevel(elemContent));

            if(settings[id].layout === 'grid') elemList.addClass('wide');

            for(let entry of list) {
                entry.elem.appendTo(elemList).attr('data-group-path', parentPath.join(GROUPING_SEPARATOR));
            }

            return;

        }

        let groups = new Map();

        for(let entry of list) {
            let key = entry.values[levels[depth].fieldId];
            if(!groups.has(key)) groups.set(key, []);
            groups.get(key).push(entry);
        }

        let keys = Array.from(groups.keys()).sort(function(a, b) {
            if(a === '' && b !== '') return  1;
            if(b === '' && a !== '') return -1;
            return collator.compare(a, b);
        });

        for(let key of keys) {
            let path      = parentPath.concat([key]);
            let elemGroup = genPanelTilesGroup(id, depth, levels[depth], key, path, elemParent);
            addGroups(groups.get(key), depth + 1, path, elemGroup.children('.tiles-group-dynamic-body'));
        }

    }

    addGroups(active, 0, [], elemContent);

    for(let entry of filtered) entry.elem.appendTo(elemContent);

    elemContent.toggleClass('with-dynamic-groups', levels.length > 0);

    updatePanelTilesGroupCounts(id);
    updatePanelTilesGroupVisibility(id);
    updatePanelCalculations(id);
    updatePanelGroupingControls(id);

}
function genPanelTilesGroup(id, depth, column, key, path, elemParent) {

    let pathKey   = path.join(GROUPING_SEPARATOR);

    let elemGroup = $('<div></div>').appendTo(elemParent)
        .addClass('tiles-group-dynamic')
        .attr('data-level', depth)
        .attr('data-path', pathKey);

    let elemTitle = $('<div></div>').appendTo(elemGroup)
        .addClass('tiles-group-dynamic-title')
        .css('--group-level', depth)
        .attr('title', 'Click to collapse or expand, shift+click to include all subgroups')
        .click(function(e) {
            togglePanelGroup(id, pathKey, e.shiftKey);
        });

    $('<span></span>').appendTo(elemTitle).addClass('group-title-column').html(column.title);
    $('<span></span>').appendTo(elemTitle).addClass('group-title-separator').html('▪︎');
    $('<span></span>').appendTo(elemTitle).addClass('group-title-name').text(isBlank(key) ? '(empty)' : key);
    $('<span></span>').appendTo(elemTitle).addClass('group-title-count');

    $('<span></span>').appendTo(elemTitle)
        .addClass('group-title-remove')
        .addClass('icon')
        .addClass('icon-close')
        .attr('title', 'Remove this grouping level')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            removePanelGroupLevel(id, depth);
        });

    $('<div></div>').appendTo(elemGroup).addClass('tiles-group-dynamic-body');

    return elemGroup;

}
function updatePanelTilesGroupCounts(id) {

    $('#' + id + '-content').find('.tiles-group-dynamic').each(function() {
        $(this).children('.tiles-group-dynamic-title').find('.group-title-count').html('(' + $(this).find('.tile.content-item').length + ')');
    });

}
function updatePanelTilesGroupVisibility(id) {

    $('#' + id + '-content').find('.tiles-group-dynamic').each(function() {

        let elemGroup   = $(this);
        let isCollapsed = !!settings[id].groupCollapsed[elemGroup.attr('data-path')];

        elemGroup.children('.tiles-group-dynamic-title').toggleClass('collapsed', isCollapsed);
        elemGroup.children('.tiles-group-dynamic-body' ).toggleClass('group-collapsed', isCollapsed);

    });

}

// Sort levels managed in the side panel
function addPanelSortLevel(id, fieldId) {

    if(settings[id].sortLevels.some(function(level) { return level.fieldId === fieldId; })) return;

    settings[id].sortLevels.push({ fieldId : fieldId, direction : 'asc' });

    applyPanelGrouping(id);

}
function removePanelSortLevel(id, index) {

    settings[id].sortLevels.splice(index, 1);

    applyPanelGrouping(id);

}
function movePanelSortLevel(id, from, to) {

    let levels = settings[id].sortLevels;

    if(to < 0 || to >= levels.length || from === to) return;

    levels.splice(to, 0, levels.splice(from, 1)[0]);

    applyPanelGrouping(id);

}
function togglePanelSortDirection(id, index) {

    let level = settings[id].sortLevels[index];

    level.direction = (level.direction === 'asc') ? 'desc' : 'asc';

    applyPanelGrouping(id);

}
function clearPanelView(id) {

    settings[id].groupLevels    = [];
    settings[id].groupCollapsed = {};
    settings[id].sortLevels     = [];
    settings[id].filterLevels   = {};
    settings[id].chartLevels    = [];
    settings[id].chartSelectedOnly = false;

    applyPanelGrouping(id);

}
function hasPanelViewActive(id) {

    return (settings[id].groupLevels.length > 0) || (settings[id].sortLevels.length > 0) || (Object.keys(settings[id].filterLevels).length > 0) || ((settings[id].chartLevels || []).length > 0);

}

// View preferences (grouping, sorting, filtering) : stored per application url in the browser
function getPanelViewStorageKey(id) {

    return 'plm-extensions.view:' + window.location.pathname + ':' + id;

}
function loadViewControlPanelPreference(id) {

    let preference = { groupLevels : [], sortLevels : [], filterLevels : {}, chartLevels : getPanelStandardCharts(id), chartSelectedOnly : false };

    try {

        let stored = JSON.parse(localStorage.getItem(getPanelViewStorageKey(id)));

        // Earlier versions stored the grouping levels only, as array
        if(stored === null) stored = JSON.parse(localStorage.getItem('plm-extensions.grouping:' + window.location.pathname + ':' + id));

        if(Array.isArray(stored)) stored = { groupLevels : stored };

        if(!isBlank(stored) && typeof stored === 'object') {

            if(Array.isArray(stored.groupLevels)) {
                preference.groupLevels = stored.groupLevels.filter(function(fieldId) { return typeof fieldId === 'string'; });
            }

            if(Array.isArray(stored.sortLevels)) {
                preference.sortLevels = stored.sortLevels
                    .filter(function(level) { return !isBlank(level) && typeof level.fieldId === 'string'; })
                    .map(function(level) { return { fieldId : level.fieldId, direction : (level.direction === 'desc') ? 'desc' : 'asc' }; });
            }

            if(Array.isArray(stored.chartLevels)) {
                preference.chartLevels = stored.chartLevels
                    .filter(function(level) { return !isBlank(level) && typeof level.fieldId === 'string'; })
                    .map(function(level) { return { fieldId : level.fieldId, type : getPanelChartType(level.type).id }; });
            }

            preference.chartSelectedOnly = (stored.chartSelectedOnly === true);

            if(!isBlank(stored.filterLevels) && typeof stored.filterLevels === 'object') {
                for(let fieldId of Object.keys(stored.filterLevels)) {
                    if(Array.isArray(stored.filterLevels[fieldId]) && (stored.filterLevels[fieldId].length > 0)) {
                        preference.filterLevels[fieldId] = stored.filterLevels[fieldId].map(String);
                    }
                }
            }

        }

    } catch(error) {}

    return preference;

}
function getViewControlPanelState(id) {

    return {
        groupLevels  : settings[id].grouping  ? settings[id].groupLevels  : [],
        sortLevels   : settings[id].sorting   ? settings[id].sortLevels   : [],
        filterLevels : settings[id].filtering ? settings[id].filterLevels : {},
        chartLevels  : settings[id].charts    ? settings[id].chartLevels  : undefined, // not stored when charts are not enabled, so standard charts can be added later
        chartSelectedOnly : (settings[id].charts && settings[id].multiSelect) ? settings[id].chartSelectedOnly : false
    };

}
function getViewControlPanelSignature(view) {

    return JSON.stringify([
        view.groupLevels,
        view.sortLevels.map(function(level) { return [level.fieldId, level.direction]; }),
        Object.keys(view.filterLevels).sort().map(function(fieldId) { return [fieldId, view.filterLevels[fieldId].slice().sort()]; }),
        (view.chartLevels || []).map(function(level) { return [level.fieldId, level.type]; }),
        view.chartSelectedOnly === true
    ]);

}
function saveViewControlPanelPreference(id) {

    let view = getViewControlPanelState(id);

    try {

        if(getViewControlPanelSignature(view) === getViewControlPanelSignature({ groupLevels : [], sortLevels : [], filterLevels : {}, chartLevels : getPanelStandardCharts(id), chartSelectedOnly : false })) {
            localStorage.removeItem(getPanelViewStorageKey(id));
        } else {
            localStorage.setItem(getPanelViewStorageKey(id), JSON.stringify(view));
        }

        localStorage.removeItem('plm-extensions.grouping:' + window.location.pathname + ':' + id);

    } catch(error) {
        console.log('Could not save view preferences', error);
    }

}
function isViewControlPanelPreferenceSaved(id) {

    return getViewControlPanelSignature(loadViewControlPanelPreference(id)) === getViewControlPanelSignature(getViewControlPanelState(id));

}


// Panel Controls : CHARTS --------------------------------------------------------------
// Lets users add charts of column data above a table panel (enabled per panel with setting
// 'charts'). A chart counts the rows per value of its column, takes all filters except its
// own into account, and highlights the values the column is currently filtered for.
// Clicking a chart element filters the table (shift+click adds to the current filters).
// When rows are grouped, bar and line charts are stacked by the first grouping level.
// Charts only support table layouts. Chart.js is loaded on demand when not present in the page.
// --------------------------------------------------------------------------------------
const PANEL_CHART_TYPES = [
    { id : 'bar'       , title : 'Bar chart'           , icon : 'icon-bar-chart'   , chartType : 'bar'     , axis : 'x' },
    { id : 'horizontal', title : 'Horizontal bar chart', icon : 'icon-bar-chart'   , chartType : 'bar'     , axis : 'y', rotate : true },
    { id : 'line'      , title : 'Line chart'          , icon : 'icon-line-chart'  , chartType : 'line'    , axis : 'x' },
    { id : 'pie'       , title : 'Pie chart'           , icon : 'icon-pie-chart'   , chartType : 'pie'     , round : true },
    { id : 'doughnut'  , title : 'Doughnut chart'      , icon : 'icon-donut-chart' , chartType : 'doughnut', round : true }
];
const PANEL_CHART_MAX_CATEGORIES = 20;
const PANEL_CHART_COLORS_FALLBACK = ['#CE6565', '#E0AF4B', '#E1E154', '#90D847', '#3BD23B', '#3BC580', '#3BBABA', '#689ED4', '#5178C8', '#9C6BCE', '#D467D4', '#CE5C95'];
let panelChartLibrary = null;

function getPanelChartPalette() {

    // Colors of the server settings (exports.colors.list), injected in the page as 'colors'
    if(typeof colors !== 'undefined' && !isBlank(colors) && Array.isArray(colors.list) && colors.list.length > 0) return colors.list;

    return PANEL_CHART_COLORS_FALLBACK;

}
function getPanelChartMainColor() {

    // Charts with a single series use the primary blue of the settings
    if(typeof colors !== 'undefined' && !isBlank(colors) && typeof colors.blue === 'string') return colors.blue;

    return getPanelChartPalette()[0];

}
function getPanelChartType(typeId) {

    const aliases = { column : 'bar', 'horizontal-bar' : 'horizontal', donut : 'doughnut' };

    typeId = String(typeId || '').toLowerCase();
    typeId = aliases[typeId] || typeId;

    return PANEL_CHART_TYPES.find(function(type) { return type.id === typeId; }) || PANEL_CHART_TYPES[0];

}
function getPanelStandardCharts(id) {

    // Charts predefined by admins with setting 'standardCharts' : [{ fieldId, type }]
    let list   = settings[id].standardCharts;
    let levels = [];

    if(!Array.isArray(list)) return levels;

    for(let entry of list) {
        if(isBlank(entry) || typeof entry.fieldId !== 'string' || entry.fieldId === '') continue;
        if(levels.some(function(level) { return level.fieldId === entry.fieldId; })) continue;
        levels.push({ fieldId : entry.fieldId, type : getPanelChartType(entry.type).id });
    }

    return levels;

}
function loadPanelChartLibrary() {

    if(typeof Chart !== 'undefined') return Promise.resolve(true);

    if(panelChartLibrary === null) {
        panelChartLibrary = new Promise(function(resolve) {
            $.ajax({ url : 'https://cdn.jsdelivr.net/npm/chart.js', dataType : 'script', cache : true })
                .done(function() { resolve(typeof Chart !== 'undefined'); })
                .fail(function() { panelChartLibrary = null; resolve(false); });
        });
    }

    return panelChartLibrary;

}
function togglePanelChart(id, fieldId) {

    if(settings[id].chartLevels.some(function(level) { return level.fieldId === fieldId; })) removePanelChart(id, fieldId);
    else addPanelChart(id, fieldId);

}
function addPanelChart(id, fieldId) {

    if(settings[id].chartLevels.some(function(level) { return level.fieldId === fieldId; })) return;

    settings[id].chartLevels.push({ fieldId : fieldId, type : 'bar' });

    updatePanelGroupingControls(id);

}
function removePanelChart(id, fieldId) {

    settings[id].chartLevels = settings[id].chartLevels.filter(function(level) { return level.fieldId !== fieldId; });

    updatePanelGroupingControls(id);

}
function movePanelChart(id, from, to) {

    let levels = settings[id].chartLevels;

    if(to < 0 || to >= levels.length || from === to) return;

    levels.splice(to, 0, levels.splice(from, 1)[0]);

    updatePanelGroupingControls(id);

}
function setPanelChartType(id, fieldId, typeId) {

    let level = settings[id].chartLevels.find(function(l) { return l.fieldId === fieldId; });

    if(isBlank(level)) return;

    level.type = getPanelChartType(typeId).id;

    updatePanelGroupingControls(id);

}
function setPanelChartsSelectedOnly(id, selectedOnly) {

    settings[id].chartSelectedOnly = selectedOnly;

    updatePanelGroupingControls(id);

}
function refreshPanelCharts(id) {

    if(isBlank(settings[id]) || !settings[id].charts) return;

    clearTimeout(settings[id].chartTimer);

    settings[id].chartTimer = setTimeout(function() { renderPanelCharts(id); }, 30);

}
function destroyPanelCharts(id, onlyDetached) {

    let instances = settings[id].chartInstances || {};

    for(let fieldId of Object.keys(instances)) {
        if(onlyDetached && document.body.contains(instances[fieldId].canvas)) continue;
        instances[fieldId].destroy();
        delete instances[fieldId];
    }

}
function renderPanelCharts(id) {

    if(isBlank(settings[id])) return;

    settings[id].chartInstances = settings[id].chartInstances || {};

    // Reloading a panel replaces its contents, so charts of the former canvases have to go
    destroyPanelCharts(id, true);

    let elemContent = $('#' + id + '-content');
    let elemTable   = $('#' + id + '-table');
    let elemStrip   = elemContent.children('.panel-charts');

    if(elemTable.length === 0 || elemTable.hasClass('rotated')) return;

    let columns = getPanelGroupingColumns(id);
    let levels  = settings[id].chartLevels.filter(function(level) {
        return columns.some(function(c) { return c.fieldId === level.fieldId && c.groupable; });
    });

    updatePanelChartIndicators(id);

    if(levels.length === 0) {
        destroyPanelCharts(id, false);
        elemStrip.remove();
        return;
    }

    if(elemStrip.length === 0) elemStrip = $('<div></div>').prependTo(elemContent).addClass('panel-charts');

    renderPanelChartsToolbar(id, elemStrip);

    // Remove cards of charts no longer defined, add missing cards and keep their order
    elemStrip.children('.panel-chart').each(function() {
        let fieldId = $(this).attr('data-field-id');
        if(!levels.some(function(level) { return level.fieldId === fieldId; })) {
            if(settings[id].chartInstances[fieldId]) { settings[id].chartInstances[fieldId].destroy(); delete settings[id].chartInstances[fieldId]; }
            $(this).remove();
        }
    });

    function getCard(level) {
        return elemStrip.children('.panel-chart').filter(function() { return $(this).attr('data-field-id') === level.fieldId; });
    }

    for(let level of levels) {

        let elemCard = getCard(level);

        if(elemCard.length === 0) elemCard = genPanelChartCard(id, level, columns);

        let elemAtPosition = elemStrip.children('.panel-chart').get(levels.indexOf(level));

        if(elemAtPosition !== elemCard.get(0)) {
            if(isBlank(elemAtPosition)) elemCard.appendTo(elemStrip); else elemCard.insertBefore(elemAtPosition);
        }

        elemCard.find('.panel-chart-type').each(function() {
            $(this).toggleClass('active', $(this).attr('data-type') === level.type);
        });

    }

    loadPanelChartLibrary().then(function(isLoaded) {

        for(let level of levels) {

            let elemCard = getCard(level);

            if(elemCard.length === 0) continue;

            if(isLoaded) drawPanelChart(id, level, columns, elemCard);
            else elemCard.addClass('empty').find('.panel-chart-message').html('Chart library could not be loaded');

        }

    });

}
function updatePanelChartIndicators(id) {

    $('#' + id + '-table').find('thead th.chartable').each(function() {

        let elemHeader = $(this);
        let hasChart   = settings[id].chartLevels.some(function(level) { return level.fieldId === elemHeader.attr('data-id'); });
        let elemIcon   = elemHeader.find('.panel-view-control-action-chart');

        elemIcon.toggleClass('active', hasChart);
        elemIcon.attr('title', hasChart ? 'Remove the chart of this column' : 'Add a chart of this column');

    });

}
function renderPanelChartsToolbar(id, elemStrip) {

    let elemToolbar = elemStrip.children('.panel-charts-toolbar');

    if(elemToolbar.length === 0) elemToolbar = $('<div></div>').prependTo(elemStrip).addClass('panel-charts-toolbar');

    elemToolbar.html('');

    let isSaved = isViewControlPanelPreferenceSaved(id);

    $('<div></div>').appendTo(elemToolbar)
        .addClass('button').addClass('icon').addClass('xs').addClass('icon-save')
        .toggleClass('disabled', isSaved)
        .attr('title', isSaved ? 'Charts and view are saved as your preference' : 'Save charts and view as your preference')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            if(isViewControlPanelPreferenceSaved(id)) return;
            saveViewControlPanelPreference(id);
            updatePanelGroupingControls(id);
        });

    if(settings[id].multiSelect) {

        $('<div></div>').appendTo(elemToolbar)
            .addClass('button').addClass('icon').addClass('xs').addClass('icon-filter-selected')
            .toggleClass('selected', settings[id].chartSelectedOnly)
            .attr('title', settings[id].chartSelectedOnly ? 'Charts show selected data only. Click to show all data' : 'Click to show selected data only')
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                setPanelChartsSelectedOnly(id, !settings[id].chartSelectedOnly);
            });

    }

    $('<div></div>').appendTo(elemToolbar)
        .addClass('button').addClass('icon').addClass('xs')
        .html('content_copy')
        .attr('title', 'Copy all charts to the clipboard as image')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            copyPanelChartsToClipboard(id, $(this));
        });

    if(Object.keys(settings[id].filterLevels || {}).length > 0) {

        $('<div></div>').appendTo(elemToolbar)
            .addClass('button').addClass('icon').addClass('xs')
            .html('filter_alt_off')
            .attr('title', 'Clear all filters')
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                clearPanelFilters(id);
            });

    }

}
function copyPanelChartsToClipboard(id, elemButton) {

    let elemStrip = $('#' + id + '-content').children('.panel-charts');
    let cards     = elemStrip.children('.panel-chart').toArray();

    if(cards.length === 0) return;

    if(!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        showErrorMessage('Copy not supported', 'Copying images requires a browser with clipboard support and a secure (https) connection');
        return;
    }

    // All charts are drawn side by side on one canvas, as shown in the panel
    const scale  = window.devicePixelRatio || 1;
    const margin = 8;
    const gap    = 8;
    let   width  = margin * 2 + gap * (cards.length - 1);
    let   height = margin * 2;

    for(let card of cards) { width += card.offsetWidth; height = Math.max(height, card.offsetHeight + margin * 2); }

    let canvas = document.createElement('canvas');
        canvas.width  = Math.round(width  * scale);
        canvas.height = Math.round(height * scale);

    let ctx = canvas.getContext('2d');

    ctx.scale(scale, scale);
    ctx.fillStyle = getPanelChartBackground(elemStrip);
    ctx.fillRect(0, 0, width, height);

    let x = margin;

    for(let card of cards) {

        let elemCard   = $(card);
        let cardRect   = card.getBoundingClientRect();
        let styles     = getComputedStyle(card);
        let elemTitle  = elemCard.find('.panel-chart-title').get(0);
        let titleStyle = getComputedStyle(elemTitle);
        let elemBody   = elemCard.find('.panel-chart-body').get(0);
        let bodyRect   = elemBody.getBoundingClientRect();
        let title      = elemTitle.textContent;
        let maxWidth   = card.offsetWidth - 20;

        ctx.fillStyle = styles.backgroundColor;
        ctx.beginPath();
        if(ctx.roundRect) ctx.roundRect(x, margin, card.offsetWidth, card.offsetHeight, 4); else ctx.rect(x, margin, card.offsetWidth, card.offsetHeight);
        ctx.fill();

        ctx.font         = 'bold ' + titleStyle.fontSize + ' ' + titleStyle.fontFamily;
        ctx.fillStyle    = titleStyle.color;
        ctx.textBaseline = 'middle';
        ctx.textAlign    = 'left';

        while(title.length > 1 && ctx.measureText(title).width > maxWidth) title = title.slice(0, -2) + '…';

        ctx.fillText(title, x + 10, margin + 6 + 13);

        let left = x + (bodyRect.left - cardRect.left);
        let top  = margin + (bodyRect.top - cardRect.top);

        if(elemCard.hasClass('empty')) {
            ctx.font      = titleStyle.fontSize + ' ' + titleStyle.fontFamily;
            ctx.textAlign = 'center';
            ctx.fillText(elemCard.find('.panel-chart-message').text(), left + bodyRect.width / 2, top + bodyRect.height / 2);
        } else {
            ctx.drawImage(elemCard.find('canvas').get(0), left, top, bodyRect.width, bodyRect.height);
        }

        x += card.offsetWidth + gap;

    }

    let blob = new Promise(function(resolve) { canvas.toBlob(resolve, 'image/png'); });

    navigator.clipboard.write([new ClipboardItem({ 'image/png' : blob })]).then(function() {
        elemButton.html('check');
        setTimeout(function() { elemButton.html('content_copy'); }, 1500);
    }).catch(function(error) {
        showErrorMessage('Could not copy charts', error.message || String(error));
    });

}
function getPanelChartBackground(elem) {

    let element = elem.get(0);

    while(element) {
        let color = getComputedStyle(element).backgroundColor;
        if(color && color !== 'transparent' && color !== 'rgba(0, 0, 0, 0)') return color;
        element = element.parentElement;
    }

    return '#ffffff';

}
function genPanelChartCard(id, level, columns) {

    let column   = columns.find(function(c) { return c.fieldId === level.fieldId; });
    let elemCard = $('<div></div>').addClass('panel-chart').attr('data-field-id', level.fieldId);
    let elemHead = $('<div></div>').appendTo(elemCard).addClass('panel-chart-header');

    $('<div></div>').appendTo(elemHead).addClass('panel-chart-title').text(column.title);

    let elemTypes = $('<div></div>').appendTo(elemHead).addClass('panel-chart-types');

    for(let type of PANEL_CHART_TYPES) {
        $('<div></div>').appendTo(elemTypes)
            .addClass('panel-chart-type').addClass('icon').addClass(type.icon)
            .toggleClass('rotate', type.rotate === true)
            .attr('data-type', type.id)
            .attr('title', type.title)
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                setPanelChartType(id, level.fieldId, type.id);
            });
    }

    $('<div></div>').appendTo(elemHead)
        .addClass('panel-chart-close').addClass('icon').addClass('icon-close')
        .attr('title', 'Remove this chart')
        .click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            removePanelChart(id, level.fieldId);
        });

    let elemBody = $('<div></div>').appendTo(elemCard).addClass('panel-chart-body');

    $('<canvas></canvas>').appendTo(elemBody);
    $('<div></div>').appendTo(elemBody).addClass('panel-chart-message');

    return elemCard;

}
function getPanelChartData(id, level, columns) {

    let column         = columns.find(function(c) { return c.fieldId === level.fieldId; });
    let type           = getPanelChartType(level.type);
    let selectedOnly   = settings[id].multiSelect && settings[id].chartSelectedOnly;
    let filterColumns  = [];
    let stackColumn    = null;
    let rows           = [];
    const collator     = new Intl.Collator(undefined, { numeric : true, sensitivity : 'base' });

    // Numbers of grouped rows are summed per group of the first grouping level (e.g. effort per priority), so the
    // categories of such a chart are the values of that grouping column and not those of the chart's own column
    let categoryColumn = column;

    if(column.numeric) {
        for(let fieldId of (settings[id].groupLevels || [])) {
            if(fieldId === level.fieldId) continue;
            let groupColumn = columns.find(function(c) { return c.fieldId === fieldId && c.groupable; });
            if(!isBlank(groupColumn)) { categoryColumn = groupColumn; break; }
        }
    }

    let isAggregate = (categoryColumn !== column);

    // All column filters except the one of the categories' column, so users can always widen it
    for(let fieldId of Object.keys(settings[id].filterLevels || {})) {
        if(fieldId === categoryColumn.fieldId) continue;
        let filterColumn = columns.find(function(c) { return c.fieldId === fieldId && c.groupable; });
        if(!isBlank(filterColumn)) filterColumns.push({ column : filterColumn, values : new Set(settings[id].filterLevels[fieldId]) });
    }

    // Rows are stacked by the first grouping level (bar and line charts only)
    if(!type.round && !isAggregate) {
        for(let fieldId of (settings[id].groupLevels || [])) {
            if(fieldId === level.fieldId) continue;
            stackColumn = columns.find(function(c) { return c.fieldId === fieldId && c.groupable; }) || null;
            if(stackColumn !== null) break;
        }
    }

    // Rows of collapsed tree nodes are hidden but part of the data
    let rowSelector = isPanelTree(id) ? 'tr.content-item' : 'tr.content-item:not(.hidden)';

    $('#' + id + '-tbody').children(rowSelector).each(function() {

        let elemRow = $(this);

        if(selectedOnly && !elemRow.hasClass('selected')) return;

        if(!elemRow.hasClass('new')) {
            let match = filterColumns.every(function(filter) {
                return filter.values.has(getPanelGroupCellValue(elemRow.children().eq(filter.column.index)));
            });
            if(!match) return;
        }

        let elemCell = elemRow.children().eq(column.index);
        let elemCat  = elemRow.children().eq(categoryColumn.index);
        let num      = column.numeric ? getPanelGroupCellNumber(elemCell) : null;

        if(column.numeric && num === null) return; // nothing to plot

        rows.push({
            value    : getPanelGroupCellValue(elemCat), // as used by column filters
            stackKey : (stackColumn === null) ? '' : getPanelGroupCellValue(elemRow.children().eq(stackColumn.index)),
            num      : num,
            weight   : column.numeric ? num : 1, // numbers are charted by their value, everything else by number of rows
            sort     : categoryColumn.numeric ? null : getPanelSortValue(elemCat, categoryColumn)
        });

    });

    // Every row gets assigned to a category (row.cat), numbers are charted by their value, not by their text
    let categories = (column.numeric && !isAggregate) ? getPanelChartNumericCategories(rows, type) : getPanelChartValueCategories(rows, categoryColumn, type, collator, isAggregate);

    // Series : a single one without grouping, otherwise one per value of the stack column
    let counts = categories.map(function() { return new Map(); }); // category -> Map(stack key -> row count)
    let series = [];

    for(let row of rows) counts[row.cat].set(row.stackKey, (counts[row.cat].get(row.stackKey) || 0) + row.weight);

    function countOf(index, keys) {
        let sum = keys.reduce(function(total, key) { return total + (counts[index].get(key) || 0); }, 0);
        return Math.round(sum * 1e9) / 1e9;
    }

    let valueLabel = column.numeric ? 'Sum of ' + column.title : 'Rows';

    if(stackColumn === null) {

        series.push({ label : valueLabel, data : categories.map(function(cat, index) { return countOf(index, ['']); }) });

    } else {

        let stackKeys = Array.from(new Set(rows.map(function(row) { return row.stackKey; }))).sort(function(a, b) {
            if(a === '' && b !== '') return  1;
            if(b === '' && a !== '') return -1;
            return collator.compare(a, b);
        });

        // Colors are never cycled, series beyond the palette are merged into 'Other'
        let keep = stackKeys.slice(0, (stackKeys.length > getPanelChartPalette().length) ? getPanelChartPalette().length - 1 : stackKeys.length);
        let rest = stackKeys.slice(keep.length);

        for(let key of keep) {
            series.push({ label : (key === '') ? '(empty)' : key, data : categories.map(function(cat, index) { return countOf(index, [key]); }) });
        }

        if(rest.length > 0) {
            series.push({ label : 'Other (' + rest.length + ')', other : true, data : categories.map(function(cat, index) { return countOf(index, rest); }) });
        }

    }

    return {
        column       : column,
        type         : type,
        categories   : categories,
        series       : series,
        stacked      : (stackColumn !== null),
        stackTitle   : (stackColumn === null) ? '' : stackColumn.title,
        filterFieldId : categoryColumn.fieldId,
        groupTitle   : isAggregate ? categoryColumn.title : '',
        count        : rows.length,
        valueLabel   : valueLabel,
        selectedOnly : selectedOnly
    };

}
function getPanelChartValueCategories(rows, column, type, collator, alphabetical) {

    // Text, date and other columns : one category per value. Dates are ordered naturally, everything else by frequency. Empty values last
    let totals   = new Map();
    let sortKeys = new Map();

    for(let row of rows) {
        totals.set(row.value, (totals.get(row.value) || 0) + 1);
        if(!sortKeys.has(row.value)) sortKeys.set(row.value, row.sort);
    }

    let isNatural = (column.type === 'date');
    let values    = Array.from(totals.keys());

    values.sort(function(a, b) {
        if(a === '' && b !== '') return  1;
        if(b === '' && a !== '') return -1;
        if(isNatural) {
            let keyA = sortKeys.get(a);
            let keyB = sortKeys.get(b);
            if(isBlank(keyA) && !isBlank(keyB)) return  1;
            if(isBlank(keyB) && !isBlank(keyA)) return -1;
            if(!isBlank(keyA) && !isBlank(keyB)) return collator.compare(String(keyA), String(keyB));
        } else if(!alphabetical && totals.get(a) !== totals.get(b)) {
            return totals.get(b) - totals.get(a);
        }
        return collator.compare(a, b);
    });

    // Too many values : the most frequent ones are kept, the others are merged into 'Other'
    let max        = type.round ? getPanelChartPalette().length : PANEL_CHART_MAX_CATEGORIES;
    let categories = [];
    let index      = new Map();

    function genCategory(value) { return { label : (value === '') ? '(empty)' : value, values : [value] }; }

    if(values.length > max) {
        let byCount = values.slice().sort(function(a, b) { return totals.get(b) - totals.get(a); });
        let keep    = new Set(byCount.slice(0, max - 1));
        let rest    = values.filter(function(v) { return !keep.has(v); });
        categories  = values.filter(function(v) { return keep.has(v); }).map(genCategory);
        categories.push({ label : 'Other (' + rest.length + ')', values : rest, other : true });
        categories.forEach(function(cat, i) { for(let v of cat.values) index.set(v, i); });
    } else {
        categories = values.map(genCategory);
        categories.forEach(function(cat, i) { index.set(cat.values[0], i); });
    }

    for(let row of rows) row.cat = index.get(row.value);

    return categories;

}
function getPanelChartNumericCategories(rows, type) {

    // Numeric columns : one category per number when there are only a few, otherwise ranges. Rows without a number are not charted
    let numbers  = Array.from(new Set(rows.filter(function(row) { return row.num !== null; }).map(function(row) { return row.num; })));
    let maxBins  = type.round ? getPanelChartPalette().length - 1 : 10;
    let sets     = [];
    let labels   = [];
    let toBin    = null;

    numbers.sort(function(a, b) { return a - b; });

    function format(number) { return (Math.round(number * 1e9) / 1e9).toLocaleString(undefined, { maximumFractionDigits : 6 }); }

    if(numbers.length <= maxBins) {

        let index = new Map();

        for(let row of rows) {
            if(row.num === null || index.has(row.num)) continue;
            index.set(row.num, 0); // label of a number is the text shown in the table, e.g. '40 hours'
            labels.push({ num : row.num, label : row.value });
        }

        labels.sort(function(a, b) { return a.num - b.num; });
        labels.forEach(function(entry, i) { index.set(entry.num, i); });

        toBin = function(num) { return index.get(num); };
        labels = labels.map(function(entry) { return entry.label; });

    } else {

        let min   = numbers[0];
        let max   = numbers[numbers.length - 1];
        let step  = 1;
        let start = 0;
        let count = 0;

        // Smallest 'round' step (1, 2, 2.5, 5 times a power of ten) that results in no more ranges than allowed
        search : for(let power = Math.floor(Math.log10((max - min) / maxBins)) - 1; power < 20; power++) {
            for(let factor of [1, 2, 2.5, 5]) {
                step  = factor * Math.pow(10, power);
                start = Math.floor(min / step) * step;
                count = Math.floor((max - start) / step + 1e-9) + 1;
                if(count <= maxBins) break search;
            }
        }

        toBin = function(num) { return Math.min(count - 1, Math.floor((num - start) / step + 1e-9)); };

        for(let i = 0; i < count; i++) labels.push(format(start + i * step) + '–' + format(start + (i + 1) * step));

    }

    let categories = labels.map(function(label) { return { label : label, values : [] }; });

    for(let row of rows) {
        row.cat = toBin(row.num);
        if(!categories[row.cat].values.includes(row.value)) categories[row.cat].values.push(row.value);
    }

    return categories;

}
function drawPanelChart(id, level, columns, elemCard) {

    let data       = getPanelChartData(id, level, columns);
    let type       = data.type;
    let elemBody   = elemCard.children('.panel-chart-body');
    let canvas     = elemBody.children('canvas').get(0);
    let instances  = settings[id].chartInstances;
    let isDark     = $('body').hasClass('dark-theme') || $('body').hasClass('black-theme');
    let palette    = getPanelChartPalette();
    let mainColor  = getPanelChartMainColor();
    let styles     = getComputedStyle(elemBody.get(0));
    let surface    = styles.backgroundColor;
    let textColor  = styles.color;
    let gridColor  = 'rgba(128, 128, 128, 0.25)';
    let otherColor = isDark ? '#8c8c88' : '#9a9a95';
    let active     = settings[id].filterLevels[data.filterFieldId];
    let activeSet  = isBlank(active) ? null : new Set(active);
    let isRound    = (type.round === true);
    let isNew      = !instances[level.fieldId];

    elemCard.toggleClass('empty', data.count === 0);
    elemCard.find('.panel-chart-message').html(data.selectedOnly ? 'No rows selected' : 'No data');
    elemCard.find('.panel-chart-title').text(data.column.title + (data.groupTitle ? ' by ' + data.groupTitle : '')).attr('title',
        data.column.title + ' : ' + data.count + ' row' + ((data.count === 1) ? '' : 's') + (data.stacked ? ', stacked by ' + data.stackTitle : '') + (data.groupTitle ? ', by ' + data.groupTitle : '') + (data.selectedOnly ? ', selected only' : ''));

    // Values the column is filtered for stay solid, the others are dimmed
    let isActive = data.categories.map(function(cat) {
        return (activeSet === null) || cat.values.some(function(v) { return activeSet.has(v); });
    });

    function seriesColor(seriesIndex) {
        if(data.series[seriesIndex].other) return otherColor;
        return (data.series.length === 1) ? mainColor : palette[seriesIndex % palette.length];
    }

    function color(seriesIndex, categoryIndex) {
        let base = isRound ? ((data.categories[categoryIndex].other) ? otherColor : palette[categoryIndex % palette.length])
                           : seriesColor(seriesIndex);
        return isActive[categoryIndex] ? base : base + '4d';
    }

    let datasets = data.series.map(function(series, seriesIndex) {

        let colors = data.categories.map(function(cat, categoryIndex) { return color(seriesIndex, categoryIndex); });
        let solid  = seriesColor(seriesIndex);

        if(isRound) return { label : data.valueLabel, data : series.data, backgroundColor : colors, borderColor : surface, borderWidth : 2 };

        if(type.chartType === 'line') {
            return {
                label : series.label, data : series.data, borderColor : solid, borderWidth : 2, tension : 0,
                backgroundColor : colors, pointBackgroundColor : colors, pointBorderColor : surface,
                pointBorderWidth : 2, pointRadius : 4, pointHoverRadius : 5, pointHitRadius : 10
            };
        }

        return {
            label : series.label, data : series.data, backgroundColor : colors,
            borderColor : surface, borderWidth : data.stacked ? 2 : 0, borderRadius : 4, borderSkipped : false,
            maxBarThickness : 28
        };

    });

    let axis = (type.axis === 'y') ? 'y' : 'x';
    let tick = { color : textColor, font : { size : 11 } };

    let categoryScale = {
        stacked : data.stacked,
        grid    : { display : false },
        ticks   : Object.assign({}, tick, { autoSkip : true, maxRotation : 45, callback : function(value) {
            let label = this.getLabelForValue(value);
            return (label.length > 14) ? label.slice(0, 13) + '…' : label;
        } })
    };

    let valueScale = {
        stacked     : data.stacked,
        beginAtZero : true,
        grid        : { color : gridColor },
        border      : { display : false },
        ticks       : Object.assign({}, tick, data.column.numeric ? {} : { precision : 0 })
    };

    let options = {
        responsive          : true,
        maintainAspectRatio : false,
        indexAxis           : axis,
        animation           : { duration : isNew ? 400 : 200 },
        interaction         : { mode : 'nearest', intersect : true },
        onClick : function(event, elements) {
            if(elements.length === 0) return;
            filterPanelByChart(id, data.filterFieldId, data.categories[elements[0].index].values, !!(event.native && event.native.shiftKey));
        },
        onHover : function(event, elements) {
            if(event.native) event.native.target.style.cursor = (elements.length > 0) ? 'pointer' : 'default';
        },
        plugins : {
            legend  : {
                display  : isRound || (datasets.length > 1),
                position : isRound ? 'right' : 'bottom',
                labels   : { boxWidth : 10, boxHeight : 10, color : textColor, font : { size : 11 } }
            },
            tooltip : { }
        }
    };

    if(isRound) {

        // Slices are the categories, so the legend lists those (clicking them does not hide slices)
        options.plugins.legend.onClick = function() {};
        options.plugins.legend.labels.generateLabels = function() {
            return data.categories.map(function(cat, index) {
                return { text : (cat.label.length > 16) ? cat.label.slice(0, 15) + '…' : cat.label, fillStyle : color(0, index), strokeStyle : 'transparent', fontColor : textColor, index : index };
            });
        };
        options.plugins.tooltip.callbacks = { title : function(items) { return data.categories[items[0].dataIndex].label; } };

    } else {

        options.scales = {};
        options.scales[axis] = categoryScale;
        options.scales[(axis === 'x') ? 'y' : 'x'] = valueScale;

    }

    // Charts whose data did not change stay as they are, e.g. when another chart is added or removed
    let signature = [type.id, data.stacked, datasets.length > 1].join('|');
    let hash      = JSON.stringify([signature, isDark, data.categories.map(function(cat) { return cat.label; }),
                                    datasets.map(function(d) { return [d.label, d.data, d.backgroundColor]; })]);
    let instance  = instances[level.fieldId];

    if(instance && instance.panelHash === hash) return;

    // Update in place when the kind of chart did not change, otherwise draw it again

    if(instance && instance.panelSignature === signature) {
        instance.data.labels   = data.categories.map(function(cat) { return cat.label; });
        instance.data.datasets = datasets;
        instance.options       = options;
        instance.panelHash     = hash;
        instance.update();
        return;
    }

    if(instance) instance.destroy();

    instance = new Chart(canvas, {
        type    : type.chartType,
        data    : { labels : data.categories.map(function(cat) { return cat.label; }), datasets : datasets },
        options : options
    });

    instance.panelSignature  = signature;
    instance.panelHash       = hash;
    instances[level.fieldId] = instance;

}
function filterPanelByChart(id, fieldId, values, isShift) {

    let levels  = settings[id].filterLevels;
    let current = levels[fieldId];

    if(isShift) { // add to the current filters, clicking an active value again takes it out

        if(isBlank(current)) {
            levels[fieldId] = values.slice();
        } else if(values.every(function(v) { return current.includes(v); })) {
            let rest = current.filter(function(v) { return !values.includes(v); });
            if(rest.length === 0) delete levels[fieldId]; else levels[fieldId] = rest;
        } else {
            levels[fieldId] = current.concat(values.filter(function(v) { return !current.includes(v); }));
        }

    } else { // replace the current filters, clicking the only active value again clears them

        let isOnly = (Object.keys(levels).length === 1) && !isBlank(current) && (current.length === values.length) && values.every(function(v) { return current.includes(v); });

        settings[id].filterLevels = isOnly ? {} : { [fieldId] : values.slice() };

    }

    applyPanelGrouping(id);

}


// Pagination : Load next page
function panelPaginationLoadNext(panelSettings) {

    panelSettings.page++;
    panelSettings.offset += Number(panelSettings.limit);
    panelSettings.mode = 'next';

    if(typeof panelSettings['next'] === 'undefined') panelSettings.load(); else panelSettings.next();

}


// Panel Content Items Selection
function clickSelectAllCheckbox(e, elemCheckbox) {

    e.preventDefault();
    e.stopPropagation();

    let elemTop = elemCheckbox.closest('.panel-top');
    let id      = elemTop.attr('id');

    elemCheckbox.toggleClass('icon-check-box').toggleClass('icon-check-box-checked');

    if(elemCheckbox.hasClass('icon-check-box-checked')) {
        elemTop.find('.content-item').addClass('checked').addClass('selected');
    } else {
        elemTop.find('.content-item').removeClass('checked').removeClass('selected');
        treeResetPath(id);
    }

    togglePanelToolbarActions(id);
    updatePanelCalculations(id);
    
    clickSelectAllCheckboxDone(e, elemCheckbox);

}
function clickSelectAllCheckboxDone(e, elemCheckbox) {}
function clickContentItemCheckbox(e, elemCheckbox) {

    e.preventDefault();
    e.stopPropagation();

    let elemContentItem = elemCheckbox.closest('.content-item');
    let elemTop         = elemCheckbox.closest('.panel-top');
    let elemLast        = elemContentItem.siblings('.last');
    let id              = elemTop.attr('id');
    let indexLast       = -1;
    let indexItem       = elemContentItem.index();

    if(elemContentItem.length === 0) return;

    if(e.shiftKey) {
        if(elemLast.length > 0) {
            indexLast = elemLast.index();
        }
    }    

    elemTop.find('.last').removeClass('last');

    elemContentItem.toggleClass('checked').addClass('last');

    const isChecked      = elemContentItem.hasClass('checked');
    const hasChildren    = elemContentItem.hasClass('node');
    const selectChildren = settings[id].parentSelectsChildren;

    if(indexLast < 0) {

        if(isChecked) elemContentItem.addClass('selected'); else elemContentItem.removeClass('selected');

    } else {

        let min = (indexLast <= indexItem) ? indexLast : indexItem;
        let max = (indexLast >= indexItem) ? indexLast : indexItem;

        for(min; min < max; min++) {
            let elemItem = elemTop.find('.content-item').eq(min);
            if(isChecked) elemItem.addClass('checked').addClass('selected');
            else elemItem.removeClass('checked').removeClass('selected');
        }

    }

    if(hasChildren) {
        if(selectChildren !== 'No') {
            let children = treeGetItemChildren(elemContentItem, (selectChildren === 'Next Level'));
            for(let child of children) {
                if(isChecked) child.addClass('checked').addClass('selected');
                 else child.removeClass('checked').removeClass('selected');
            }
        }
    }

    resetSelectAllCheckBox(id);
    togglePanelToolbarActions(id);
    updatePanelCalculations(id);
    selectInViewer(id);

    clickContentItemCheckboxDone(e, elemCheckbox);

}
function clickContentItemCheckboxDone(e, elemCheckbox) {}
function resetSelectAllCheckBox(id) {

    let elemTop   = $('#' + id);
    let elemCheck = elemTop.find('th.content-item-check-box');
    let elemChild = elemCheck.children('.icon-check-box-checked');

    if(elemChild.length > 0) elemChild.removeClass('icon-check-box-checked').addClass('icon-check-box');

}
function clickContentItem(e, elemClicked) {

    e.preventDefault();
    
   let elemTarget = $(e.target);

    if(elemTarget.is('input')) {
        if(elemClicked.hasClass('selected')) return;
    }

    if(elemClicked.hasClass('checked')) elemClicked.addClass('selected'); else elemClicked.toggleClass('selected');
    
    let isSelected = elemClicked.hasClass('selected');
    let elemTop    = elemClicked.closest('.panel-top');
    let id         = elemTop.attr('id');

    elemTop.find('.content-item').each(function() {
        $(this).removeClass('last');
        if(!$(this).hasClass('checked')) {
            $(this).removeClass('selected');
        }
    });

    if(isSelected) elemClicked.addClass('selected').addClass('last');

    togglePanelToolbarActions(id);
    updatePanelCalculations(id);
    treeUpdatePath(elemClicked);
    selectInViewer(id);
    
    clickContentItemDone(e, elemClicked);
    
    if(settings[id].hasOwnProperty('onClickItem')) {
        if(settings[id].onClickItem !== null) {
            settings[id].onClickItem(elemClicked);
        }
    }

}
function clickContentItemDone(e, elemClicked) {}


// Expand Content Item
function clickContentItemExpand(e, elemExpand) {

    e.preventDefault();
    e.stopPropagation();

    const elemItem  = elemExpand.closest('.content-item');
    const elemIcon  = elemExpand.find('.icon');
    const elemNext  = elemItem.next();
    const elemPanel = elemItem.closest('.panel-top');
    const link      = elemItem.attr('data-link');
    const id        = elemPanel.attr('id');

    elemIcon.toggleClass('icon-right').toggleClass('icon-toggle-expand');

    const isExpanded = elemIcon.hasClass('icon-toggle-expand');
    const newExpand  = !elemNext.hasClass('expanded-contents-row');
    const countCells = elemItem.children('td').length;
    const idExpand   = 'expand-' + elemItem.index();

    if(isExpanded) {

        if(newExpand) {

            const elemExpandRow = $('<tr></tr>').insertAfter(elemItem)
                .addClass('expanded-contents-row');
            
            const elemExpandCell = $('<td></td>').appendTo(elemExpandRow)
                .addClass('expanded-contents-cell')
                .attr('colspan', countCells);

            $('<div></div>').appendTo(elemExpandCell)
                .addClass('expanded-contents-container')
                .attr('id', idExpand);

            const expandSettings = settings[id].expandSettings || {};

            const params = {
                ...expandSettings,
                id: idExpand
            };
            
            switch(settings[id].expandContents) {

                case 'attachments'  : insertAttachments(link, params);  break;
                case 'grid'         : insertGrid(link, params);         break;
                case 'managed-items': insertManagedItems(link, params); break;

            }

        } else elemNext.removeClass('hidden');

    } else if(!newExpand) elemNext.addClass('hidden');

}


// Panel Drag & Drop placeholders
function onDragStart(e) {

    $('.dragged'   ).removeClass('dragged'   );
    $('.drag-hover').removeClass('drag-hover');

    const elemDragged = $(e.target);

    elemDragged.addClass('dragged');

    if(elemDragged.hasClass('node')) {
        if(!elemDragged.hasClass('collapsed')) {
            elemDragged.find('.tree-nav').first().click();
        }
    }

}
function onDragEnd  (e) {

    $('.drag-hover').removeClass('drag-hover'); 

}
function onDragEnter(e) {

    e.preventDefault();
    e.stopPropagation();

    $(e.target).addClass('drag-hover');

}
function onDragOver (e) {

    e.preventDefault();
    e.stopPropagation();

    const elemTarget = $(e.target).closest('.content-item');

    elemTarget.addClass('drag-hover');

}
function onDragLeave(e) { 

    $('.drag-hover').removeClass('drag-hover'); 

}
function onDrop(e) {

    e.preventDefault();
    e.stopPropagation();

    const elemTarget  = $(e.target).closest('.content-item');
    const elemDragged = $('.dragged').first().closest('.content-item');
    const isTreeItem  = elemTarget.hasClass('tree-item');

    if(isTreeItem) {

        const id          = elemTarget.closest('.panel-top').attr('id');
        const isTreeNode  = elemTarget.hasClass('node');
        const levelTarget = (isTreeNode) ? Number(elemTarget.attr('data-level')) + 1 : elemTarget.attr('data-level');
        const levelBase   = elemDragged.attr('data-level');
        const levelDiff   = levelTarget - levelBase;
        const prevParent  = treeGetItemParent(elemDragged);
        
        let listFamily = treeGetItemChildren(elemDragged);
        let elemParent = $(e.target).closest('.tree-item');

        listFamily.unshift(elemDragged);

        for(let elemFamily of listFamily) {

            const levelNew = Number(elemFamily.attr('data-level')) + levelDiff;

            elemFamily.attr('data-level', levelNew);
            elemFamily.insertAfter(elemParent);

            if(prevParent !== null) treeToggleItemNodeClass(prevParent);

            treeSetItemLevelClass(elemFamily, levelNew);

            elemParent = elemFamily;

        }
    
        treeUpdateNumbersAndLevels(id);
        if(isTreeNode) {
            treeSetItemChanged(elemTarget);
        } else {
            let newParent = treeGetItemParent(elemTarget);
            if(newParent !== null) treeSetItemChanged(newParent);
        }

    }

    $('.dragged'   ).removeClass('dragged'   );
    $('.drag-hover').removeClass('drag-hover');

}



// TODO : REMOVE
// function updateListCalculations(id) {

//     let elemTop         = $('#' + id);
//     let totals          = elemTop.find('.list-total');
//     let ranges          = elemTop.find('.list-range');
//     let countTotal      = elemTop.find('.content-item').length;
//     let countSelected   = elemTop.find('.content-item.selected').length;
//     let countVisible    = elemTop.find('.content-item:visible').length;
//     let countChanged    = elemTop.find('.content-item.changed').length;

//     totals.each(function() {
        
//         let elemCellTotal   = $(this);
//         let index           = elemCellTotal.index();
//         let total           = 0;

//         $('.content-item:visible').each(function() {
//             if((countSelected === 0) || ($(this).hasClass('selected'))) {
//                 let value    = null;
//                 let elemCell = $(this).children().eq(index);
//                 if(elemCell.hasClass('content-item-quantity')) {
//                     value = Number(elemCell.html());
//                 } else {
//                     let fieldData = getFieldValue(elemCell);
//                     if(!isBlank(fieldData.value)) {
//                         value = Number(fieldData.value);
//                     }
//                 }
//                 if(value !== null) total += value;
//             }
//         })

//         elemCellTotal.html(total);

//     });

//     ranges.each(function() {
        
//         let elemCellRange   = $(this);
//         let index           = elemCellRange.index();
//         let min             = '';
//         let max             = '';

//         $('.content-item:visible').each(function() {
//             if((countSelected === 0) || ($(this).hasClass('selected'))) {
//                 let value    = null;
//                 let elemCell = $(this).children().eq(index);
//                 if(elemCell.hasClass('content-item-quantity')) {
//                     value = Number(elemCell.html());
//                 } else {
//                     let fieldData = getFieldValue(elemCell);
//                     if(!isBlank(fieldData.value)) {
//                         value = Number(fieldData.value);
//                     }
//                 }
//                 if(value !== null) {
//                     if(min === '') min = value
//                     else if(value < min) min = value;
//                     if(max === '') max = value;
//                     else if(value > max) max = value;
//                 }
//             }
//         })

//         elemCellRange.html(min + ' - ' + max);

//     });

//     let elemCounterTotal    = $('#' + id + '-content-counter-total');
//     let elemCounterFiltered = $('#' + id + '-content-counter-filtered');
//     let elemCounterSelected = $('#' + id + '-content-counter-selected');
//     let elemCounterChanged  = $('#' + id + '-content-counter-changed');

//     elemCounterTotal.html(countTotal + ' rows in total');

//     if(countTotal !== countVisible) {
//         elemCounterFiltered.html(countVisible + ' rows shown').addClass('not-empty');
//     } else { elemCounterFiltered.html('').removeClass('not-empty'); } 

//     if(countSelected > 0) {
//         elemCounterSelected.html(countSelected + ' rows selected').addClass('not-empty');
//     } else { elemCounterSelected.html('').removeClass('not-empty'); } 

//     if(countChanged > 0) {
//         elemCounterChanged.html(countChanged + ' rows changed').addClass('not-empty');
//     } else { elemCounterChanged.html('').removeClass('not-empty'); } 

// }




function changedListValue(elemControl) {

    let elemTop = elemControl.closest('.panel-top');
    let id      = elemTop.attr('id');
    let index   = elemControl.parent().index();
    let value   = elemControl.val();

    $(id + '-save').show();

    elemControl.parent().addClass('changed');
    elemControl.closest('tr').addClass('changed');

    $('#' + id + '-save').show();

    $('.content-item.selected').each(function() {
        $(this).addClass('changed');
        $(this).children().eq(index).addClass('changed');
        $(this).children().eq(index).children().first().val(value);
    });

    updatePanelCalculations(id);

}



// Filter list or tiles while typing
function filterTiles(idFilter, idTiles) {

    let filter = $('#' + idFilter).val().toUpperCase();

    if(filter === '') {

        $('#' + idTiles).children().show();
        
    } else {
        
        $('#' + idTiles).children().each(function ()  {
            
            let content  = $(this).find('.tile-title').html();
                content += $(this).find('.tile-subtitle').html(); 
            
            $(this).find('.tile-data').children().each(function() {
                content += $(this).html();  
            })
                        
            content = content.toUpperCase();
            
            let hide = (content.indexOf(filter) >= 0) ? false : true;
            
            if(hide) $(this).hide();
            else     $(this).show();
            
        });

    }

}
function filterList(value, elemList) {

    elemList.children().each(function() {

        let text = $(this).html().toLowerCase();

        if(text.indexOf(value) > -1) $(this).show();
        else $(this).hide();

    });

}



// Save Dialogs with progress bars
function resetSaveActions() {

    let index = 1;

    for(let key of Object.keys(saveActions)) {
        $('.' + saveActions[key].className).removeClass(saveActions[key].className);
        saveActions[key].index = index++;
        saveActions[key].count = 0;
    }

}
function setSaveActions(id) {

    const isTree      = $('#' + id).hasClass('tree');
    const saveActions = settings[id].saveActions;

    let index = 1;

    for(let key of Object.keys(saveActions)) {
        $('.' + saveActions[key].className).removeClass(saveActions[key].className);
        saveActions[key].index = index++;
        saveActions[key].count = 0;
    }    

    if(isTree) {

        $('#' + id + ' .content-item').each(function() {

            const elemItem      = $(this);
            const link          = elemItem.attr('data-link');
            const linkPLMParent = elemItem.attr('data-parent');
            const number        = elemItem.attr('data-number');
            const position      = elemItem.attr('data-position');
            // const elemTitle     = elemItem.find('.content-item-title');
            const elemParent    = treeGetItemParent(elemItem);
            const linkDOMParent = (elemParent !== null) ? elemParent.attr('data-link') : settings[id].link;

            console.log('--');
            
            if(elemItem.hasClass('deleted')) {

                if(link === '') {
                    const id = $(this).attr('data-id');
                    $('.id-' + id).remove();
                } else elemItem.addClass(saveActions.remove.className);

            } else {

                // if(elemTitle.val() === '') { 
                    // elemTitle.addClass('missing');
                // }

                if(link === '') {

                    elemItem.addClass(saveActions.create.className);
                    elemItem.addClass(saveActions.link.className);

                } else {
                    if(elemItem.find('.changed').length > 0) {
                        elemItem.addClass(saveActions.edit.className);
                    }
                    if(elemItem.attr('data-edgeid') === '') {
                        console.log('-1');
                        elemItem.addClass(saveActions.link.className);
                    } else if(isBlank(linkPLMParent)) {
                        console.log('-2');
                        elemItem.addClass(saveActions.link.className);
                    } else if(linkPLMParent !== linkDOMParent) {
                        console.log('-3');
                        elemItem.addClass(saveActions.link.className);
                    } else if(number !== position) {
                        console.log('-4');
                        elemItem.addClass(saveActions.link.className);
                    }
                }

            }

        });   

    }

}
function showSaveDialog(saveActions) {

    let elemDialog = $('#dialog-saving');

    if(elemDialog.length === 0) {

        elemDialog = $('<div></div>').appendTo($('body'))
            .addClass('dialog')
            .attr('id', 'dialog-saving');

    }

    elemDialog.html('');

    $('<div></div>').appendTo(elemDialog)
        .addClass('dialog-header')    
        .html('Saving Changes');

    let elemContent = $('<div></div>').appendTo(elemDialog)
        .addClass('dialog-content');

    let elemFooter = $('<div></div>').appendTo(elemDialog)
        .addClass('dialog-footer');

    $('<div></div>').appendTo(elemFooter)
        .addClass('button')
        .addClass('default')
        // .addClass('disabled')
        .addClass('confirm-save')
        .css('float', 'unset')
        .css('margin', 'auto')
        .css('width', '50%')
        .attr('id', 'confirm-save')
        .html('Close')
        .click(function() {
            if($(this).hasClass('disabled')) return;
            else {
                $('#overlay').hide();
                $(this).closest('.dialog').hide();
            }
        });

    for(let key of Object.keys(saveActions)) {     
        
        let saveAction = saveActions[key];

        let elemStep = $('<div></div>').appendTo(elemContent)
            .addClass('step')
            .attr('id', 'step-1' + saveAction.index);

        $('<div></div>').appendTo(elemStep)
            .addClass('step-label')
            .attr('id', 'step-label-' + saveAction.index)
            .html(saveAction.label);

        let elemStepProgress = $('<div></div>').appendTo(elemStep)
            .addClass('step-progress');
        
        $('<div></div>').appendTo(elemStepProgress)
            .addClass('step-bar')
            .attr('id', 'step-bar-' + saveAction.index)
        
        $('<div></div>').appendTo(elemStep)
            .addClass('step-counter')
            .attr('id', 'step-counter-' + saveAction.index);

    }

    $('.step-bar').addClass('transition-stopper')
    $('.step-bar').css('width', '0%');
    // $('#overlay').show();
    elemDialog.find('.confirm-save').addClass('disabled').removeClass('default');
    elemDialog.find('.in-work').removeClass('in-work');
    $('#step-1').addClass('in-work');
    $('.step-bar').removeClass('transition-stopper');

    for(let key of Object.keys(saveActions)) {
        saveActions[key].count = $('.' + saveActions[key].className).length;
        $('#step-counter-' + saveActions[key].index).html('0 of ' + saveActions[key].count);
        $('#step-label-'   + saveActions[key].index).html(saveActions[key].label);
    }

    elemDialog.show();

}
function updateSaveProgressBar(action) {

    let pending  = $(action.selector + '.' + action.className);
    let progress = (action.count - pending.length) * 100 / action.count;

    $('#step-bar-'     + action.index).css('width', progress + '%');
    $('#step-counter-' + action.index).html((action.count - pending.length) + ' of ' + action.count);

    if(pending.length === 0) {

        let elemStep = $('#step-bar-' + action.index).closest('.step');

        $('#step-bar-' + action.index).css('width', '100%');
        elemStep.removeClass('in-work');
        elemStep.next().addClass('in-work');
        $('#step-counter-' + action.index).html(action.count + ' of ' + action.count);

    }

    return pending;

}
function storeNewItemLinks(action, elements, responses) {

    let index = 0;

    for(let element of elements) {
        
        let link = responses[index++].data.split('.autodeskplm360.net')[1];
        
        element.attr('data-link', link);
        element.removeClass(action.className);

    }

}
function storeNewBOMEdgeId(action, elements, responses) {

    let index = 0;

    for(let element of elements) {

        let response = responses[index++];

        if(response.url === '/bom-add') {

            const edgeId = response.data.split('/bom-items/')[1];
            
            element.attr('data-parent', response.params.linkParent);
            element.attr('data-edgeid', edgeId);

        }
        
        element.removeClass(action.className);    

    }

}
function endSaveProcessing() {

    let elemDialog = $('#dialog-saving');

    elemDialog.find('.confirm-save').removeClass('disabled').addClass('default');
    elemDialog.find('.in-work').removeClass('in-work');    

}




// Tableau Management
function setTableau(wsId, name, columns, filters) {

    $.get('/plm/tableaus', { wsId : wsId }, function(response) {

        let exists = false;

        let params = {
            wsId    : wsId,
            name    : name,
            columns : columns,
            filters : filters
        }

        for(let tableau of response.data) {
            if(tableau.title === name) {
                params.link = tableau.link;
                exists      = true;
                continue;
            }
        }

        if(exists) {
            $.post('/plm/tableau-update', params, function(response) {
                return params.link;
            });
        } else {
            $.post('/plm/tableau-add', params, function(response) {
                return response.data;
            });
        }

    });

}



// Clone single item using standard application features
function cloneItem(link, options, fieldsToReset, callback) {

    if(isBlank(fieldsToReset)) fieldsToReset = [];

    let params = {
        link     : link,
        options  : ['ITEM_DETAILS'],
        sections : []
    }

    if(options.indexOf('bom'        ) > -1) params.options.push('BOM_LIST');
    if(options.indexOf('grid'       ) > -1) params.options.push('PART_GRID');
    if(options.indexOf('attachments') > -1) params.options.push('PART_ATTACHMENTS');


    $.get('/plm/details', { link : link }, function(response) {

        for(let section of response.data.sections) {

            let linkBase    = section.link.split('/items/')[0];
            let linkSection = linkBase + section.link.split('/views/1')[1];

            let sect = {
                'link'   : linkSection,
                'fields' : []
            }

            if(section.hasOwnProperty('classificationId')) sect.classificationId = section.classificationId;

            for(let field of section.fields) {

                let fieldId = field.__self__.split('/')[10];

                if(fieldsToReset.includes(fieldId)) field.value = '';

                sect.fields.push({
                    fieldId         : fieldId,
                    fieldMetadata   : null,
                    title           : field.title,
                    typeId          : Number(field.type.link.split('/')[4]),
                    value           : field.value
                });

            }
            params.sections.push(sect);

        }

        $.post('/plm/clone', params, function(response) {
            console.log(response);
            callback(response);
        });

    });

}


// Clone multiple items using standard application features
function cloneItems(links, options, fieldsToReset, callback) {

    if(isBlank(fieldsToReset)) fieldsToReset = [];

    let reqDetails   = [];
    let cloneOptions = ['ITEM_DETAILS'];

    if(options.indexOf('bom'        ) > -1) cloneOptions.push('BOM_LIST');
    if(options.indexOf('grid'       ) > -1) cloneOptions.push('PART_GRID');
    if(options.indexOf('attachments') > -1) cloneOptions.push('PART_ATTACHMENTS');

    for(let link of links) reqDetails.push($.get('/plm/details', { link : link }));

    Promise.all(reqDetails).then(function(responses) {

        let reqClones    = [];
        
        for(let response of responses) {

            let params = {
                link     : response.params.link,
                options  : cloneOptions,
                sections : []
            }

            for(let section of response.data.sections) {

                let linkBase    = section.link.split('/items/')[0];
                let linkSection = linkBase + section.link.split('/views/1')[1];

                let sect = {
                    'link'   : linkSection,
                    'fields' : []
                }

                if(section.hasOwnProperty('classificationId')) sect.classificationId = section.classificationId;

                for(let field of section.fields) {

                    let fieldId = field.__self__.split('/')[10];

                    if(fieldsToReset.includes(fieldId)) field.value = '';

                    sect.fields.push({
                        fieldId         : fieldId,
                        fieldMetadata   : null,
                        title           : field.title,
                        typeId          : Number(field.type.link.split('/')[4]),
                        value           : field.value
                    });

                }
                
                params.sections.push(sect);

            }

            reqClones.push($.post('/plm/clone', params));



        }

        Promise.all(reqClones).then(function(responses) {
            console.log(responses);
            callback(responses);
        });

    });

}


// Replace multiple BOM entries with list of new items while keeping link attributes
function replaceBOMItems(link, itemsPrev, itemsNext, callback) {

    console.log(' >> replaceBOMItems START ');
    console.log(link);
    console.log(itemsPrev);
    console.log(itemsNext);
    console.log(' replaceBOMItems CONTINUE ');

    let dataReplacements = [];
    let index            = 0;

    for(let itemPrev of itemsPrev) {

        let idPrev = itemPrev.split('/').pop();
        let idNext = itemsNext[index].split('/').pop();

        dataReplacements.push({
            linkPrev    : itemPrev,
            linkNext    : itemsNext[index++],
            idPrev      : idPrev,
            idNext      : idNext,
            edgeIdPrev  : '',
            quantity    : 1,
            number      : 1
        });

    }

    // Get current parent item BOM
    $.get('/plm/bom', { link : link, depth : 1 }, function(response) {

        let reqEdgesDetails = [];

        console.log(response);

        for(let edge of response.data.edges) {

            let idChild = edge.child.split('.').pop();

            for(let dataReplacement of dataReplacements) {

                // let idOld = itemOld.split('/').pop();

                if(idChild === dataReplacement.idPrev) {

                    reqEdgesDetails.push($.get('/plm/bom-edge', { edgeLink : edge.edgeLink }));
                    break;

                }

            }

        }

        console.log(reqEdgesDetails.length);

        Promise.all(reqEdgesDetails).then(function(responses) {

            console.log(responses);
            let dataEdges       = responses;
            let reqBOMRemovals  = [];
            let indexBOMRemoval = 0;

            for(let response of responses) {


                console.log(response);

                dataReplacements[indexBOMRemoval].quantity = response.data.quantity;
                dataReplacements[indexBOMRemoval].number   = response.data.itemNumber;

                reqBOMRemovals.push($.post('/plm/bom-remove', { edgeLink : response.params.edgeLink }));

                indexBOMRemoval++;

            }

            console.log(reqBOMRemovals.length);

            Promise.all(reqBOMRemovals).then(function(responses) {
                console.log(responses);

                let reqBOMAdditions   = [];
                // let indexNew = 0;

                for(let dataReplacement of dataReplacements) {
                    reqBOMAdditions.push($.post('/plm/bom-add', { 
                        linkParent : link,
                        linkChild  : dataReplacement.linkNext, 
                        quantity   : dataReplacement.quantity, 
                        number     : dataReplacement.number 
                    }));
                }

                Promise.all(reqBOMAdditions).then(function(responses) {

                    console.log(responses);
                    callback(responses);

                });


            })



        });


    });

}



// Open item in new tab based on URN, LINK or IDs provided
function openItemByURN(urn) {
    
    let data  = urn.split(':')[3].split('.');

    let url  = 'https://' + data[0] + '.autodeskplm360.net';
        url += '/plm/workspaces/' + data[1];
        url += '/items/itemDetails?view=full&tab=details&mode=view&itemId=urn%60adsk,plm%60tenant,workspace,item%60';
        url += data[0] + ',' + data[1] + ',' + data[2];

    window.open(url, '_blank');

}
function openItemByLink(link, openInPopup) {

    if(link === '') return;

    if(typeof openInPopup === 'undefined') openInPopup = true;
    
    let data  = link.split('/');

    let url  = 'https://' + tenant + '.autodeskplm360.net';
        url += '/plm/workspaces/' + data[4];
        url += '/items/itemDetails?view=full&tab=details&mode=view&itemId=urn%60adsk,plm%60tenant,workspace,item%60';
        url += tenant.toUpperCase() + ',' + data[4] + ',' + data[6];

    window.open(url, (openInPopup) ? '_blank' : '_self');

}
function openItemByID(wsId, dmsId) {
    
    let url  = 'https://' + tenant + '.autodeskplm360.net';
        url += '/plm/workspaces/' + wsId;
        url += '/items/itemDetails?view=full&tab=details&mode=view&itemId=urn%60adsk,plm%60tenant,workspace,item%60';
        url += tenant + ',' + wsId + ',' + dmsId;

    window.open(url, '_blank');

}


// Generate item url for opening the matching record
function genItemURL(params) {

    if(isBlank(params.wsId) ) params.wsId  = params.link.split('/')[4];
    if(isBlank(params.dmsId)) params.dmsId = params.link.split('/')[6];
    if(isBlank(params.tab)  ) params.tab   = 'detail';

    let url  = 'https://' + tenant + '.autodeskplm360.net';
        url += '/plm/workspaces/' + params.wsId;
        url += '/items/itemDetails?view=full&tab=' + params.tab + '&mode=view&itemId=urn%60adsk,plm%60tenant,workspace,item%60';
        url += tenant.toUpperCase() + ',' + params.wsId + ',' + params.dmsId;

    return url;

}


// Open admin control for given configuration type
function openAdminControl(type, link, tenantName) {

    if(isBlank(type      )) return;
    if(isBlank(link      )) return;
    if(isBlank(tenantName)) tenantName = tenant;

    let url = 'https://' + tenantName + '.autodeskplm360.net' + getAdminControlURL(type, link);

    window.open(url, '_blank');

}
function getAdminControlURL(type, link) {

    let url = '';

    switch(type) {

        case 'script':
            url += '/script.form?ID=' + link.split('/').pop()
            break;

        case 'picklist':
            url += '/admin#section=setuphome&tab=general&item=picklistedit&params={%22name%22:%22' + link.split('/').pop() + '%22}';
            break;

        case 'role':
            url += '/adminRolePermissionsManage.do?roleId=' + link.split('/').pop();
            break;

        case 'group':
            url += '/adminGroupEdit.do?groupID=' + link.split('/').pop();
            break;

        case 'workspace-settings':
            url += '/admin#section=setuphome&tab=workspaces&item=workspaceedit&params={%22workspaceID%22:%22' + link.split('/').pop() + '%22}';
            break;
            
        case 'workspace-tabs':
            url += '/admin#section=setuphome&tab=workspaces&item=tabsedit&params={%22workspaceID%22:%22' + link.split('/').pop() + '%22}';
            break;
        
        case 'workspace-details':
            url += '/admin#section=setuphome&tab=workspaces&item=itemdetails&params={%22workspaceID%22:%22' + link.split('/').pop() + '%22,%22metaType%22:%22D%22}';
            break;

        case 'workspace-grid':
            url += '/admin#section=setuphome&tab=workspaces&item=grid&params={%22workspaceID%22:%22' + link.split('/').pop() + '%22,%22metaType%22:%22G%22}';
            break;

        case 'workspace-managed':
            url += '/admin#section=setuphome&tab=workspaces&item=workflowitems&params={%22workspaceID%22:%22' + link.split('/').pop() + '%22,%22metaType%22:%22L%22}';
            break;

        case 'workspace-bom':
            url += '/admin#section=setuphome&tab=workspaces&item=bom&params={%22workspaceID%22:%22' + link.split('/').pop() + '%22,%22metaType%22:%22B%22}';
            break;

        case 'workspace-relationships':
            url += '/admin#section=setuphome&tab=workspaces&item=relationship&params={%22workspaceID%22:%22' + link.split('/').pop() + '%22}';
            break;

        case 'workspace-apv':
            url += '/admin#section=setuphome&tab=workspaces&item=advancedPrintViewList&params={%22workspaceID%22:%22' + link.split('/').pop() + '%22}';
            break;

        case 'workspace-behaviors':
            url += '/admin#section=setuphome&tab=workspaces&item=behavior&params={%22workspaceID%22:%22' + link.split('/').pop() + '%22}';
            break;

        case 'workspace-workflow':
            url += '/workflowEditor.form?workspaceId=' + link.split('/').pop();
            break;

        case 'workspace-category':
            url += '/plm/admin/system-configuration/main-menu-designer';
            break;

    }

    return url;

}
function openAdminControlsSideBySide(type, linkLeft, linkRight, tenantLeft, tenantRight) {

    if(isBlank(type       )) return;
    if(isBlank(linkLeft   )) return;
    if(isBlank(linkRight  )) return;
    if(isBlank(tenantLeft )) tenantLeft  = tenant;
    if(isBlank(tenantRight)) tenantRight = tenant;

    let urlLeft  = 'https://' + tenantLeft  + '.autodeskplm360.net' + getAdminControlURL(type, linkLeft );
    let urlRight = 'https://' + tenantRight + '.autodeskplm360.net' + getAdminControlURL(type, linkRight);

    let height  = screen.height * 0.6;
    let width   = screen.width / 2 * 0.6;
    let options = 'height=' + height
        + ',width=' + width 
        + ',top=0,toolbar=1,Location=0,Directxories=0,Status=0,menubar=1,Scrollbars=1,Resizable=1';

    const handle = window.open( urlLeft, 'comparisonLeft' , options + ',left=0'       );
        if(handle) window.open(urlRight, 'comparisonRight', options + ',left=' + width);

}


// Get workspace name based on workspace id and vice versa
function getWorkspaceIdsFromNames(panelSettings, callback) {

    if(panelSettings.workspaceIds.length > 0) {

        callback(panelSettings.workspaceIds);

    } else {

        if(allWorkspaces.length === 0) {

            $.get('/plm/workspaces', function(response) {
                for(let workspace of response.data.items) {
                    allWorkspaces.push({
                        id          : workspace.link.split('/')[4],
                        link        : workspace.link,
                        title       : workspace.title,
                        category    : workspace.category,
                        systemName : workspace.systemName
                    });
                }
                callback(matchWorkspaceIds(panelSettings.workspacesIn));
            });

        } else callback(matchWorkspaceIds(panelSettings.workspacesIn));

    }

}
function matchWorkspaceIds(listNames) {

    let workspaceIds = [];

    for(let name of listNames) {
        for(let workspace of allWorkspaces) {
            if(name == workspace.title) {
                workspaceIds.push(workspace.id);
                break;
            }
        }
    }

    return workspaceIds;

}
function getWorkspaceName(wsId, response) {

    let result = '';

    for(let workspace of response.data.items) {
        if(workspace.link.split('/')[4] === wsId) {
            result = workspace.title;
            break;
        }
    }

    return result;

}


// Get workspace type label
function getWorkspaceTypeLabel(workspace) {

    let id = workspace.type.split('/').pop();
    let result = id;

    switch(id) {

        case '1': result = 'Basic'; break;
        case '2': result = 'Workflow'; break;
        case '6': result = 'Revision Controlled'; break;
        case '7': result = 'Revisioning'; break;
        case '8': result = 'Suppliers'; break;

    }

    return result;

}


// Get V1 search result field value
function getSearchResultFieldValue(item, fieldId, defaultValue, fieldKey) {

    // Valid options for fieldKey : 'value' ||' formattedValue'

    if(isBlank(defaultValue)) defaultValue = ''; 
    if(isBlank(fieldKey    )) fieldKey     = 'value';

    for(let field of item.fields.entry) {
        if(field.key === fieldId) {
            switch(field.fieldData.dataType) {
                case 'Image':
                    return field.fieldData.uri;
                default:
                    return field.fieldData[fieldKey];
            }
        }
    }

    return defaultValue;

}


// Get Workspace view record field value
function getWorkspaceViewRowValue(row, fieldId, defaultValue, property) {

    if(isBlank(row)) return defaultValue;

    for(let field of row.fields) {
        if(field.id === fieldId) {

            let value = field.value;

            if(isBlank(value)) return defaultValue;


            if(typeof value === 'object') {

                if(Array.isArray(value)) return value;
                else if(typeof property === 'undefined') return field.value.link;
                else return field.value[property];
                
            } else if(field.type.title === 'Paragraph') {

                var txt = document.createElement("textarea");
                    txt.innerHTML = field.value;
                return txt.value;

            } else {

                return field.value;
            }

        }

    }

    return defaultValue;

}


// Get all picklists of relevant Item Details / BOM View
function getFieldsPicklists(params) {

    if(isBlank(params.fields  )) return [];
    if(isBlank(params.editable)) return [];
    if(!params.editable        ) return [];

    let result = [];

    for(let field of params.fields) {

        let fieldId   = field.id || field.fieldId;
        let fieldName = field.name;

        if(field.visibility !== 'NEVER') {
            if(field.editability !== 'NEVER') {
                if(params.fieldsIn.length === 0 || params.fieldsIn.includes(fieldId) || params.fieldsIn.includes(fieldName)) {
                    if(params.fieldsEx.length === 0 || ((!params.fieldsEx.includes(fieldId)) && (!params.fieldsEx.includes(fieldName)))) {
                        if(!isBlank(field.picklist)) {
                            if(!result.includes(field.picklist)) {
                                result.push(field.picklist);
                            }
                        } else if(!isBlank(field.lookups)) {
                            if(!result.includes(field.lookups)) {
                                result.push(field.lookups);
                            }
                        }
                    }
                }
            }
        }

    }

    return result;

}


// Retrieve section id of given field
function getFieldSectionId(sections, fieldId) {

    let result = -1;

    for(let section of sections) {

        for(let field of section.fields) {

            if(field.type === 'MATRIX') {
                for(let matrix of section.matrices) {
                    for(let matrixFields of matrix.fields) {
                        for(let matrixField  of matrixFields) {
                            if(matrixField !== null) {

                                let temp = matrixField.link.split('/');
                                let id   = temp[temp.length - 1];
                                            
                                if(id === fieldId) {
                                    result = section.__self__.split('/')[6];
                                    break;
                                }

                            }
                        }
                    }
                }
            } else {

                let temp = field.link.split('/');
                let id   = temp[temp.length - 1];
                    
                if(id === fieldId) {

                    result = section.__self__.split('/')[6];
                    break;
                }
            }
            
                
        }   

    }

    return result;

}


// Retrieve field object from item's sections data
function getSectionField(sections, fieldId) {

    if(isBlank(sections)) return null;

    for(let section of sections) {
        for(let field of section.fields) {
            let id = field.__self__.split('/')[10];
            if(id === fieldId) {
                return field;
            }
        }
    }

    return null;

}


// Retrieve field value from item's sections data
function getSectionFieldValue(sections, fieldId, defaultValue, property) {

    if(typeof sections === 'undefined') return defaultValue;
    if(sections === null) return defaultValue;

    for(let section of sections) {
        for(let field of section.fields) {
            let id = field.__self__.split('/')[10];
            if(id === fieldId) {

                let value = field.value;

                if(typeof value === 'undefined') return defaultValue;
                if(value === null) return defaultValue;

                if(typeof value === 'object') {

                    if(Array.isArray(value)) return value;
                    else if(typeof property === 'undefined') return field.value.link;
                    else if(property === 'object') return field.value;
                    else return field.value[property];
                    
                } else if(field.type.title === 'Paragraph') {

                    var txt = document.createElement("textarea");
                        txt.innerHTML = field.value;
                    return txt.value;

                } else {

                    return field.value;
                }

            }

        }
    }

    return defaultValue;

}


// Retrieve field type from item's sections data
function getSectionFieldType(sections, fieldId) {

    if(typeof sections === 'undefined') return '';
    if(sections === null) return '';

    for(let section of sections) {
        for(let field of section.fields) {
            let id = field.__self__.split('/')[10];
            if(id === fieldId) {
                return field.type.title;
            }
        }
    }

    return '';

}


// Retrieve item's classification section
function getClassificationSection(sections) {

    for(let section of sections) {
       if(section.type === 'CLASSIFICATION') return section;
       if(section.hasOwnProperty('classificationId')) return section;
    }

    return {};

}


// Retrieve item's classification data
function getClassificationData(data) {

    for(let section of data.sections) {
       if(!isBlank(section.classificationId)) return section;
    }

    return {};

}


// Functions to handle BOM configuration data
function getBOMViewDefinition(data, bomViewName, wsConfig, returnFirst) {

    returnFirst = returnFirst || false;

    wsConfig.bomViewId     = '';
    wsConfig.bomViewFields = [];    

    if((bomViewName == null) || (bomViewName ==='')) {
        if(data.length > 0) {
            wsConfig.bomViewId     = data[0].id;
            wsConfig.bomViewFields = data[0].fields; 
            return;         
        }
    }

    for(let bomView of data) {
        if(bomView.name == bomViewName) {
            wsConfig.bomViewId     = bomView.id;
            wsConfig.bomViewFields = bomView.fields;
            return;
        }
    }

    if(returnFirst) {
        if(data.length > 0) {
            console.log('aasdf');
            wsConfig.bomViewId     = data[0].id;
            wsConfig.bomViewFields = data[0].fields;
        }
    }

}


// Functions to handle BOM requests data
function getBOMCellValue(urn, key, nodes, property) {

    if(urn === '') return '';

    for(let node of nodes) {
        if(node.item.urn === urn) {

            for(let field of node.fields) {
                if((field.metaData.urn === key) || (field.metaData.link === key)) {

                    if(field.value === null) { return '';
                    } else if(typeof field.value === 'object') {
                        if(typeof property === 'undefined') return field.value.link;
                        else return field.value[property];
                    } else if(typeof field.value !== 'undefined') {
                        return field.value;
                    } else {
                        return '';
                    }

                }
            }
        }
    }

    return '';
    
}
function getBOMNodeValue(node, key, property) {

    for(let field of node.fields) {
        if((field.metaData.urn === key) || (field.metaData.link === key)) {

            if(field.value === null) { return '';
            } else if(typeof field.value === 'object') {
                if(typeof property === 'undefined') return field.value.link;
                else return field.value[property];
            } else if(typeof field.value !== 'undefined') {
                return field.value;
            } else {
                return '';
            }

        }
    }

    return '';
    
}
function getFlatBOMCellValue(flatBom, link, key, property) {

    for(let item of flatBom) {

        if(item.item.link === link) {

            for(let field of item.occurrences[0].fields) {
                
                if(field.metaData.urn === key) {

                    if(typeof field.value === 'object') {
                        if(typeof property === 'undefined') return field.value.link;
                        else return field.value[property];
                    } else if(typeof field.value !== 'undefined') {
                        return field.value;
                    } else {
                        return '';
                    }

                }
            }
        }
    }

    return '';
    
}
function getFlatBOMNodeValue(node, key, property) {

    for(let occurence of node.occurrences) {
        for(let field of occurence.fields) {
            if((field.metaData.urn === key) || (field.metaData.link === key)) {

                if(field.value === null) { return '';
                } else if(typeof field.value === 'object') {
                    if(typeof property === 'undefined') return field.value.link;
                    else return field.value[property];
                } else if(typeof field.value !== 'undefined') {
                    return field.value;
                } else {
                    return '';
                }

            }
        }
    }

    return '';
    
}
function getBOMEdgeValue(edge, key, property, defaultValue) {

    if(typeof defaultValue === 'undefined') defaultValue = '';

    for(let field of edge.fields) {
        if(field.metaData.urn === key) {
            if(typeof field.value === 'object') {
                if(typeof property === 'undefined') return field.value.link;
                else return field.value[property];
            } else if(typeof field.value !== 'undefined') {
                return field.value;
            } else {
                return defaultValue;
            }
        }
    }

    return defaultValue;
    
}
function getBOMNodeLink(id, nodes) {
    for(let node of nodes) {
        if(node.item.urn === id) {
            return node.item.link;
        }
    }
    return '';
}
function getBOMPartsList(panelSettings, data) {

    let parts  = [];
    let fields = panelSettings.viewFields || panelSettings.columns;

    panelSettings.iEdge = 0;
    panelSettings.urns  = [];

    for(let field of fields) {
        if(field.fieldId === 'QUANTITY') {
            panelSettings.urns.quantity = field.__self__.urn;
        } else if(field.fieldId === common.workspaces.items.fieldIdNumber) {
            panelSettings.urns.partNumber = field.__self__.urn;
        }
        if(!isBlank(panelSettings.selectItems)) {
            if(field.fieldId === panelSettings.selectItems.fieldId) panelSettings.urns.selectItems = field.__self__.urn;
        }
    }

    let rootPartNumber = getBOMCellValue(data.root, panelSettings.urns.partNumber, data.nodes);

    getBOMParts(panelSettings, parts, data.root, data.edges, data.nodes, 1.0, 1, '', [rootPartNumber]);

    return parts;

}
function getBOMParts(panelSettings, parts, parent, edges, nodes, quantity, level, numberPath, parents) {

    let result     = { hasChildren : false };
    let fields     = panelSettings.viewFields || panelSettings.columns;
    let includeAll = panelSettings.includeBOMPartList || false;

    for(let i = panelSettings.iEdge; i < edges.length; i++) {

        let edge = edges[i];

        if(edge.parent === parent) {

            if(i === panelSettings.iEdge + 1) panelSettings.iEdge = i;

            let node = { 
                quantity    : getBOMEdgeValue(edge, panelSettings.urns.quantity, null, 0),
                partNumber  : getBOMCellValue(edge.child, panelSettings.urns.partNumber, nodes),
                linkParent  : edge.edgeLink.split('/bom-items')[0],
                level       : level,
                parent      : parents[parents.length - 1],
                parents     : parents.slice(),
                fields      : [],
                edgeId      : edge.edgeId,
                number      : edge.itemNumber,
                numberPath  : numberPath + edge.itemNumber,
                details     : {}
            }

            node.totalQuantity = node.quantity * quantity;

            node.path = node.parents.map(function(parent) {
                return parent;
            }).join('|') + '|' + node.partNumber;

            result.hasChildren = true;

            for(let bomNode of nodes) {

                if(bomNode.item.urn === edge.child) {

                    node.link   = bomNode.item.link;
                    node.title  = bomNode.item.title;
                    node.root   = bomNode.rootItem.link;

                    for(let field of fields) {

                        let fieldData = {
                            fieldId     : field.fieldId,
                            name        : field.name,
                            displayName : field.displayName,
                            urn         : field.__self__.urn,
                            value       : ''
                        }
                        
                        node.details[field.fieldId] = null;

                        for(let nodeField of bomNode.fields) {
                            if(nodeField.metaData.urn === fieldData.urn) {
                                fieldData.value = nodeField.value;
                                node.details[field.fieldId] = nodeField.value;
                            }
                        }
                        
                        node.fields.push(fieldData);

                    }

                    break;

                }
            }

            if(includeAll) {
                parts.push(node);
            } else if(!isBlank(panelSettings.selectItems)) {
                if(panelSettings.selectItems.hasOwnProperty('values')) {
                    let selectValue = getBOMCellValue(edge.child, panelSettings.urns.selectItems, nodes);
                    if(panelSettings.selectItems.values.includes(selectValue)) parts.push(node);
                } else parts.push(node);
            } else {
                parts.push(node);
            }

            let nextParents = parents.slice();
                nextParents.push(node.partNumber);

            let nodeBOM = getBOMParts(panelSettings, parts, edge.child, edges, nodes, node.totalQuantity, level + 1, numberPath + edge.itemNumber + '.', nextParents);

            node.hasChildren = nodeBOM.hasChildren;

        }

    }

    return result;

}
// TODO : REMOVE
// function extendBOMPartsList(panelSettings, items) {

//     let fields = panelSettings.viewFields || panelSettings.columns;
//     let result = [];

//     for (let item of items) {

//         let node = {
//             link          : item.node.item.link,
//             root          : item.node.rootItem.link,
//             title         : item.node.item.title,
//             partNumber    : item.node.partNumber,
//             totalQuantity : item.node.totalQuantity,
//             edge          : item.edge,
//             node          : item.node,
//             fields        : [],
//             details       : {}
//         }

//         for(let field of fields) {

//             let fieldData = {
//                 fieldId     : field.fieldId,
//                 name        : field.name,
//                 displayName : field.displayName,
//                 urn         : field.__self__.urn,
//                 value       : ''
//             }
            
//             node.details[field.fieldId] = null;

//             for(let nodeField of item.node.fields) {
//                 if(nodeField.metaData.urn === fieldData.urn) {
//                     fieldData.value = nodeField.value;
//                     node.details[field.fieldId] = nodeField.value;
//                 }
//             }
            
//             node.fields.push(fieldData);

//         }

//         result.push(node);

//     }

//     return result;

// }
function getBOMRollUpValues(bom, rollUps, nodeId, edge) {

    let result = [];

    for(let rollUp of rollUps) {

        let value = 0.0;

        switch(rollUp.fieldTab) {

            case 'CUSTOM_BOM':
                if(nodeId === bom.root) {
                    for(let bomEdge of bom.edges) {
                        if(bomEdge.parent === bom.root) {
                            let rowValue = getBOMEdgeValue(bomEdge, rollUp.urn, null, 0.0);
                            value += parseFloat(rowValue);
                        }
                    }
                } else value = getBOMEdgeValue(edge, rollUp.urn, null, 0.0);
                break;

            default: 
                value = getBOMCellValue(nodeId, rollUp.urn, bom.nodes);
                break;

        }

        if(isBlank(value))      value = '0.00';
        else if(value ===  '0') value = '0.00';
        else if(value ===    0) value = '0.00';
        else if(value ===  0.0) value = '0.00';
        else if(value === 0.00) value = '0.00';
        else value = Math.round(value * 100) / 100;

        result.push(value);

    }

    return result;

}


// Process bomPartsList structure
function getBOMPartsListItem({id = '', bomPartsList = [], link = '', root = ''}) {

    if(bomPartsList.length === 0) {
        if(id !== '') bomPartsList = settings[id].bomPartsList;
    }

    for(let bomPart of bomPartsList) {
        if((link !== '') && (bomPart.link === link)) return bomPart;
        if((root !== '') && (bomPart.root === root)) return bomPart;
    }

    return {};

}


// Process bomPartsList structure
function getBOMPartsListChildren(bomPartsList, partNumber, edgeId, levels, includeParent) {

    if(isBlank(bomPartsList )) return;
    if(isBlank(partNumber   )) partNumber    = '';
    if(isBlank(edgeId       )) edgeId        = '';
    if(isBlank(levels       )) levels        = 1;
    if(isBlank(includeParent)) includeParent = true;

    let result = [];
    let level  = -1;

    for(let bomPart of bomPartsList) {

        if(bomPart.edgeId == edgeId) {

            if(includeParent) result.push(bomPart);
            level = bomPart.level;

        } else if(level > -1) {

            if(bomPart.level <= level) {
                return result;
            } else if(bomPart.level = (level + levels)) {
                result.push(bomPart);
            }

        }

    }

    return result;

}


// Validate if there are restricted columns in the BOM to validate item access permissions
function hasBOMRestrictedFields(urn, nodes) {

    if(urn === '') return '';

    for(let node of nodes) {
        if(node.item.urn === urn) {

            for(let field of node.fields) {
                if('context' in field) {

                    if(field.context === 'SECURITY') return true;

                }
            }
        }
    }

    return false;
    
}


// Retrieve field value from bom's nodes data
function getNodeFieldValue(node, fieldId, defaultValue, property) {

    if(typeof node === 'undefined') return defaultValue;
    if(node === null)   return defaultValue;

    for(field of node.fields) {
        
        let id = field.metaData.link.split('/')[10];

        if(id === fieldId) {

            let value = field.value;

            if(typeof value === 'undefined') return defaultValue;
            if(value === null) return defaultValue;

            // if(typeof value === 'object') {

            //     if(typeof property === 'undefined') return field.value.link;
            //     else return field.value[property];
                
            // } else if(field.type.title === 'Paragraph') {

            //     var txt = document.createElement("textarea");
            //         txt.innerHTML = field.value;
            //     return txt.value;

            // } else {

                return field.value;
            // }

        }

    }

    return defaultValue;

}


// Retrieve field value from tableau data
function getTableauFieldValue(row, fieldId, defaultValue, property) {

    if(typeof row === 'undefined') return defaultValue;
    if(row === null)   return defaultValue;

    for(field of row.fields) {

        if(field.id === fieldId) {

            let value = field.value;

            if(typeof value === 'undefined') return defaultValue;
            if(value === null) return defaultValue;

            return field.value;

        }

    }

    return defaultValue;

}


// Retrieve first image field ID
function getFirstImageFieldID(fields) {

    if(isBlank(fields)) return;

    for(let field of fields) {
        if(field.type.title === 'Image') {
            return field.fieldId;
        }
    }

    return '';

}


// Retrieve all image field ID
function getAllImageFieldIDs(fields) {

    if(isBlank(fields)) return;

    let imageFields = [];

    for(let field of fields) {
        if(!isBlank(field.type)) {
            if(field.type.title === 'Image') {
                imageFields.push(field.__self__.split('/').pop());
            }
        }
    }

    return imageFields;

}


// Retrieve first image field value from item's sections data
function getFirstImageFieldValue(sections) {

    if(typeof sections === 'undefined') return '';
    if(sections === null) return '';

    for(let section of sections) {
        for(let field of section.fields) {
            if(field.type.title === 'Image') {
                if(field.value !== null) return field.value.link;
            }
        }
    }

    return '';

}


// Retrieve rowId from item's grid row data
function getGridRowId(row) {

    return row.rowData[0].value;

}


// Retrieve link of grid row
function getGridRowLink(row) {

    return row.rowData[0].__self__;

}


// Retrieve field value from item's grid row data
function getGridRowValue(row, fieldId, defaultValue, property) {

    if(isBlank(row)) return defaultValue;

    for(let iField = 1; iField < row.rowData.length; iField++) {

        let field   = row.rowData[iField];
        let id      = field.__self__.split('/')[10];

        if(id === fieldId) {

            let value = field.value;

            if(isBlank(value)) return defaultValue;

            if(Array.isArray(value)) { 
                return value;
            } else if(typeof value === 'object') {

                if(isBlank(property)) { return field.value.link;
                } else if(property == 'title') { 
                    let result = field.value.title;
                    if(!isBlank(field.value.version)) result += ' ' + field.value.version;
                    return result;
                } else return field.value[property];
                
            } else if(field.type.title === 'Paragraph') {

                var txt = document.createElement("textarea");
                    txt.innerHTML = field.value;

                return txt.value;

            } else {

                return field.value;
            }

        }
    }

    return defaultValue;

}


// Retrieve field value from managed item's  row data
function getManagedItemFieldValue(data, fieldId, defaultValue) {

    if(isBlank(data)) return defaultValue;

    for(let field of data.linkedFields) {
        let id = field.__self__.split('/').pop();
        if(id === fieldId) {
            return field.value;
        }
    }

    return defaultValue;

}


// Display image from cache, use defined placeholder icon while processing
function appendImageFromCache(elemParent, panelSettings, params, onclick) {
    
    if(isBlank(params)) return;
    if(isBlank(params.replace)) params.replace = true;
    if(isBlank(params.link   )) params.link    = '/plm'; else if(params.link.indexOf('@') > -1) return;

    if(elemParent.children().length === 0) {
    
        if(isBlank(params.number)) {
            $('<span></span>').appendTo(elemParent)
                .addClass('icon')
                .addClass(params.icon);
        } else {
            $('<div></div>').appendTo(elemParent)
                .addClass('tile-counter')
                .html(params.number);
        }

    }

    if(isBlank(params.imageLink)) {
        if(isBlank(params.imageId)) {
            return;
        }
    }

    let urlBase = (params.link.indexOf('/vault/') > -1) ? '/vault' : '/plm';
    
    $.get(urlBase + '/image-cache', {
        link        : params.link,
        imageId     : params.imageId,
        imageLink   : params.imageLink,
        fieldId     : panelSettings.tileImageFieldId
    }, function(response) {

        if(response.error) return;

        let src = response.data.url;

        if(document.location.href.indexOf('/addins/') > -1) src = '../' + src;

        let elemImage = $('<img>').attr('src', src).on('load', function() {
            if(params.replace) elemParent.html('');
            elemParent.append($(this));
        });

        if(typeof onclick !== 'undefined') {
            elemImage.click(function() {
                onclick($(this))
            });
        }

    });

}


// Add new field to sections payload, adds given section if new
function addFieldToPayload(payloadSections, workspaceSections, elemField, fieldId, value, skipEmpty, type) {

    if(isBlank(skipEmpty)) skipEmpty = true;

    if(skipEmpty) {
        if(isBlank(value)) {
            if(isBlank(elemField)) {
                return;
            }   
        }
    }

    let sectionId    = null;
    let isNewSection = true;
    let fieldData    = {};

    if(!isBlank(elemField)) {
        fieldData  = getFieldValue(elemField);
        sectionId  = getFieldSectionId(workspaceSections, fieldData.fieldId);
    } else {
        sectionId  = getFieldSectionId(workspaceSections, fieldId);
        fieldData  = {
            fieldId : fieldId,
            value   : value
        };
        if(!isBlank(type)) fieldData.type = type;
    }

    if(sectionId === -1) return;

    for(let section of payloadSections) {
        if(section.id === sectionId) {
            isNewSection = false;
            section.fields.push(fieldData);
        }
    }

    if(isNewSection) {
        payloadSections.push({
            id     : sectionId,
            fields : [fieldData]
        });
    }

}


// Add all derived fields to payload, adds given section if new
function addDerivedFieldsToPayload(payload, sections, dataDerivedFields) {

    if(isBlank(dataDerivedFields)) return;

    for(let section of dataDerivedFields.sections) {
        for(let field of section.fields) {
            let fieldId = field.__self__.split('/')[8];
            addFieldToPayload(payload, sections, null, fieldId, field.value);
        }
    }

}


// Add derived field values to params.fields
async function addDerivedFieldsValuesToPayload(payloadFields, workspaceId, workspaceFields, links) {

    /*  EXAMPLE
        await addDerivedFieldsValuesToPayload(params.fields, workspaceId, responses[1].data, {
            'EQUIPMENT' : links.context
        });
    */

    let requests = [];
    let pivots   = [];

    for(const field of workspaceFields) {

        if(field.hasOwnProperty('derivedFieldSource')) {

            const fieldIdPivot = field.derivedFieldSource.__self__.split('/').pop();

            if(!pivots.includes(links[fieldIdPivot])) {

                pivots.push(links[fieldIdPivot]);

                requests.push($.get('/plm/derived', {
                    wsId    : workspaceId,        // Workspace to reveive the derived fields
                    fieldId : fieldIdPivot,       // FieldId containing linked item 
                    link    : links[fieldIdPivot] // API link of linked item
                }));            

            }

        }

    }    

    const results =  await Promise.all(requests);

    for(const result of results) {
        for(const section of result.data.sections) {
            for(const field of section.fields) {
                payloadFields.push({
                    fieldId   : field.__self__.split('/').pop(),
                    fieldSelf : field.__self_,
                    value     : field.value,
                });
            }
        }
    }

    return results;

}


// Update grid rows (add, update and delete to match data provided)
function updateGridData(link, key, data, deleteEmpty, callback) {

    for(let item of data) {
        item.addToGrid = true;
        for(let field of item) {
            if(field.fieldId === key) {
                item.valueKey = field.value;
                if(typeof item.valueKey === 'object') item.valueKey = field.value.link;
            }
        }
    }

    $.get('/plm/grid', { link : link }, function(response) {

        let requests = [];

        for(let row of response.data) {

            row.hasMatch    = false;
            row.update      = false;
            row.valueKey    = getGridRowValue(row, key, '');
            row.link        = row.rowData[0].__self__;
            row.id          = row.link.split('/')[10];

            if(!isBlank(row.valueKey)) {

                for(let item of data) {
                    
                    updateRow = false;

                    if(row.valueKey === item.valueKey) {

                        item.addToGrid = false;
                        row.hasMatch   = true;


                        for(let field of item) {
                           
                            let valueGrid = getGridRowValue(row, field.fieldId, '');
                            let itemValue = (typeof field.value === 'object') ? field.value.link : field.value;

                            if(valueGrid !== itemValue) {
                                row.update = true;
                                break;
                            }

                        }

                        if(row.update) requests.push($.post('/plm/update-grid-row', { link : link, rowId : row.id, data : item}))

                    }

                }

            } else if(!deleteEmpty) row.hasMatch = true;

            if(!row.hasMatch) requests.push($.post('/plm/remove-grid-row', { link : row.link}))

        }

        for(let item of data) {
            if(item.addToGrid) requests.push($.post('/plm/add-grid-row', { link : link, data : item}))

        }

        Promise.all(requests).then(function(responses) {
            console.log(responses);
            callback();
        });

    });

}


// Determine if given permission is granted
function hasPermission(permissions, id) {

    for(let permission of permissions) {
        if(permission.name === 'permission.shortname.' + id) return true;
    }

    return false;

}


// Get abbreviation for Unit of Measure
function getUnitAbbreviation(value) {

    if(isBlank(value)) return '';

    switch(value.toLowerCase()) {

        case 'each'      : return 'ea';
        case 'kilograms' : return 'kg';
        case 'grams'     : return 'g' ;
        case 'meter'     : return 'm' ;
        case 'milliliter': return 'ml';
        case 'milligram' : return 'mg';
        case 'pound'     : return 'lb';
        case 'inch'      : return 'in';

    }

    return '';

}


// Convert date value to locale string
function convertDateToLocaleDate(value) {

    if(!isBlank(value)) {

        let valueDate = value.split(' ')[0]
        let splitDate = valueDate.split('-');
        let date      = new Date(splitDate[0], Number(splitDate[1] - 1), splitDate[2]);

        return date.toLocaleDateString();

    }

    return '';

}


// Convert URN to link
function getItemRevisionFromDescriptor(descriptor) {

    if(isBlank(descriptor)) return '';

    let split = descriptor.split(' [REV:');

    if(split.length === 1) return '';

    return split[1].split(']')[0];

}


// Convert URN to link
function convertURN2Link(urn) {

    if(isBlank(urn)) return '';

    let values = urn.split('.');

    return '/api/v3/workspaces/' + values[4] + '/items/' + values[5];


}


// Decode paragraph html tags
function decodeHtml(html) {
    var txt = document.createElement('textarea');
    txt.innerHTML = html;
    return txt.value;
}
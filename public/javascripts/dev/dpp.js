// Digital Product Passports
// Provides online Digital Product Passports (DPP) for internal and external stakeholders
// Launched with dmsId : the given DPP opens directly, no other DPP can be accessed
// Launched without    : a list of available DPPs is shown, selecting one opens it
// Desktop / tablet    : details, viewer and files are shown together
// Phone               : details, viewer and files are split into three tabs

const dppWorkspaceId   = '604';       // Workspace of the Digital Product Passports
const dppFieldIdViewer = 'ITEM';      // Linking field of the item whose viewable is shown with the DPP


$(document).ready(function() {

    $('body').toggleClass('dpp-phone', isPhone);

    appendOverlay(true);

    getFeatureSettings('dpp', [], function() {

        const workspaceId = String(config.workspaceId || dppWorkspaceId);

        if(isBlank(urlParameters.dmsId)) {

            dppInsertList(workspaceId);

        } else {

            dppOpen('/api/v3/workspaces/' + workspaceId + '/items/' + urlParameters.dmsId, true);

        }

    });

});


// Get options of a panel : settings of the administrator with the fixed options of this app on top
function dppGetParams(functionName, fixed) {

    return Object.assign({}, (config.panels || {})[functionName], fixed);

}


// Show the name of the given passport in the header, hide it again when blank (landing page)
function dppSetSubtitle(text) {

    if(isBlank(text)) $('#header-subtitle').addClass('hidden').html('');
    else              $('#header-subtitle').removeClass('hidden').html(text);

}


// List of available passports
function dppInsertList(workspaceId) {

    insertWorkspaceSearch(workspaceId, dppGetParams('insertWorkspaceSearch', {
        id          : 'dpp-list',
        onClickItem : function(elemClicked) { dppOpen(elemClicked.attr('data-link'), false); }
    }));

    $('#dpp-list').removeClass('hidden');
    dppSetSubtitle('');

}


// Open the given passport
function dppOpen(link, directAccess) {

    if(isBlank(link)) return;

    $('#dpp-list').addClass('hidden');
    $('#dpp-item').removeClass('hidden').show();

    insertItemSummary(link, dppGetParams('insertItemSummary', {
        id              : 'dpp-item',
        openInPLM       : false,
        hideCloseButton : directAccess,
        summaryLayout   : (isPhone) ? 'tabs' : 'dashboard',
        onClickClose    : function() {
            $('#dpp-item').addClass('hidden');
            $('#dpp-list').removeClass('hidden');
            dppSetSubtitle('');
        },
        summaryContents : [
            { type : 'details'    , params : dppGetParams('insertDetails', {
                id            : 'dpp-details',
                suppressLinks : true
            })},
            { type : 'viewer'     , params : dppGetParams('insertViewer', {
                id              : 'dpp-viewer',
                fieldIdViewable : dppFieldIdViewer
            })},
            { type : 'attachments', params : dppGetParams('insertAttachments', Object.assign({ id : 'dpp-files' }, (isPhone) ? { layout : 'list' } : {})) }
        ]
    }));

    $.get('/plm/descriptor', { link : link }, function(response) {
        dppSetSubtitle(response.data);
    });

}

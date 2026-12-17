// Quality Inspections
// Find pending quality inspections (QI), review the part to be inspected and capture measurements
// Desktop / tablet : item summary with part details, viewer and editable table of measurements
// Phone            : overview with progress, then a split screen with viewer and ONE measurement at a time


const qiFieldIds = {
    part         : 'INSPECTED_ITEM',
    actual       : 'ACTUAL',
    comments     : 'COMMENTS',
    nominal      : 'NOMINAL',
    lowerTol     : 'LOWER_TOLERANCE',
    upperTol     : 'UPPER_TOLERANCE'
};

// Default panel options, can be overridden in the application settings (config.panels.<function name>)
const qiPanelDefaults = {
    insertMOW : {
        headerLabel     : 'Assigned to Me',
        hideHeaderLabel : isPhone,    // the tabs at the bottom name the list on phones
        layout          : (isPhone) ? 'list' : 'table'
    },
    insertRecentItems : {
        headerLabel     : 'Recent Inspections',
        hideHeaderLabel : isPhone,
        layout          : 'list'
    },
    insertWorkspaceViews : {
        headerLabel     : 'All Inspections',
        hideHeaderLabel : isPhone,
        layout          : (isPhone) ? 'list' : 'table'
    },
    insertItemSummary : {
        hideCloseButton : true,
        summaryLayout   : 'dashboard',
        workflowActions : true
    },
    insertDetails : {
        headerLabel : 'Inspected Item'
    },
    insertGrid : {
        headerLabel          : 'Measurements',
        editable             : true,
        autoSave             : true,
        hideButtonCreate     : true,
        hideButtonClone      : true,
        hideButtonDisconnect : true,
        fieldsIn             : ['REFERENCE', 'DESCRIPTION', 'UNITS', 'NOMINAL', 'LOWER_TOLERANCE', 'UPPER_TOLERANCE', 'ACTUAL', 'DEVIATION', 'RESULT', 'COMMENTS']
    },
    insertGridRowDetails : {
        narrowPanel : true,
        fieldsIn    : ['REFERENCE', 'DESCRIPTION', 'MEASUREMENT_DEVICE', 'UNITS', 'NOMINAL', 'LOWER_TOLERANCE', 'UPPER_TOLERANCE']
    }
};

let qi = {
    workspaceId : '',
    screen      : 'landing',
    link        : '',        // link of the selected inspection
    partLink    : '',        // link of the part to be inspected
    viewerLink  : '',        // link of the part currently loaded in the phone viewer
    rows        : [],        // measurements (grid rows) of the selected inspection
    index       : 0,         // index of the measurement shown on phone
    dirty       : false,     // true if the measurement shown on phone has unsaved changes
    permissions : [],
    gridColumns : []
};


$(document).ready(function() {

    // if(isPhone) $('body').addClass('qi-phone');

    qi.workspaceId = String(config.workspaces.qualityInspections.workspaceId || common.workspaceIds.qualityInspections);

    insertMenu();
    setUIEvents();
    // appendOverlay(true);
    // // appendViewerProcessing('qi-phone-viewer');

    let requests = [ $.get('/plm/sections', { wsId : qi.workspaceId, useCache : true }) ];

    getFeatureSettings('inspections', requests, function(responses) {

        showLandingPage();


    //     // if(!isBlank(urlParameters.link)) qiOpen(urlParameters.link);

    });

});


// Get options of a panel: defaults of this app, overridden by application settings and runtime values
// function qiGetParams(functionName, runtime) {

//     return Object.assign({}, qiPanelDefaults[functionName], (config.panels || {})[functionName], runtime);

// }


function setUIEvents() {

    // $('#home').click(function() {
    //     if(qi.screen === 'phone-capture') {
    //         qiSaveMeasurement(function() {
    //             qiRenderOverview();
    //             qiShowScreen('phone-overview');
    //         });
    //     } else qiBackToLanding();
    // });

    // $('#qi-landing-tabs').children().click(function() {
    //     $(this).addClass('selected').siblings().removeClass('selected');
    //     qiShowLandingPanel($(this).attr('data-panel'));
    // });

    // $('#qi-phone-start').click(function() { qiStartCapture(); });

    // $('#qi-phone-previous').click(function() {
    //     qiSaveMeasurement(function() {
    //         if(qi.index > 0) { qi.index--; qiShowMeasurement(); }
    //     });
    // });
    // $('#qi-phone-next').click(function() {
    //     qiSaveMeasurement(function() {
    //         if(qi.index < qi.rows.length - 1) { qi.index++; qiShowMeasurement(); }
    //     });
    // });
    // $('#qi-phone-save').click(function() { qiSaveMeasurement(); });

    // $('#qi-phone-actual, #qi-phone-comments').on('input', function() {
    //     qi.dirty = true;
    //     qiUpdateResult();
    // });

}



// Landing page : assigned, recent and all inspections
function showLandingPage() {

    $('.qi').addClass('hidden');
    $('.landing').removeClass('hidden');

    const paramsMOW = {
        ...config.panels.insertMOW,
        id           : 'mow',
        workspacesIn : [qi.workspaceId],
        onClickItem  : clickLandingPageItem
    };

    const paramsRecents = {
        ...config.panels.insertRecents,
        id           : 'recents',
        workspacesIn : [qi.workspaceId],
        onClickItem  : clickLandingPageItem
    };

    const paramsViews = {
        ...config.panels.insertWorkspaceViews,
        id           : 'views',
        onClickItem  : clickLandingPageItem
    };

    insertMOW(paramsMOW);
    insertRecentItems(paramsRecents);
    insertWorkspaceViews(qi.workspaceId, paramsViews);

}
function clickLandingPageItem(elemClicked) {

    qi.link = elemClicked.attr('data-link');

    openItem();

}
// function qiShowLandingPanel(id) {

//     $('#mow, #recents, #workspace-views').hide();
//     $('#' + id).show();

// }



function openItem() {

    
    // $('.landing').addClass('hidden');
    $('.qi').removeClass('hidden');

    $.get('/plm/details', { link : qi.link}, function(response) {

        $('#header-subtitle').html(response.data.title);

        qi.descriptor = response.data.title;

        if(isPhone) qiOpenPhone(link);
        else        openItemDesktop();          

    });

  

    
}
function openItemDesktop() {

    $('.desktop').removeClass('hidden');

    const paramsSummary = {
        ...config.panels.insertItemSummary,
        id : 'item'
    };    

    insertItemSummary(qi.link, paramsSummary);

}




// Switch between the screens of the application
function qiShowScreen(screen) {

    qi.screen = screen;

    $('#qi-landing, #qi-inspection, #qi-phone-overview, #qi-phone-capture').addClass('hidden');
    $('#qi-' + screen).removeClass('hidden');
    $('#qi-back').toggleClass('hidden', screen === 'landing');

    if(screen === 'phone-capture') viewerResize(100);

}
function qiBackToLanding() {

    qiShowScreen('landing');

    for(let id of ['mow', 'recents', 'workspace-views']) {
        if(!isBlank(settings[id])) settings[id].load();
    }

}




// Open the selected inspection
function qiOpen(link) {

    if(isBlank(link)) return;

    qi.link = link;

    if(isPhone) qiOpenPhone(link);
    else          qiOpenDesktop(link);

}


// Desktop and tablet : item summary with part details, viewer and measurements
function qiOpenDesktop(link) {

    qiShowScreen('inspection');

    insertItemSummary(link, qiGetParams('insertItemSummary', {
        id              : 'item',
        summaryContents : [
            { type : 'details', link : qiFieldIds.part, params : qiGetParams('insertDetails', { id : 'qi-part' }) },
            { type : 'viewer' , params : { id : 'qi-viewer', fieldIdViewable : qiFieldIds.part } },
            { type : 'grid'   , params : qiGetParams('insertGrid', { id : 'qi-measurements' }) }
        ]
    }));

}


// Phone : overview of the inspection
function qiOpenPhone(link) {

    qiShowScreen('phone-overview');

    $('#qi-phone-title').html('');
    $('#qi-phone-status').html('');
    $('#qi-phone-stats').html('');
    $('#overlay').show();

    Promise.all([
        $.get('/plm/details', { link : link }),
        $.get('/plm/grid'   , { link : link })
    ]).then(function(responses) {

        $('#overlay').hide();

        let details = responses[0].data;

        qi.partLink = getSectionFieldValue(details.sections, qiFieldIds.part, '', 'link');
        qi.rows     = responses[1].data || [];
        qi.index    = 0;
        qi.dirty    = false;

        $('#qi-phone-title').html(details.title);
        if(!isBlank(details.currentState)) $('#qi-phone-status').html(details.currentState.title);

        qiRenderOverview();

        insertDetails(qi.partLink, qiGetParams('insertDetails', { id : 'qi-phone-details' }));

        insertWorkflowActions(link, {
            id         : 'qi-phone-workflow',
            label      : 'Workflow',
            onComplete : function() { qiBackToLanding(); }
        });

    });

}
function qiRenderOverview() {

    let stats = qiGetStats();

    let elemStats = $('#qi-phone-stats').html('');

    qiInsertStat(elemStats, stats.pending , 'Pending' , '');
    qiInsertStat(elemStats, stats.finished, 'Finished', '');
    qiInsertStat(elemStats, stats.failed  , 'Failed'  , (stats.failed > 0) ? 'qi-fail' : '');
    qiInsertStat(elemStats, stats.ratio + '%', 'Complete', '');

    let elemProgress = $('<div></div>').appendTo(elemStats).addClass('qi-progress');
    $('<div></div>').appendTo(elemProgress).addClass('qi-progress-bar').css('width', stats.ratio + '%');

    let label = (stats.finished === 0) ? 'Start' : (stats.pending > 0) ? 'Continue' : 'Review';

    $('#qi-phone-start').html(label).toggleClass('disabled', stats.total === 0);

}
function qiInsertStat(elemParent, value, label, className) {

    let elemStat = $('<div></div>').appendTo(elemParent).addClass('qi-stat').addClass(className);

    $('<div></div>').appendTo(elemStat).addClass('qi-stat-value').html(value);
    $('<div></div>').appendTo(elemStat).addClass('qi-stat-label').html(label);

}


// Phone : capture measurements, viewer on top and one measurement at the bottom
function qiStartCapture() {

    if(qi.rows.length === 0) return;

    qi.index = 0;

    for(let i = 0; i < qi.rows.length; i++) {
        if(qiGetNumber(qi.rows[i], qiFieldIds.actual) === null) { qi.index = i; break; }
    }

    qiShowScreen('phone-capture');

    if(qi.viewerLink !== qi.partLink) {
        qi.viewerLink = qi.partLink;
        insertViewer(qi.partLink, { id : 'qi-phone-viewer' });
    }

    qiShowMeasurement();

}
function qiShowMeasurement() {

    let row = qi.rows[qi.index];

    if(isBlank(row)) return;

    let actual = qiGetNumber(row, qiFieldIds.actual);

    $('#qi-phone-actual').val((actual === null) ? '' : actual);
    $('#qi-phone-comments').val(getGridRowValue(row, qiFieldIds.comments, ''));
    $('#qi-phone-previous').toggleClass('disabled', qi.index === 0);
    $('#qi-phone-next').toggleClass('disabled', qi.index === qi.rows.length - 1);

    qi.dirty = false;

    qiUpdateResult();

    insertGridRowDetails(row.rowData[0].__self__, qiGetParams('insertGridRowDetails', {
        id          : 'qi-phone-row',
        headerLabel : 'Measurement ' + (qi.index + 1) + ' of ' + qi.rows.length
    }), {
        rows        : qi.rows,
        permissions : qi.permissions,
        gridColumns : qi.gridColumns
    });

}
// Keep permissions and columns of the grid to avoid requesting them for every measurement
function insertGridRowDetailsDataDone(id) {

    if(id !== 'qi-phone-row') return;

    qi.permissions = settings[id].permissions;
    qi.gridColumns = settings[id].gridColumns;

}
function qiUpdateResult() {

    let row    = qi.rows[qi.index];
    let text   = $('#qi-phone-actual').val();
    let result = qiEvaluate(row, (text === '') ? null : parseFloat(text));
    let labels = { pending : 'Not measured', pass : 'Within tolerance', fail : 'Out of tolerance' };

    let nominal = qiGetNumber(row, qiFieldIds.nominal);
    let range   = '';

    if(nominal !== null) {
        let limits = qiGetLimits(row);
        range = ' (' + limits.min + ' to ' + limits.max + ')';
    }

    $('#qi-phone-result').html(labels[result] + range)
        .removeClass('qi-pending').removeClass('qi-pass').removeClass('qi-fail')
        .addClass('qi-' + result);

}
function qiSaveMeasurement(callback) {

    if(!qi.dirty) {
        if(!isBlank(callback)) callback();
        return;
    }

    let row      = qi.rows[qi.index];
    let rowLink  = row.rowData[0].__self__;
    let actual   = $('#qi-phone-actual').val();
    let comments = $('#qi-phone-comments').val();

    $('#overlay').show();

    $.post('/plm/update-grid-row', {
        link  : qi.link,
        rowId : rowLink.split('/').pop(),
        data  : [
            { fieldId : qiFieldIds.actual  , type : 'float' , value : actual   },
            { fieldId : qiFieldIds.comments, type : 'string', value : comments }
        ]
    }, function(response) {

        $('#overlay').hide();

        if(response.error) {
            showErrorMessage('Saving the measurement failed', response.data.message);
            return;
        }

        qiSetRowValue(row, qiFieldIds.actual  , (actual === '') ? null : parseFloat(actual));
        qiSetRowValue(row, qiFieldIds.comments, comments);

        qi.dirty = false;
        qiUpdateResult();

        if(!isBlank(callback)) callback();

    });

}


// Measurements : values, tolerances and statistics
function qiGetNumber(row, fieldId) {

    let value = getGridRowValue(row, fieldId, null);

    if(value === null || value === '') return null;

    let number = Number(value);

    return isNaN(number) ? null : number;

}
function qiSetRowValue(row, fieldId, value) {

    for(let i = 1; i < row.rowData.length; i++) {
        if(row.rowData[i].__self__.split('/')[10] === fieldId) {
            row.rowData[i].value = value;
            break;
        }
    }

}
function qiGetLimits(row) {

    let nominal = qiGetNumber(row, qiFieldIds.nominal);
    let lower   = Math.abs(qiGetNumber(row, qiFieldIds.lowerTol) || 0);
    let upper   = Math.abs(qiGetNumber(row, qiFieldIds.upperTol) || 0);

    return {
        min : Math.round((nominal - lower) * 1e9) / 1e9,
        max : Math.round((nominal + upper) * 1e9) / 1e9
    };

}
// Returns 'pending' (no actual value), 'pass' or 'fail' (actual outside of nominal and tolerances)
function qiEvaluate(row, actual) {

    if(actual === undefined) actual = qiGetNumber(row, qiFieldIds.actual);

    if(actual === null || isNaN(actual)) return 'pending';

    if(qiGetNumber(row, qiFieldIds.nominal) === null) return 'pass';

    let limits = qiGetLimits(row);

    return (actual < limits.min - 1e-9 || actual > limits.max + 1e-9) ? 'fail' : 'pass';

}
function qiGetStats() {

    let stats = { total : qi.rows.length, pending : 0, finished : 0, failed : 0, ratio : 0 };

    for(let row of qi.rows) {
        let result = qiEvaluate(row);
        if(result === 'pending') stats.pending++;
        else {
            stats.finished++;
            if(result === 'fail') stats.failed++;
        }
    }

    if(stats.total > 0) stats.ratio = Math.round(stats.finished / stats.total * 100);

    return stats;

}

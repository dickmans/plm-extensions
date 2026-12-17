let links                    = {};
let workspaces               = [];
let completionEvents         = { landing : false, viewer : false, mcad : false, ecad : false, pbom : false, grids : 0 };
let paramsDetails            = {};
let pendingGridSaveProcesses = 0;
let importFiles              = [];
let importBOM                = [];

const statusBarKeys = ['matching', 'quantity', 'revision', 'missing'];
const classesLayout = [ 'standard', 'large', 'float', 'off'];


// TODO : Cross Highlight
// TODO : Select in Viewer
// TODO : Insert Craete to display number of items being connected
// TODO : Button in counter section enabling to clear selection



$(document).ready(function() {

    setApplicationLabels();
    insertMenu();
    insertDetailsPanelToggle({ label : 'Details' });
    setUIEvents();
    
    workspaces = config.mappingTables.types;

    config.typeFieldId = config?.workspaces?.items?.fieldIds?.type || 'TYPE';

    paramsDetails             = config.panels.itemDetails;
    paramsDetails.id          = 'details';
    paramsDetails.headerLabel = paramsDetails.headerLabel || 'descriptor';       

    let requests  = [ $.get('/services/chrome') ];
    let syncTHRow = $('#mcad-sync-throw');
    let index     = 0;

    for(let workspace of workspaces) {

        workspace.index = index;
        workspace.id    = 'table-' + index++;
        
        requests.push($.get('/plm/grid-columns', { wsId : workspace.workspaceId, useCache : true }));

        $('<th></th>').appendTo(syncTHRow)
            .addClass('sync-column')
            .css('background', colors.list[workspace.colorIndex])
            .css('width', 520 / workspaces.length)
            .html(workspace.label);  

        $('<td></td>').addClass('sync-column').appendTo($('#mcad-sync-matches'));
        $('<td></td>').addClass('sync-column').appendTo($('#mcad-sync-update'));
        $('<td></td>').addClass('sync-column').appendTo($('#mcad-sync-new'));
        $('<td></td>').addClass('sync-column').appendTo($('#mcad-sync-mismatch'));

    }    

    getFeatureSettings('mep', requests, function(responses) {

        dataContextMenu = responses[0];

        for(let index = 1; index < responses.length; index++) {
            workspaces[index - 1].columns = responses[index].data.fields;
        }
               
        if(urlParameters.link === '') setLandingPage();
        else openItem(urlParameters.link);

    });

});


// Set UI controls
function setApplicationLabels() {

    $('#header-title').html(config.labels.appTitle || 'M/E/P BOM Editor');
    $('#dashboard-counters-title').html(config.labels.dashboardTitleCounters || 'M/E Part Types Counters');
    $('#dashboard-overall-title').html(config.labels.dashboardTitleOverall || 'Comparison M/E Overall');
    $('#dashboard-types-title').html(config.labels.dashboardTitleTypes || 'Comparison M/E by Part Type');
    // $('#mcad-sync-title').html(config.labels.syncMCAD || 'Synchronize Mechancial BOM');

}
function setUIEvents() {

    // Header Toolbar Buttons
    $('#home').click(function(e) {
        updateURLLink();
        setLandingPage();
    });
    $('#new').click(function() {
        const paramsCreate = {
            id : 'create'
        }
        insertCreate(null, [274], paramsCreate);
    });    
    $('#layout').change(function() {
        for(let layout of classesLayout) { $('body').removeClass('layout-' + layout); }
        $('body').addClass('layout-' + $('#layout').val());
        viewerResize(250);

    });    
    $('#cross-filter').click(function() {
        $(this).toggleClass('selected').toggleClass('icon-check-box').toggleClass('icon-check-box-checked');
    });    
    $('#no-colors').click(function() {
        $('body').toggleClass('no-colors');
        $(this).toggleClass('selected').toggleClass('icon-check-box').toggleClass('icon-check-box-checked');        
    });    
    $('#toggle-dashboard').click(function() {
        $('body').toggleClass('no-dashboard');
        $(this).toggleClass('toggle-on');
        viewerResize(300);
    });
    $('#toggle-processes').click(function() {
        $('body').toggleClass('no-processes');
        $(this).toggleClass('toggle-on');
        viewerResize(200);
    });
    // $('#toggle-details').click(function(e) {
    //     e.stopPropagation();
    //     $('body').toggleClass('no-details');
    //     $(this).toggleClass('toggle-on');
    //     viewerResize(200);
    // });    


    // Dashboard
    $('#clear-counters-selection, #dashboard-filter-clear').click(function() {
        clearCounterSelection();
    });


    // $('#toggle-comparison').click(function(e) {
    //     if($(this).hasClass('disabled')) return;
    //     $(this).toggleClass('toggle-on').toggleClass('toggle-off');
    //     if($(this).hasClass('toggle-on')) {
    //         $('#dashboard-comparison-types').removeClass('hidden');
    //         $('#dashboard-comparison').addClass('extended');
    //     } else {
    //         $('#dashboard-comparison-types').addClass('hidden');
    //         $('#dashboard-comparison').removeClass('extended');
    //     }
    // });




    // Deselect grid item
    $('body').click(function(e) {
        // TODO : Deselect grid row item
        let elemGrid = $(e.target).closest('table.grid');
        if(elemGrid.length === 0) {
            // viewerResetSelection();
            // applyViewerColors();
            // insertDetails(links.ebom, paramsDetails);
            // $('*').removeClass('highlighted');
            // $('#mcad').find('.selected').removeClass('selected');
            // gridResetSelection('ecad');
        }
    });

    // Sync Dialog
    $('.sync-close').click(function() {
        $('#overlay').hide();
        $('#mcad-sync').hide();
    });
    $('#mcad-sync-save').click(function() {
        $('#mcad-sync').hide();
        pendingGridSaveProcesses = workspaces.length;
        for(let workspace of workspaces) saveGridData(workspace.id);
    });

    // ECAD Import Dialog
    $('.close-ecad-import').click(function() {
        $('#overlay').hide();
        $('#ecad-import').hide();
    });

}
// function switchMode(mode) {

//     resetBOMFilters();
//     if(mode !== 'assignment') clearAssignmentSelection();

//     $('#dashboard' ).addClass('hidden');
//     $('#assignment').addClass('hidden');
//     $('#editor'    ).addClass('hidden');

//     switch(mode) {

//         case 'dashboard':
//             $('#dashboard').removeClass('hidden');
//             break;

//         case 'assignment':
//             $('#assignment').removeClass('hidden');
//             break;

//         case 'pbom':
//             $('#editor').removeClass('hidden');
//             if(!completionEvents.pbom) {
//                 const paramsBOMEditor = {
//                     ...config.panels.bomEditor,
//                     id : 'editor',
//                     // onClickItem : function(elemClicked) { openItem(elemClicked.attr('data-link')); }
//                 };
//                 insertBOM(links.pbom, paramsBOMEditor);
//             }
//             break;

//     }

//     viewerResize(250);

// }



//  LANDING PAGE
// ------------------------------------------------------------------------
//  The landing page is being opened if now link is provided in the URL
//  and when users click the home button
function setLandingPage() {

    removeContextMenuEntries();
    $('body').removeClass('screen-main').addClass('screen-landing');
    $('#header-subtitle').html('').addClass('hidden');    

    if(completionEvents.landing) return;

    const paramsLandingBookmarks = {
        ...config.panels.landingBookmarks,
        id : 'bookmarks',
        onClickItem : function(elemClicked) { openItem(elemClicked.attr('data-link')); }
    };

    const paramsLandingViews = {
        ...config.panels.landingViews,
        id : 'views',
        onClickItem : function(elemClicked) { openItem(elemClicked.attr('data-link')); }
    };

    const paramsLandingSearch = {
        ...config.panels.landingSearch,
        id : 'search',
        onClickItem : function(elemClicked) { openItem(elemClicked.attr('data-link')); }
    };

    const wsId = config?.workspaces?.context?.workspaceId || common.workspaceIds.equipments;

    insertBookmarks(paramsLandingBookmarks );
    insertWorkspaceViews (wsId, paramsLandingViews );
    insertWorkspaceSearch(wsId, paramsLandingSearch);

    completionEvents.landing = true;

}



//  OPEN ITEM 
// ------------------------------------------------------------------------
//  Launches the editor for the selected context item
function openItem(link) {

    insertContextMenuEntries(link);
    appendOverlay(false);
    updateURLLink(link);
    resetDashboardCounters();
    $('#overlay').show();
    $('#header-mode-selector').hide();
    $('#toggle-comparison').addClass('disabled');
    $('#dashboard-overall').removeClass('loaded');

    links.context = link;

    completionEvents.viewer = false;
    completionEvents.mcad   = false;
    completionEvents.ecad   = false;
    completionEvents.pbom   = false;

    const paramsMCAD = {
        ...config.panels.bomMCAD,
        id              : 'mcad',
        viewerSelection : true,
        onClickItem     : function(elemClicked) { onClickMCADItem(elemClicked); },
        afterCompletion : function(id, data)    { afterMBOMCompletion(id, data) }
    }

    const paramsECAD = {
        ...config.panels.bomECAD,
        id              : 'ecad',
        hideParentNodes : true,
        dragable        : true,
        charts          : true,
        grouping        : true,
        sorting         : true,
        filtering       : true,
        afterCompletion : function(id, data) { afterEBOMCompletion(id, data) }
    };

    const paramsBOMEditor = {
        ...config.panels.bomEditor,
        id : 'pbom',
        afterCompletion : function(id, data)    { afterPBOMCompletion(id, data) }
        // onClickItem : function(elemClicked) { openItem(elemClicked.attr('data-link')); }
    };      
    
    const paramsProcesses = {
        ...config.panels.processes,
        id : 'processes',
    };

    const paramsFiles = {
        ...config.panels.files,
        id       : 'files',
        editable : true
    };     

    let filterProcesses = paramsProcesses.filter || [{"field" : "NUMBER","type" : "0","comparator" : "contains" ,"value" : "0"}];
    
        
    // paramsMCAD.hideItems = [
    //     { fieldId : 'IGNORE_IN_MBOM', value : 'true' }
    // ]
    // paramsMCAD.hideChildren = [
    //     { fieldId : 'END_ITEM', value : 'true', className : 'hidden-children' }
    // ]

    let requests = [ $.get('/plm/details', { link : link }) ];    

    Promise.all(requests).then(function(responses) {

        printResponsesErrorMessagesToConsole(responses);

        urlParameters.title = responses[0].data.title;

        $('body').addClass('screen-main').removeClass('screen-landing');
        $('#header-subtitle').html(urlParameters.title).removeClass('hidden');
        $('#overlay').hide();

        links.mcad = getSectionFieldValue(responses[0].data.sections, config.workspaces.context.fieldIds.mcad , '', 'link');
        links.ecad = getSectionFieldValue(responses[0].data.sections, config.workspaces.context.fieldIds.ecad , '', 'link');
        links.pbom = getSectionFieldValue(responses[0].data.sections, config.workspaces.context.fieldIds.pbom , '', 'link');
        links.loc  = getSectionFieldValue(responses[0].data.sections, config.workspaces.context.fieldIds.loc  , '', 'link');

        loadAssignmentGrid();

        // for(let workspace of workspaces) workspace.link = getSectionFieldValue(responses[0].data.sections, workspace.fieldId, '', 'link');

        if(isBlank(links.mcad)) {

            showStartupError({
                title        : 'Missing Data',
                details      : 'This editor requires an Mechanical BOM with viewable file, but such data could not be found in context of<br><strong>' + responses[0].data.title + '</strong>',
                instructions : 'Select an Mechanical BOM in field <strong>' + config.workspaces.context.fieldIds.mcad + '</strong> or update your server configuration to use another field referencing the right Mechancial BOM'
            });

        } else {

            insertViewer(links.mcad, { 
                cacheInstances     : true,
                cacheBoundingBoxes : true,
                features           : config.viewerFeatures,
                afterCompletion    : function(id) { afterViewerCompletion(id); }
            });

            insertBOM(links.mcad, paramsMCAD);
            insertBOMPartsList(links.ecad, paramsECAD);
            insertPBOM(responses[0].data.sections, paramsBOMEditor);
            insertResults(config.workspaces.processes.workspaceId, filterProcesses, paramsProcesses);

            // insertAlignmentTabs();
            // insertAlignmentGrids();
            // insertGrid(links.ecad, paramsECADBOM);
            // insertAttachments(links.ecad, paramsECADFiles);
            // insertDetails(links.context, paramsDetails);

        }

    });

}
// Inserts the Production BOM, offers to generate it if the context item does not reference one yet
function insertPBOM(sectionsContext, paramsBOMEditor) {

    let elemPBOM = $('#pbom');

    elemPBOM.children('.pbom-empty').remove();

    if(!isBlank(links.pbom)) {
        insertBOM(links.pbom, paramsBOMEditor);
        return;
    }

    elemPBOM.html('');

    let elemEmpty = $('<div></div>').appendTo(elemPBOM).addClass('pbom-empty');

    $('<div></div>').appendTo(elemEmpty)
        .addClass('pbom-empty-message')
        .html(config.labels.messageNoProductionBOM || 'No Production BOM found');

    $('<div></div>').appendTo(elemEmpty)
        .addClass('button')
        .addClass('default')
        .attr('id', 'pbom-generate')
        .html(config.labels.buttonGeneratePBOM || 'Generate')
        .click(function() {
            if($(this).hasClass('disabled')) return;
            $(this).addClass('disabled');
            generatePBOM(sectionsContext, paramsBOMEditor, elemEmpty);
        });

}
// Generates the Production BOM
//  1) Clone the Mechanical BOM including its BOM
//  2) Link the clone in the PBOM field of the context item
//  3) Create the items defined in config.pBOMTemplate and add them to the new BOM
//     config.pBOMTemplate = [{ number : 900, quantity : 1, data : { TITLE : 'Cabling', FIELD_ID : value } }]
//     Property data is an object { FIELD_ID : value }, an array of { fieldId, value, type } is supported as well, quantity is 1 per default
async function generatePBOM(sectionsContext, paramsBOMEditor, elemEmpty) {

    $('#overlay').show();

    try {

        // 1) Clone MBOM with BOM
        let linkPBOM = await new Promise(function(resolve, reject) {
            // The item number must be unique, it is generated for the clone when the field is reset
            cloneItem(links.mcad, ['bom'], [common.workspaces.items.fieldIdNumber], function(response) {
                if(response.error) reject(new Error(response.message || 'Failed to clone the Mechanical BOM'));
                else resolve(getLinkFromLocation(response.data));
            });
        });

        // 2) Link in context item
        let fieldId = config.workspaces.context.fieldIds.pbom;
        let section = (sectionsContext || []).find(section => (section.fields || []).some(field => field.__self__.split('/').pop() === fieldId));

        let responseEdit = await $.post('/plm/edit', {
            link   : links.context,
            fields : [{ fieldId : fieldId, type : 'single-select', value : linkPBOM, sectionId : isBlank(section) ? '' : section.link.split('/').pop() }]
        });

        if(responseEdit.error) throw new Error(responseEdit.message || 'Failed to link the Production BOM in field ' + fieldId);

        links.pbom = linkPBOM;

        console.log('PBOM created and linked : ' + linkPBOM);

        // 3) Add template items
        await addTemplateItemsToPBOM(linkPBOM);

        elemEmpty.remove();
        $('#overlay').hide();

        insertBOM(links.pbom, paramsBOMEditor);

    } catch(error) {

        $('#overlay').hide();
        $('#pbom-generate').removeClass('disabled');
        console.log(error);
        showErrorMessage('Error generating the Production BOM', error.message || error.responseText || 'Unexpected error, see browser console');

    }

}
async function addTemplateItemsToPBOM(linkPBOM) {

    let template = config.pBOMTemplate || [];

    if(template.length === 0) {
        console.log('config.pBOMTemplate is empty, no template items are added to the Production BOM');
        return;
    }

    let wsId     = linkPBOM.split('/')[4];
    let sections = (await $.get('/plm/sections', { wsId : wsId })).data;

    // Items are created and added one after the other to avoid conflicts when changing the same BOM
    for(let entry of template) {

        let data   = entry.data || [];
        let fields = Array.isArray(data) ? data : Object.keys(data).map(fieldId => ({ fieldId : fieldId, value : data[fieldId] }));

        let responseCreate = await $.post({
            url         : '/plm/create',
            contentType : 'application/json',
            data        : JSON.stringify({ wsId : wsId, sections : sections, fields : fields })
        });

        console.log('Template item at position ' + entry.number, responseCreate);

        if(responseCreate.error) throw new Error(responseCreate.message || 'Failed to create template item for position ' + entry.number);

        let responseAdd = await $.post('/plm/bom-add', {
            linkParent : linkPBOM,
            linkChild  : getLinkFromLocation(responseCreate.data),
            number     : entry.number,
            quantity   : entry.quantity ?? 1,
            pinned     : false
        });

        console.log('Template item added at position ' + entry.number, responseAdd);

        if(responseAdd.error) throw new Error(responseAdd.message || 'Failed to add template item to position ' + entry.number);

    }

}
// Relative API link from the location returned when creating items
function getLinkFromLocation(location) {

    location = String(location || '');

    let index = location.indexOf('/api/v3/');

    return (index < 0) ? location : location.substring(index);

}
// config.types is split into the nodes common, ecad and mcad. Types defined multiple times are only listed once (first definition wins).
function mergeTypeGroups(groups) {

    let result = [];

    for(let group of groups) {
        for(let type of (config.types?.[group] || [])) {
            if(!result.some(listed => listed.value === type.value)) result.push(type);
        }
    }

    return result;

}
// All M/E types, used by the dashboard and for comparing MBOM and EBOM
function getAllTypes() { return mergeTypeGroups(['common', 'ecad', 'mcad']); }
// M/E types an EBOM entry can have, subject to assignment
function getAssignmentTypes() { return mergeTypeGroups(['common', 'ecad']); }
function resetDashboardCounters() {

    let elemCounters = $('#dashboard-counters-content');

    for(let type of config.types.common) { insertDashboardCounter(elemCounters, type); }
    for(let type of config.types.ecad  ) { insertDashboardCounter(elemCounters, type); }
    for(let type of config.types.mcad  ) { insertDashboardCounter(elemCounters, type); }

}
// Selection of counters : the selected types are listed in the filter bar and filter the BOMs (MBOM, EBOM, PBOM) to items of these types.
// Intermediate nodes of trees remain visible (handled by filterPanelContent).
const counterFilterBOMs  = ['mcad', 'ecad', 'pbom'];
const counterFilterClass = 'dashboard-type-match';

function toggleCounterSelection(elemCounter) {

    let elemIcon   = elemCounter.children('.dashboard-counter-icon');
    let isSelected = !elemCounter.hasClass('selected');
    let value      = elemCounter.attr('data-value');
    let elemTypes  = $('#dashboard-filter-types');

    elemCounter.toggleClass('selected', isSelected);

    // Icon
    elemIcon.toggleClass('icon-check-box', !isSelected).toggleClass('icon-check-box-checked', isSelected);

    // Name in filter bar
    if(isSelected) {
        $('<div></div>').appendTo(elemTypes).attr('data-value', value).html(elemCounter.children('.dashboard-counter-name').html());
    } else {
        elemTypes.children().filter(function() { return $(this).attr('data-value') === value; }).remove();
    }

    updateCounterSelection();

}
function updateCounterSelection() {

    let selectedValues = $('#dashboard-counters-content').children('.dashboard-counter.selected').map(function() { return $(this).attr('data-value'); }).get();
    let hasSelection   = (selectedValues.length > 0);

    let showFilterBar = ($('#dashboard-filter-types').children().length > 0);

    // $('#dashboard-filter-bar').toggleClass('hidden', !showFilterBar);
    $('body').toggleClass('with-filter-bar', showFilterBar);
    $('#clear-counters-selection').toggleClass('hidden', !hasSelection);

    // Item numbers of the selected types in all BOMs, as the type is not necessarily available for all BOMs
    let typeFieldId = getTypeFieldId();
    let partNumbers = new Set();

    for(let id of counterFilterBOMs) {
        if(isBlank(settings[id]) || isBlank(settings[id].bomPartsList)) continue;
        for(let part of settings[id].bomPartsList) {
            if(isBlank(part.partNumber)) continue;
            if(selectedValues.includes((part.details || {})[typeFieldId])) partNumbers.add(part.partNumber);
        }
    }

    for(let id of counterFilterBOMs) {

        if(isBlank(settings[id])) continue;

        let classes = (settings[id].panelContentFilterClasses || []).filter(className => className !== counterFilterClass);

        $('#' + id + '-tbody').children('.content-item').each(function() {
            let elemRow = $(this);
            elemRow.toggleClass(counterFilterClass, hasSelection && partNumbers.has(elemRow.attr('data-part-number')));
        });

        if(hasSelection) classes.push(counterFilterClass);

        settings[id].panelContentFilterClasses = classes;

        filterPanelContent(id);

    }

}
function clearCounterSelection() {

    $('#dashboard-counters-content').children('.dashboard-counter.selected').each(function() {
        $(this).removeClass('selected');
        $(this).children('.dashboard-counter-icon').removeClass('icon-check-box-checked').addClass('icon-check-box');
    });

    $('#dashboard-filter-types').children().remove();

    updateCounterSelection();

}
function insertDashboardCounter(elemParent, type) {

    let elemCounter = $('<div></div>').appendTo(elemParent)
        .addClass('dashboard-counter')
        .attr('data-value', type.value)
        .click(function() {
            toggleCounterSelection($(this));
        });

    $('<div></div>').appendTo(elemCounter).addClass('dashboard-counter-icon').addClass('icon').addClass('icon-check-box');
    $('<div></div>').appendTo(elemCounter).addClass('dashboard-counter-name').html(type.label);

    let elemCounterNumbers = $('<div></div>').appendTo(elemCounter).addClass('dashboard-counter-numbers');

    $('<div></div>').appendTo(elemCounterNumbers).addClass('counter-m').html('?');
    $('<div></div>').appendTo(elemCounterNumbers).addClass('dashboard-counter-bar-1');            
    $('<div></div>').appendTo(elemCounterNumbers).addClass('counter-e').html('?');
    $('<div></div>').appendTo(elemCounterNumbers).addClass('dashboard-counter-bar-2');            
    $('<div></div>').appendTo(elemCounterNumbers).addClass('counter-p').html('?');




    // let elemCounter = $('<div></div>').appendTo(elemParent)
    //     .addClass('dashboard-counter')
    //     .addClass('button');

    // let elemCounterNumbers = $('<div></div>').appendTo(elemCounter)
    //     .addClass('dashboard-counter-numbers');

    // $('<div></div>').appendTo(elemCounterNumbers).addClass('counter-m').html('?');
    // $('<div></div>').appendTo(elemCounterNumbers).addClass('counter-d').html('|');
    // $('<div></div>').appendTo(elemCounterNumbers).addClass('counter-e').html('?');

    // $('<div></div>').appendTo(elemCounter).addClass('dashboard-counter-bar');            
    // $('<div></div>').appendTo(elemCounter).addClass('dashboard-counter-name').html(type.label);


}
function continueUponBOMCompletions() {

    if(!completionEvents.mcad) return;
    if(!completionEvents.ecad) return;
    
    $('#header-mode-selector').show();

    // const paramsBOMEditor = {
    //     ...config.panels.bomEditor,
    //     id : 'editor',
    //     // onClickItem : function(elemClicked) { openItem(elemClicked.attr('data-link')); }
    //     afterCompletion : function(id, data) { afterPBOMCompletion(id, data) }
    // };

    // insertBOM(links.pbom, paramsBOMEditor);    
    
    // if(completionEvents.grids !== workspaces.length) return;

    
    // if(!completionEvents.viewer) return;
    // if(!completionEvents.mcad  ) return;

    // $('#filter'        ).removeClass('disabled');

    // matchMCADViewerInstances();
    // // updateAlignmentsSyncColumn();
    // updateECADSyncColumn();

}





// Viewer
function afterViewerCompletion(id) {

    completionEvents.viewer = true;

    updateAssignment();
    continueUponBOMCompletions();

}
function matchMCADViewerInstances() {

    for(let workspace of workspaces) {
        for(let item of workspace.items) {
            
            let viewerInstances = viewerGetComponentsInstances([item.partNumber])[0];

            item.instances = [];
            
            for(let item of workspace.items) {
                for(let viewerInstance of viewerInstances.instances) {
                    if(viewerInstance.pathNumbers === item.path) {
                        item.instances.push(viewerInstance);
                    }
                } 
            }

        }
    }

}


// function setGridSyncStatus() {

//     return;

//     if(completionEvents <= workspaces.length) return;

//     let index = 0;

//     for(let workspace of workspaces) {

//         let elemCounter     = $('.tab-counter').eq(index);
//         let elemTHead       = $('#table-' + index + '-thead');
//         let elemTHRow       = elemTHead.children().first();
//         let elemTBody       = $('#table-' + index + '-tbody');
//         let viewerInstances = [];
//         let countMismatches = 0;

//         elemCounter.addClass('hidden');

//         elemTBody.children().each(function() {

//             let elemRow = $(this);

//             if(elemRow.hasClass('table-group')) {

//                 let elemCellGroup = elemRow.children().first(); 
//                     elemCellGroup.attr('colspan', elemTHRow.children().length);

//                 let partNumber  = elemCellGroup.html();
//                 viewerInstances = viewerGetComponentsInstances([partNumber])[0].instances;

//             } else {

//                 let elemCell = elemRow.children('.sync-status').first();
//                     elemCell.html('');

//                 // let instanceId   = elemRow.find('.field-id-INSTANCE_ID').children().first().val();
//                 let locViewer = elemRow.find('.field-id-INSTANCE_PATH').children().first().val();
//                 let boundingBox  = elemRow.find('.field-id-BOUNDING_BOX').children().first().val();
//                 let elemIcon     = $('<div></div>').appendTo(elemCell).addClass('icon');
//                 let statusIcon   = 'icon-checkmark';
//                 let statusTitle  = 'No matching instance';
//                 let matches      = { path : false, box : false, instance : null }

//                 for(let viewerInstance of viewerInstances) {

//                     let matchBox  = (JSON.stringify(viewerInstance.boundingBox) == boundingBox);
//                     let matchPath = viewerInstance.locViewer == locViewer;

//                     if(matchBox && matchPath) {
//                         matches.box  = true;
//                         matches.path = true;
//                         break;
//                     } else if(matchPath) {
//                         matches.box  = false;
//                         matches.path = true;
//                         break;
//                     } else if(matchBox) {
//                         matches.box = true;
//                     }
                    
//                 }
                
//                 if(matches.box && matches.path) {
//                     statusIcon  = 'icon-checkmark';
//                     statusTitle = 'Found matching instance ID at right position';
//                     elemIcon.css('background', 'none');
//                 } else {
//                     if(matches.path) {
//                         statusIcon  = 'icon-product-alert';
//                         statusTitle = 'Found instance BOM, but at different 3D position. Use BOM sync to update the reference.';
//                     } else if(matches.box) {
//                         statusIcon  = 'icon-list-alert';
//                         statusTitle = 'Found instance in 3D, but at different BOM position. Use BOM sync to update the reference.';
//                     } else if(!matches.box && !matches.path) {
//                         statusIcon  = 'icon-cancel';
//                         statusTitle = 'No matching instance found. Use BOM sync to update this table.';
//                     }
//                     countMismatches++;
//                     elemIcon.css('background', colors.list[workspace.colorIndex]);
//                 }

//                 elemCell.attr('title', statusTitle);
//                 elemIcon.addClass(statusIcon);

//             }

//         });

//         elemCounter.html(countMismatches);

//         if(countMismatches > 0) elemCounter.removeClass('hidden');

//         index++;

//     }

// }



// After MBOM Completion
function afterMBOMCompletion(id, data) {  

    $('#overlay').hide();

    let elemControls = $('<div></div>').appendTo($('#mcad-header')).addClass('panel-controls'); 

    // $('<div></div>').appendTo(elemControls)
    //     .attr('id', 'mcad-mcad-sync')
    //     .addClass('button')
    //     .addClass('append-chevron')
    //     .addClass('default')
    //     .addClass('disabled')
    //     .html(config.labels.btnSyncMCAD || 'Sync')
    //     .click(function() {
    //         syncMCADItemsListWithAligment();
    //     });

    let elemAfter = $('#mcad-search');

    $('<div></div>').insertBefore(elemAfter)
        .addClass('button')
        .addClass('icon')
        .addClass('icon-3d')
        .attr('id', 'apply-bom-colors')
        .attr('title', 'Highlight functional items by defined color')
        .click(function() {
            $(this).toggleClass('selected');
            applyViewerColors();
        });

    getMCADItemsForAlignment(data.bomPartsList);
    // addMCADTreeIconColumn(id);

    completionEvents.mcad = true;

    continueUponBOMCompletions();
    updateDashboard();
    updateStatusBars();

}
function getMCADItemsForAlignment(bomPartsList) {

    for(let workspace of workspaces) {

        workspace.items = [];

        for(let item of bomPartsList) {
            let value = item.details[workspace.filter.fieldId];
            if(!isBlank(value)) {
                if(value.toString().toLowerCase() == workspace.filter.value.toString().toLowerCase()) {
                    workspace.items.push(item);
                }
            }
        }

    }

}
function addMCADTreeIconColumn(id) {

    return;

    let elemTHRow = $('#' + id + '-thead-row');
    let elemTBody = $('#' + id + '-tbody');

    $('<th></th>').appendTo(elemTHRow)
        .addClass('column-icon')
        .addClass('tree-column-icon');

    elemTBody.children().each(function() {

        let elemRow  = $(this);
        let elemIcon = $('<td></td>').appendTo($(this)).addClass('column-icon').addClass('tree-column-icon');
        let link     = $(this).attr('data-link');
        let index    = 0;

        for(let workspace of workspaces) {

            if(isBlank(workspace.colorIndex))  workspace.colorIndex = index + 5;

            for(let item of workspace.items) {
                if(item.link === link) {
                    elemIcon.addClass('icon');
                    elemIcon.addClass(workspace.icon);
                    elemIcon.attr('title', workspace.label);
                    elemIcon.css('background', colors.list[workspace.colorIndex]);
                    elemRow.addClass('workspace-type-' + index);
                    break;
                }
            }
            index++;
        }

    });

}
// Colors the leaf items of the MBOM and/or EBOM in the viewer by their status compared to the PBOM (see updateStatusBars),
// all other components are hidden. Toggled by the buttons #apply-bom-colors (MBOM) and #apply-ebom-colors (EBOM)
function applyViewerColors() {

    if(!completionEvents.viewer) return;

    let sources = [];

    if($('#apply-bom-colors' ).hasClass('selected')) sources.push({ id : 'mcad', rows : '.content-item.leaf' });
    if($('#apply-ebom-colors').hasClass('selected')) sources.push({ id : 'ecad', rows : '.content-item' });

    if(sources.length === 0) {
        viewerResetColors();
        viewerResetSelection();
        return;
    }

    let [ viewerInstance, viewer, proceed ] = getViewerInstanceRunning(undefined, true);

    if(!proceed) return;

    viewerInstance.disableSelectEvent = true;

    viewer.showAll();
    viewer.clearSelection();
    viewer.clearThemingColors();
    viewer.hideAll();

    for(let source of sources) {

        let statusColors = {};

        for(let key of statusBarKeys) statusColors[key] = getViewerColor($('#' + source.id + '-status').children('.' + key).css('border-bottom-color'));

        $('#' + source.id + '-tbody').children(source.rows).each(function() {

            let elemRow    = $(this);
            let status     = statusBarKeys.find(key => elemRow.hasClass('sbar-' + key));
            let partNumber = elemRow.attr('data-part-number');
            let path       = elemRow.attr('data-number-path');

            if(isBlank(status)) return;

            // The instance is found by its path, all instances of the part number are colored if the path is not found (always the case for the EBOM)
            let instances = viewerInstance.dataInstances.filter(dataInstance => dataInstance.partNumber === partNumber);
            let matches   = isBlank(path) ? [] : instances.filter(dataInstance => dataInstance.pathNumbers === path);

            for(let dataInstance of (matches.length > 0) ? matches : instances) {
                viewer.show(dataInstance.dbId);
                viewer.setThemingColor(dataInstance.dbId, statusColors[status], null, true);
            }

        });

    }

    for(let hiddenInstance of viewerInstance.hiddenInstances) viewer.hide(hiddenInstance.dbId);

    viewerInstance.disableSelectEvent = false;

}
// Converts a CSS color (rgb / rgba) to a viewer color
function getViewerColor(cssColor) {

    let rgb = (cssColor || '').match(/[\d.]+/g) || [128, 128, 128];

    return new THREE.Vector4(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, 0.7);

}
function onClickMCADItem(elemClicked) {

    let selected = $('#mcad-tbody').find('tr.selected').length;

    $('#grids').find('.highlighted').removeClass('highlighted');
    $('#grids').find('.selected'   ).removeClass('selected'   );

    if(selected === 0) {

        $('#grids').find('tr.content-item').removeClass('hidden');
        $('#grids').find('tr.table-group').removeClass('hidden');

        viewerResetSelection();
        applyViewerColors();
        insertDetails(links.ebom, paramsDetails);
        gridResetSelection('ecad');

    } else {

        let treeItemPath = getTreeItemPath(elemClicked).string;
        let partNumber   = elemClicked.attr('data-part-number');
        let index        = 0;

        applyCrossFilter('mcad', elemClicked);

        $('.table-group').removeClass('keep');

        // for(let workspace of workspaces) {

        //     let elemGrid = $('#table-' + index++ + '-tbody');

        //     elemGrid.find('tr.content-item').each(function() {

        //         let elemRow   = $(this);
        //         let gridRow   = getGridRowDetails(elemRow, config.mappingTables.fieldIds);
        //         let elemGroup = elemRow.prevAll('.table-group').first();

        //         if(gridRow.locMCAD.indexOf(treeItemPath) < 0) {
        //             elemRow.addClass('hidden');
        //             // elemRow.prev('.table-group').addClass('hidden');
        //             if(!elemGroup.hasClass('keep')) elemGroup.addClass('hidden');
        //         } else {
        //             elemRow.removeClass('hidden');
        //             // elemRow.prev('.table-group').removeClass('hidden');
        //             elemGroup.removeClass('hidden').addClass('keep');
        //         }

        //     });
        
        // }
        // detailsPanelUpdateRequired(elemClicked.attr('data-link'), false);
        
        // viewerSelectModel(partNumber);
        insertDetails(elemClicked.attr('data-link'), paramsDetails);

        // gridSelectRows('ecad', [
        //     { attribute : 'data-part-number', value : elemClicked.attr('data-part-number') }
        // ]);

    }

}
function applyCrossFilter(id, elemClicked) {

    const crossFilter = $('#cross-filter').hasClass('icon-check-box-checked');
    const partNumber  = elemClicked.attr('data-part-number');

    if(!crossFilter) return;

    if(id !== 'mcad') { $('#mcad-search-input').val(partNumber); filterPanelContent('mcad'); }
    if(id !== 'ecad') { $('#ecad-search-input').val(partNumber); filterPanelContent('ecad'); }
    if(id !== 'pbom') { $('#pbom-search-input').val(partNumber); filterPanelContent('pbom'); }

}





// function updateAlignmentsSyncColumn() {

    // for(let workspace of workspaces) {

    //     let elemTHSync = $('#' + workspace.id + '-thead .ecad-sync-status-column');
    //     let elemTBody  = $('#' + workspace.id + '-tbody');

    //     if(elemTHSync.length === 0)  {
    //         let elemTHRef =  $('#' + workspace.id + '-thead .field-id-' +  config.mappingTables.fieldIds.title);
    //         $('<th></th>').insertAfter(elemTHRef).addClass('ecad-sync-status-column').html('ECAD');     
    //     }

    //     elemTBody.children().each(function() {

    //         let elemRow = $(this);

    //         if(elemRow.hasClass('content-item')) {
                
    //             let elemCellSync = insertGridSyncCell(elemRow, config.mappingTables.fieldIds.title, 'ecad-sync-status-column');
                
    //             setAlignmentRowECADSyncStatus(elemRow, elemCellSync);


    //         } else {

    //             elemRow.attr('colspan', '200');

    //         }

    //     });

    // }

// }



// After EBOM Completion
function afterEBOMCompletion(id, data) {

    let elemControls = $('#ecad-controls');

    if(elemControls.length === 0) {

        elemControls = $('<div></div>').appendTo($('#ecad-header'))
            .addClass('panel-controls')
            .attr('id', 'ecad-controls');

        // $('<div></div>').appendTo(elemControls)
        //     .attr('id', 'ecad-sync')
        //     .addClass('button')
        //     .addClass('with-icon')
        //     .addClass('icon-link-update')
        //     .addClass('default')
        //     .html(config.labels.btnSyncECAD || 'Sync')
        //     .click(function() {
        //         syncECADItemsListWithAligment();
        //     });   

        // $('<div></div>').appendTo(elemControls)
        //     .attr('id', 'ecad-import-open')
        //     .addClass('button')
        //     .addClass('with-icon')
        //     .addClass('icon-upload')
        //     .html('Import from ECAD')
        //     .click(function() {
        //         $('#overlay').show();
        //         console.log(links);
        //         insertAttachments(links.ecad, {
        //             id : 'ecad-import-files'
        //             // afterCompletion: function(id) {
        //             //     afterFileCompletion(id, data);
        //             // }
        //         });
        //         $('#ecad-import').show();
        //     });    

    }

    $('<div></div>').prependTo(elemControls)
        .attr('id', 'ecad-files')
        .addClass('button')
        .addClass('icon')
        .addClass('icon-files')
        .attr('title', 'Manage files')
        .click(function() {

        });      
    
    if($('#apply-ebom-colors').length === 0) {

        let elemSearch = $('#ecad-search');
        let elemButton = $('<div></div>')
            .addClass('button')
            .addClass('icon')
            .addClass('icon-3d')
            .attr('id', 'apply-ebom-colors')
            .attr('title', 'Highlight functional items by defined color')
            .click(function() {
                $(this).toggleClass('selected');
                applyViewerColors();
            });

        if(elemSearch.length > 0) elemButton.insertBefore(elemSearch); else elemButton.appendTo(elemControls);

    }

    console.log(elemControls.length);
    $('<div></div>').prependTo(elemControls)
        .attr('id', 'ecad-import')
        .addClass('button')
        .addClass('icon')
        .addClass('icon-import')
        .attr('title', 'Import from Excel')
        .click(function() {
                // $('#overlay').show();
                // console.log(links);
                // insertAttachments(links.ecad, {
                //     id : 'ecad-import-files'
                //     // afterCompletion: function(id) {
                //     //     afterFileCompletion(id, data);
                //     // }
                // });
                // $('#ecad-import').show();            
        });      

    

    $('#' + id).find('.content-item').each(function() {

        let elemRow = $(this);
        let link    = elemRow.attr('data-link');
        let rowId   = link.split('/').pop();

        // for(let row of data.rows) {
            
        //     let dataId = getGridRowId(row);

        //     if(rowId == dataId) {
                
        //         let number = getGridRowValue(row, 'NUMBER', '');
        //         let tag    = getGridRowValue(row, 'TAG', '');
                
        //         elemRow.attr('data-part-number', number);
        //         elemRow.attr('data-tag', tag);
                
        //         break;

        //     }
        // }

        elemRow.click(function() {

            if($('body').hasClass('mode-assignment')) selectAssignmentRow($(this));
            else selectECADInstance($(this));

        });

    });

    let elemTHead = $('#' + id + '-thead');
    let elemTHRow = elemTHead.children().first();
    let elemTBody = $('#' + id + '-tbody');    

    // $('<th></th>').prependTo(elemTHRow).addClass('ecad-sync-status-column');    

    // elemTBody.children().each(function() {

    //     let elemRow = $(this);

    //     if(elemRow.hasClass('content-item')) {
    //         $('<td></td>').prependTo(elemRow).addClass('ecad-sync-status-column');
    //     } else {
    //         elemRow.attr('colspan', '200');
    //     }

    // });

    completionEvents.ecad = true;

    updateAssignment();
    continueUponBOMCompletions();
    updateDashboard();
    updateStatusBars();

    insertGrid(settings[id].link, {
        // hideHeader : true,
        id : 'ecad-import-bom',
        contentSize : 'xxs'
    }, {
        rows        : settings[id].rows,
        permissions : settings[id].permissions,
        gridColumns : settings[id].gridColumns
    });

    $('#ecad-import-open').click();

}
function selectECADInstance(elemClicked) {

    let number       = elemClicked.attr('data-part-number');
    let tag          = elemClicked.attr('data-tag');
    let locViewer = '';

    if(isBlank(number)) return;

    for(let workspace of workspaces) {

        gridResetSelection(workspace.id);

        let rows = gridFilterRows(workspace.id, [ { attribute : 'data-part-number', value : number } ]);

        // select tab if grid rows.length > 0

        for(let row of rows) {
            if(row.attr('data-tag') == tag) {
                locViewer = row.attr('data-instance-path');
                row.addClass('highlighted');
            }
        }

    }

    console.log(locViewer);

    if(locViewer === '') bomDisplayItemByPartNumber(number, true, true); else bomDisplayItemByPath(rowData.locViewer);

    viewerHighlightInstances(number, [], [locViewer], {});


}
function updateECADSyncColumn() {

    let elemTBody = $('#ecad-tbody');

    elemTBody.children('.content-item').each(function() {
    
        let elemRow   = $(this);
        let elemCell  = $(this).children('.ecad-sync-status-column').first();
        let ecadItem  = getRowData(elemRow, config.ecadBOM.fieldIds);
        let status    = 'missing';
        let workspace = getMatchingWorkspace(ecadItem.class.display);

        if(workspace === null) status = 'e-only';
        else {

            const elemTable = $('#' + workspace.id + '-tbody');

            elemTable.children('.content-item').each(function() {

                let elemRow  = $(this);
                let gridItem = getRowData(elemRow, config.mappingTables.fieldIds);

                if(ecadItem.tag.value === gridItem.tag.value) {

                    status = 'matching-tag';

                    if(ecadItem.location.value === gridItem.locECAD.value) {

                        status = 'matching-location'

                        if(ecadItem.manufacturer.value === gridItem.manufacturer.value) {
                            if(ecadItem.mpn.value === gridItem.mpn.value) {
                                status = 'exact-match';
                            }
                        }

                    }

                }

            });

        }
        
        let elemIcon = $('<div></div>').addClass('icon');

        elemRow.removeClass('status-missing').removeClass('status-mapped').removeClass('status-match');

        switch(status) {

            case 'e-only':
                elemRow.addClass('status-e-only');
                elemIcon.addClass('icon-cable')
                    .attr('title', config.labels.tooltipECADOnly);
                break;

            case 'missing':
                elemRow.addClass('status-missing');
                elemIcon.addClass('icon-important')
                    .addClass('filled')
                    .attr('title', config.labels.tooltipMissing);
                break;

            case 'matching-tag':
                elemRow.addClass('status-mapped');
                elemIcon.addClass('icon-tag')
                    .addClass('filled')
                    .attr('title', config.labels.tooltipMatchingTag);
                break;

            case 'matching-location':
                elemRow.addClass('status-mapped');
                elemIcon.addClass('icon-delete-column')
                    .attr('title', config.labels.tooltipMatchDiff);
                break;

            case 'exact-match':
                elemRow.addClass('status-match');
                elemIcon.addClass('icon-released')
                    .addClass('filled')
                    .attr('title', config.labels.tooltipMatch);
                break;


        }

        elemCell.html('').append(elemIcon);

    });

}
function getRowData(elemRow, fieldIds) {

    let result = {};
    let keys   = Object.keys(fieldIds);

    for(let key of keys) {

        let elemCell =  elemRow.find('.field-id-' + fieldIds[key]);
        result[key]  = getFieldValue(elemCell);

    }

    result.link = elemRow.attr('data-link');

    return result;

}
function getMatchingWorkspace(className) {

    if(typeof className === 'undefined') return null;

    for(let workspace of workspaces) {
        if(workspace.label.toLowerCase() == className.toLowerCase()) return workspace
    }

    return null;

}
function syncECADItemsListWithAligment() {

    $('#overlay').show();

    let requests       = [];
    let elemTBody      = $('#ecad-tbody');
    let fieldIdMapping = config.ecadBOM.fieldIds.linkMapping;

    elemTBody.children('.content-item').each(function() {
     
        let ecadRow   = $(this);
        let ecadItem  = getRowData(ecadRow, config.ecadBOM.fieldIds);
        let workspace = getMatchingWorkspace(ecadItem.class.display);

        console.log(ecadItem);

        if(workspace !== null) {

            $('#' + workspace.id + '-tbody .content-item').each(function() {

                let gridRow     = $(this);
                let gridItem    = getRowData(gridRow, config.mappingTables.fieldIds);
                let linkMapping = gridRow.attr('data-link');

                console.log(gridItem);

                if(ecadItem.tag.value === gridItem.tag.value) {

                    updateMappingRowFromECADItem(gridRow, ecadItem);

                    let elemFieldMapping = ecadRow.find('.field-id-' + fieldIdMapping);
                        elemFieldMapping.attr('data-value', linkMapping);

                    let params = {
                        link  : links.ecad,           
                        rowId : ecadRow.attr('data-link').split('/').pop(),    
                        data  : [
                            { fieldId : config.ecadBOM.fieldIds.location     , type : 'string'        , value : ecadItem.location.value },
                            { fieldId : config.ecadBOM.fieldIds.tag          , type : 'string'        , value : ecadItem.tag.value },
                            { fieldId : config.ecadBOM.fieldIds.item         , type : 'single-select' , value : ecadItem.item.lookup },
                            { fieldId : config.ecadBOM.fieldIds.number       , type : 'string'        , value : ecadItem.number.value },
                            { fieldId : config.ecadBOM.fieldIds.title        , type : 'string'        , value : ecadItem.title.value },
                            { fieldId : config.ecadBOM.fieldIds.manufacturer , type : 'single-select' , value : ecadItem.manufacturer.lookup },
                            { fieldId : config.ecadBOM.fieldIds.mpn          , type : 'string'        , value : ecadItem.mpn.mpn },
                            { fieldId : config.ecadBOM.fieldIds.class        , type : 'single-select' , value : ecadItem.class.lookup },
                            { fieldId : config.ecadBOM.fieldIds.partNumber   , type : 'string'        , value : ecadItem.partNumber.value },
                            { fieldId : config.ecadBOM.fieldIds.linkMapping  , type : 'string'        , value : linkMapping },
                        ]
                    }

                    console.log(params);

                    requests.push($.post('/plm/update-grid-row', params));


                    // updateECADItemFromMappingRow(gridRow, ecadRow);
                }

            });
        }

    });

    Promise.all(requests).then(function(responses) {
        $('#overlay').hide();
        updateECADSyncColumn();
    })

}
function updateMappingRowFromECADItem(elemRow, ecadItem) {

    elemRow.addClass('changed');

    console.log()

    updateGridRowCellFromECADItem(elemRow, config.mappingTables.fieldIds.linkECAD    , ecadItem.item        );
    updateGridRowCellFromECADItem(elemRow, config.mappingTables.fieldIds.locECAD     , ecadItem.location    );
    updateGridRowCellFromECADItem(elemRow, config.mappingTables.fieldIds.manufacturer, ecadItem.manufacturer);
    updateGridRowCellFromECADItem(elemRow, config.mappingTables.fieldIds.mpn         , ecadItem.mpn         );
    updateGridRowCellFromECADItem(elemRow, config.mappingTables.fieldIds.linkECADBOM , ecadItem.link        );

}
function updateGridRowCellFromECADItem(elemRow, fieldId, ecadItemData) {

    console.log(fieldId);
    console.log(ecadItemData);

    let elemField =  elemRow.find('.field-id-' + fieldId);

    if(elemField.length === 0) return;

    setFieldValue(elemField, ecadItemData);

}


// After PBOM Completion
function afterPBOMCompletion(id, data) {  

    completionEvents.pbom = true;
    updateStatusBars();
    updateDashboard();

}


// Update status bars below MCAD and ECAD and color items to inidcate match with PBOM
function updateStatusBars() {

    if(!completionEvents.mcad) return;
    if(!completionEvents.ecad) return;
    if(!completionEvents.pbom) return;

    // The MBOM is compared with all items of the PBOM, the EBOM lists leaf items only
    let itemsPBOM = getBOMComparisonItems(settings.pbom.bomPartsList, false);

    updateStatusBar('mcad', itemsPBOM, false);
    updateStatusBar('ecad', itemsPBOM, true);

    updatePBOMSourceColumn();

    if($('#apply-bom-colors').hasClass('selected') || $('#apply-ebom-colors').hasClass('selected')) applyViewerColors();

}
// Status of the rows of a BOM compared with the PBOM, the status is determined per item and applies to all rows of the item :
//  missing  : the item is not part of the PBOM
//  revision : the PBOM contains the item with different revision(s)
//  quantity : same revision(s) but the total quantity differs (sum of the total quantities of all rows of the item)
//  matching : same revision(s) and total quantity


function updateStatusBar(id, itemsPBOM, leavesOnly) {

    let items     = getBOMComparisonItems(settings[id].bomPartsList, leavesOnly);
    let elemTBody = $('#' + id + '-tbody');
    let elemBars  = $('#' + id + '-status');
    let elemTHRow = $('#' + id + '-thead').children().first();
    let counters  = { matching : 0, quantity : 0, revision : 0, missing : 0 };

    // Flat lists have no color column yet
    if(elemTHRow.children('.tree-color').length === 0) $('<th></th>').prependTo(elemTHRow).addClass('tree-color');

    elemTBody.children('.content-item').each(function() {

        let elemRow = $(this);
        let key     = getBOMRowKey(elemRow.attr('data-part-number'), elemRow.attr('data-link'));
        let item    = items[key];

        if(isBlank(item)) return;

        let status  = 'matching';
        let itemPBOM = itemsPBOM[key];

             if(isBlank(itemPBOM)                                    ) status = 'missing';
        else if(!isSameList(item.revisions, itemPBOM.revisions)      ) status = 'revision';
        else if(Math.abs(item.quantity - itemPBOM.quantity) > 0.00001) status = 'quantity';

        counters[status]++;

        if(elemRow.children('td.tree-color').length === 0) $('<td></td>').prependTo(elemRow).addClass('tree-color');

        elemRow.removeClass(function(index, className) { return (className.match(/\bsbar-\S+/g) || []).join(' '); });
        elemRow.addClass('sbar-' + status);

    });

    for(let key of statusBarKeys) {

        elemBars.children('.' + key).children('.value').html(counters[key]);
        elemBars.children('.' + key).addClass('loaded');

    }

    // Filter the BOM by clicking the status bars
    elemBars.children('.report-bar').off('click').on('click', function() {

        let elemBar  = $(this);
        let key      = statusBarKeys.find(key => elemBar.hasClass(key));
        let selected = elemBar.hasClass('selected');

        elemBar.siblings().removeClass('selected');
        $('#dashboard-counters-content .selected, #dashboard-comparison .selected').removeClass('selected');
        elemBar.toggleClass('selected', !selected);

        settings[id].panelContentFilterClasses = selected ? [] : ['sbar-' + key];

        filterPanelContent(id);

    });

    // Apply an active filter to updated rows
    if((settings[id].panelContentFilterClasses || []).some(className => className.indexOf('sbar-') === 0)) filterPanelContent(id);

}
// Column in the PBOM indicating the source of each item : Mechanical BOM, Electrical BOM or Production (neither of them)
// Rows receive class source-mechanical, source-electrical or source-production
const pbomSources = {
    mechanical : { icon : 'icon-product', title : 'Item of the Mechanical BOM' },
    electrical : { icon : 'icon-cable'  , title : 'Item of the Electrical BOM' },
    production : { icon : 'icon-factory', title : 'Item added in the Production BOM' }
};

function updatePBOMSourceColumn() {

    let itemsMBOM = getBOMComparisonItems(settings.mcad.bomPartsList, false);
    let itemsEBOM = getBOMComparisonItems(settings.ecad.bomPartsList, true);
    let elemTHRow = $('#pbom-thead').children().first();

    if(elemTHRow.children('.pbom-source').length === 0) {
        $('<th></th>').insertAfter(elemTHRow.children('.tree-first-col').first()).addClass('pbom-source').attr('title', 'Source of the item');
    }

    $('#pbom-tbody').children('.content-item').each(function() {

        let elemRow = $(this);
        let key     = getBOMRowKey(elemRow.attr('data-part-number'), elemRow.attr('data-link'));
        let source  = 'production';

             if(itemsMBOM.hasOwnProperty(key)) source = 'mechanical';
        else if(itemsEBOM.hasOwnProperty(key)) source = 'electrical';

        elemRow.children('td.pbom-source').remove();
        elemRow.removeClass('source-mechanical source-electrical source-production').addClass('source-' + source);

        let elemCell = $('<td></td>').addClass('pbom-source').attr('title', pbomSources[source].title);

        $('<div></div>').appendTo(elemCell).addClass('icon').addClass(pbomSources[source].icon);

        elemCell.insertAfter(elemRow.children('td.tree-first-col').first());

    });

}
// Items of a BOM by item number : revisions and the total quantity of all occurrences
function getBOMComparisonItems(bomPartsList, leavesOnly) {

    let items = {};

    for(let part of (bomPartsList || [])) {

        if(leavesOnly && part.hasChildren) continue;

        let key = getBOMRowKey(part.partNumber, part.link);

        if(key === '') continue;

        if(!items.hasOwnProperty(key)) items[key] = { revisions : [], quantity : 0 };

        let revision = part.revision || '';

        if(!items[key].revisions.includes(revision)) items[key].revisions.push(revision);

        items[key].quantity += Number(isBlank(part.totalQuantity) ? part.quantity : part.totalQuantity) || 0;

    }

    return items;

}
// Items are identified by part number, the link of the item is used if there is no part number
function getBOMRowKey(partNumber, link) {

    if(!isBlank(partNumber)) return partNumber;
    if(!isBlank(link)      ) return 'link:' + (link.split('/workspaces/').pop());

    return '';

}
function isSameList(a, b) {

    return (a.length === b.length) && a.every(value => b.includes(value));

}



// Alignment Tables
function insertAlignmentTabs() {

    let index = 0;

    $('#tabs').html('');

    for(let workspace of workspaces) {

        let elemTab = $('<div></div>').appendTo($('#tabs'))
            .attr('data-index', index)
            .attr('data-tab-group', 'types')
            .html(workspace.label)
            .click(function() {
                clickTab($(this));
                // let index = $(this).index() + 0;
                // $('#grids').children().addClass('hidden');
                // $('#table-' + index).removeClass('hidden');
                // $('*').removeClass('selected-for-mapping');
                // $('*').removeClass('mapping-start');
                // $('.mcad-sync-result-match').removeClass('hidden');
                // $('.mcad-sync-result-update').removeClass('hidden');
            });

        $('<div></div>').prependTo(elemTab)
            .addClass('icon')
            .addClass(workspace.icon)
            .css('color', colors.list[workspace.colorIndex]);

        $('<div></div>').appendTo(elemTab)
            .addClass('tab-counter')
            .addClass('hidden')
            .css('background-color', colors.list[workspace.colorIndex])
            .html(0);

        $('<div></div>').appendTo($('#grids'))
            .addClass('types')
            .addClass('hidden')
            .addClass('row-hovering')
            .attr('id', workspace.id)
            .attr('data-index', index++);

    }

    $('#tabs').children().first().click();

}
function insertAlignmentGrids() {

    let paramsGrid       = config.panels.alignmentGrids;
    let defaultSortOrder = [ { sortBy : config.mappingTables.fieldIds.id, sortType : 'integer', sortDirection : 'ascending' } ];
    let defaultFieldsIn  = [
        config.mappingTables.fieldIds.id,
        config.mappingTables.fieldIds.tag,
        config.mappingTables.fieldIds.partNumber,
        config.mappingTables.fieldIds.title,
        config.mappingTables.fieldIds.linkECAD,
        config.mappingTables.fieldIds.manufacturer,
        config.mappingTables.fieldIds.mpn,
    ];

    for(let workspace of workspaces) {

        if(!isBlank(workspace.link)) {

            $('#' + workspace.id).addClass('no-mcad-sync');

            paramsGrid.id              = workspace.id;
            paramsGrid.singleToolbar   = 'actions',
            paramsGrid.sortOrder       = workspace.sortOrder || [];
            paramsGrid.fieldsEx        = workspace.fieldsEx  || [];
            paramsGrid.sortOrder       = workspace.sortOrder || defaultSortOrder;
            paramsGrid.groupBy         = workspace.groupBy   || config.mappingTables.fieldIds.partNumber;
            paramsGrid.fieldsIn        = defaultFieldsIn;
            paramsGrid.onClickItem     = function(elemClicked) { selectGridItem(elemClicked); };
            paramsGrid.afterCompletion = function(id) { afterGridCompletion(id); };
            paramsGrid.afterSave       = function(id) { afterGridSave(id);       };

            paramsGrid.attributes = [
                { name : 'data-part-number', fieldId : config.mappingTables.fieldIds.partNumber },
                { name : 'data-loc-mcad',    fieldId : config.mappingTables.fieldIds.locMCAD    }
            ];

            for(let fieldId of workspace.fieldsIn) {
                if(!paramsGrid.fieldsIn.includes(fieldId)) paramsGrid.fieldsIn.push(fieldId);
            }
            
            insertGrid(workspace.link, paramsGrid);

        }

    }

}
function afterGridCompletion(id) {


    let elemTable   = $('#' + id);
    let elemActions = $('#' + id + '-actions');
    let elemToggle  = $('#' + id + '-toggle-isolate');
    let elemTHead   = $('#' + id + '-thead');
    let elemTBody   = $('#' + id + '-tbody');
    let elemTHRow   = elemTHead.children().first();


    //     insertBOMMatchesIcons(elemRow);



    completionEvents.grids++;

    continueUponBOMCompletions();

}
function insertBOMMatchesIcons(elemRow) {

    // TODO : Implement ECAD match icons

    let elemCell = $('<td></td>').insertAfter(elemRow.children().first()).addClass('column-bom-matches');

    let elemIcons = $('<div></div>').appendTo(elemCell)
        .addClass('bom-match-icons');

    $('<div></div>').appendTo(elemIcons)
        .addClass('icon')
        .addClass('bom-match-icon')
        .addClass('mechanical');

    $('<div></div>').appendTo(elemIcons)
        .addClass('icon')
        .addClass('bom-match-icon')
        .addClass('electrical');

    let classNameMCAD = getMCADMatchIcon(elemRow);
    let classNameECAD = getECADMatchIcon(elemRow);

    elemRow.addClass(classNameMCAD);
    elemRow.addClass(classNameECAD);

}
function getMCADMatchIcon(elemRow) {

    return;

    let className       = 'no-mcad-match';
    let partNumber      = elemRow.attr('data-part-number');
    let locViewer    = elemRow.attr('data-instance-path');
    let matchesNumber   = false;
    let matchesInstance = false;
    let viewerInstances = viewerGetComponentsInstances([partNumber])[0];

    for(let viewerInstance of viewerInstances.instances) {
        if(locViewer == viewerInstance.locViewer) {
            matchesInstance = true;
            matchesNumber = true;
        }
    }

    if(!matchesInstance) {
        if(viewerInstances.length > 0) matchesNumber = true;
    }

    if(matchesNumber) {
        if(matchesInstance) className = 'mcad-instance-match';
        else className = 'mcad-match';
    }

    return className

}
function getECADMatchIcon(elemRow) {

    let className     = 'no-ecad-match';
    let partNumber    = elemRow.attr('data-part-number');
    let tag           = elemRow.attr('data-tag');
    let matchesNumber = false;
    let matchesTag    = false;

    $('#ecad-tbody').children('.content-item').each(function() {

        if(!matchesTag) {

            let elemECAD   = $(this);
            let ecadNumber = elemECAD.attr('data-part-number');
            let ecadTag    = elemECAD.attr('data-tag');

            if(tag == ecadTag) {
                matchesTag    = true;
                matchesNumber = (partNumber === ecadNumber);
            } else if(!matchesNumber) {
                matchesNumber = (partNumber === ecadNumber);
            }

        }

    });

    if(matchesNumber) {
        if(matchesTag) className = 'ecad-tag-match';
        else className = 'ecad-match';
    }

    return className;

}
function selectGridItem(elemClicked) {

    let elemPanel     = elemClicked.closest('.panel-top');
    let isHighlighted = elemClicked.hasClass('highlighted');
    let index         = elemPanel.index();
    let rowData       = getGridRowDetails(elemClicked, config.mappingTables.fieldIds);
    let id            = elemPanel.attr('id');

    $('.content-item.selected').removeClass('selected');

    elemClicked.addClass('selected');

    // togglePanelToolbarActions(id);

    if(isHighlighted) return;

    $('.highlighted').removeClass('highlighted');

    // if(isSelected) {

        // viewerResetSelection();

    // } else {

        let elemToggleIsolate = elemPanel.find('.toggle-isolate');
        let addinAction       = 'selectInstance';

        if(elemToggleIsolate.length > 0) {
            if(elemToggleIsolate.hasClass('toggle-on')) {
                addinAction = 'isolateInstance';
            }
        }

        elemClicked.addClass('highlighted').addClass('addin-context-element');


        treeDisplayItemByPath('mcad', rowData.locMCAD);

        viewerHighlightInstances(rowData.partNumber, [], [rowData.locViewer], {});

        gridSelectRows('ecad', [
            { attribute : 'data-part-number', value  : elemClicked.attr('data-part-number') }
        ],[
            { attribute : 'data-tag', value  : elemClicked.attr('data-tag') }
        ]);

        elemClicked.prevUntil('.table-group').each(function() { $(this).addClass('related'); })
        elemClicked.nextUntil('.table-group').each(function() { $(this).addClass('related'); })

    // }

}
function afterGridSave(id) {

    $('#' + id).addClass('no-mcad-sync');
    removeGridSyncColumns();

    if(--pendingGridSaveProcesses > 0) $('#overlay').show();

}




// Dashboard Panel
// Counters : for each type the number of unique items (by item number) in MBOM, EBOM and PBOM are shown and compared
// counter-m / counter-e / counter-p : number of unique items in mcad, ecad and pbom
// matches-me / mismatch-me          : MBOM and EBOM have the same number of items (or not)
// matches-ep / mismatch-ep          : EBOM and PBOM have the same number of items (or not)
function updateDashboard() {

    if(!completionEvents.mcad) return;
    if(!completionEvents.ecad) return;
    if(!completionEvents.pbom) return;

    $('#toggle-comparison').removeClass('disabled');

    updateDashboardCounters();
    updateDashboardComparison();

}
function updateDashboardCounters() {

    let itemsM = getUniqueItemsByType('mcad');
    let itemsE = getUniqueItemsByType('ecad');
    let itemsP = getUniqueItemsByType('pbom');

    $('#dashboard-counters-content').children('.dashboard-counter').each(function() {

        let elemCounter = $(this);
        let value       = elemCounter.attr('data-value');
        let countM      = itemsM[value]?.size || 0;
        let countE      = itemsE[value]?.size || 0;
        let countP      = itemsP[value]?.size || 0;

        elemCounter.find('.counter-m').html(countM);
        elemCounter.find('.counter-e').html(countE);
        elemCounter.find('.counter-p').html(countP);

        elemCounter.removeClass('matches-me mismatch-me matches-ep mismatch-ep');

        elemCounter.addClass((countM === countE) ? 'matches-me' : 'mismatch-me');
        elemCounter.addClass((countE === countP) ? 'matches-ep' : 'mismatch-ep');

    });

}
function updateDashboardComparison() {

    let types       = mergeTypeGroups(['common']).map(function(type, index) { return { ...type, class : 'ctype-' + index }; });
    let elemOverall = $('#dashboard-overall');
    let elemTypes   = $('#dashboard-types').find('.panel-content').first();

    // Reset rows of previous runs
    for(let id of ['mcad', 'ecad']) {
        settings[id].panelContentFilterClasses = (settings[id].panelContentFilterClasses || []).filter(className => className === counterFilterClass);
        $('#' + id + '-tbody').children('.content-item').each(function() {
            this.className = this.className.replace(/\b(ctype-\d+|cmp-\w+)\b/g, '').replace(/\s+/g, ' ').trim();
        });
    }

    // $('#dashboard-comparison .selected').removeClass('selected');

    let comparisonOverall = compareMEItems(types);

    // Mark rows by comparison category and type (matched by item number)
    for(let id of ['mcad', 'ecad']) {
        $('#' + id + '-tbody').children('.content-item[data-part-number]').each(function() {
            let elemRow    = $(this);
            let partNumber = elemRow.attr('data-part-number');
            for(let key of comparisonKeys) {
                if(comparisonOverall[key].includes(partNumber)) elemRow.addClass('cmp-' + key);
                for(let type of types) {
                    if(type.comparison[key].includes(partNumber)) elemRow.addClass(type.class);
                }
            }
        });
    }

    const countTotal = Object.values(comparisonOverall).reduce((sum, arr) => sum + arr.length, 0);

    if(countTotal === 0) countTotal = 1;

    updateDashboardComparisonBar('uniqueM' , 'red'   , countTotal, elemOverall, comparisonOverall);
    updateDashboardComparisonBar('revision', 'yellow', countTotal, elemOverall, comparisonOverall);
    updateDashboardComparisonBar('quantity', 'yellow', countTotal, elemOverall, comparisonOverall);
    updateDashboardComparisonBar('matching', 'green' , countTotal, elemOverall, comparisonOverall);
    updateDashboardComparisonBar('uniqueE' , 'red'   , countTotal, elemOverall, comparisonOverall);

    elemTypes.html('');

    for(let type of types) {

        // Types without items have nothing to compare
        if(comparisonKeys.every(key => type.comparison[key].length === 0)) continue;

        let elemType       = $('<div></div>').appendTo(elemTypes).addClass('comparison-type');
        let countTypeTotal = Object.values(type.comparison).reduce((sum, arr) => sum + arr.length, 0);

        $('<div></div>').appendTo(elemType).addClass('comparison-type-name').html(type.label);

        insertDashboardTypeComparisonValue(type, elemType, countTypeTotal, 'uniqueM', 'red');
        insertDashboardTypeComparisonValue(type, elemType, countTypeTotal, 'revision', 'yellow');
        insertDashboardTypeComparisonValue(type, elemType, countTypeTotal, 'quantity', 'yellow');
        insertDashboardTypeComparisonValue(type, elemType, countTypeTotal, 'matching', 'green');
        insertDashboardTypeComparisonValue(type, elemType, countTypeTotal, 'uniqueE', 'red');

    }

}
function updateDashboardComparisonBar(className, color, countTotal, elemOverall, comparisonOverall) {

    let elemBar    = elemOverall.find('.' + className);    
    let width      = comparisonOverall[className].length * 100 / countTotal;
    let colorStart = 'var(--color-status-' + color + '-brighter)';
    let colorEnd   = 'var(--color-status-' + color + ')';

    elemBar.css('background', 'linear-gradient(90deg, ' + colorStart + ' 0%, ' + colorEnd + ' ' + width + '%, ' + width + '%, white 100%)');
    elemBar.find('.value').html(comparisonOverall[className].length);

}
function insertDashboardTypeComparisonValue(type, elemType, countTotal, key, color) {

    let elemValue  = $('<div></div>').appendTo(elemType).addClass('comparison-type-value');
    let height     = type.comparison[key].length * 100 / countTotal; 
    let colorStart = 'var(--color-status-' + color + '-brighter)';
    let colorEnd   = 'var(--color-status-' + color + ')';

    elemValue.css('background', 'linear-gradient(45deg, ' + colorStart + ' 0%, ' + colorEnd + ' ' + height + '%, ' + height + '%, white 100%)');
    elemValue.html(type.comparison[key].length);

}
function getUniqueItemsByType(id) {

    let result = {};

    if(isBlank(settings[id]) || isBlank(settings[id].bomPartsList)) return result;

    for(let part of settings[id].bomPartsList) {

        let value = (part.details || {})[config.typeFieldId];

        if(isBlank(value) || isBlank(part.partNumber)) continue;

        if(!result.hasOwnProperty(value)) result[value] = new Set();

        result[value].add(part.partNumber);

    }

    return result;

}
// Filters MBOM and EBOM (rows must have all given classes, in addition to the counter selection) and the viewer. Clicking the same element again resets the filter.
function applyComparisonFilter(elemClicked, classes, partNumbers) {

    let selected = elemClicked.hasClass('selected');

    $('#dashboard-comparison .selected').removeClass('selected');

    for(let id of ['mcad', 'ecad']) {
        let keep = (settings[id].panelContentFilterClasses || []).filter(className => className === counterFilterClass);
        settings[id].panelContentFilterClasses = selected ? keep : keep.concat(classes);
        filterPanelContent(id);
    }

    if(selected) {
        viewerResetSelection();
    } else {
        elemClicked.addClass('selected');
        viewerSelectModels(partNumbers, { showTags : true });
    }

}



// Comparison categories, an item number is assigned to exactly one of them
//  uniqueM  : only in the MBOM
//  uniqueE  : only in the EBOM
//  revision : in both, but with different revisions
//  quantity : in both with the same revisions, but with different total quantities
//  matching : in both with the same revisions and quantities
const comparisonKeys   = ['uniqueM', 'revision', 'quantity', 'matching', 'uniqueE'];
const comparisonLabels = {
    uniqueM  : 'Only in MBOM',
    quantity : 'Quantity',
    revision : 'Revision',
    matching : 'Match',
    uniqueE  : 'Only in EBOM'
};

// Compares all M/E items (items having one of the defined types) of MBOM and EBOM by unique item number.
// Returns the item numbers per comparison category and sets the same lists in type.comparison for each type
function compareMEItems(types) {

    let boms    = { M : {}, E : {} };
    let result  = {};
    let typeMap = {};

    for(let key of comparisonKeys) result[key] = [];

    for(let type of types) {
        type.comparison = {};
        for(let key of comparisonKeys) type.comparison[key] = [];
    }

    for(let [id, bom] of [['mcad', boms.M], ['ecad', boms.E]]) {

        for(let part of settings[id].bomPartsList) {

            let type = types.find(type => type.value == (part.details[config.typeFieldId] || ''));

            if(isBlank(type)) continue;
            if(isBlank(part.partNumber)) continue;

            if(!bom.hasOwnProperty(part.partNumber)) bom[part.partNumber] = { revisions : [], quantity : 0 };

            let quantity = Number(isBlank(part.totalQuantity) ? part.quantity : part.totalQuantity) || 0;
            let revision = part.revision || '';

            bom[part.partNumber].quantity += quantity;
            if(!bom[part.partNumber].revisions.includes(revision)) bom[part.partNumber].revisions.push(revision);

            if(!typeMap.hasOwnProperty(part.partNumber)) typeMap[part.partNumber] = type;

        }

    }

    let partNumbers = Object.keys(typeMap);

    for(let partNumber of partNumbers) {

        let itemM = boms.M[partNumber];
        let itemE = boms.E[partNumber];
        let key   = '';

        if(isBlank(itemM)) key = 'uniqueE'; 
        else if(isBlank(itemE)) key = 'uniqueM'; 
        else {
            let sameRevisions = (itemM.revisions.length === itemE.revisions.length) && itemM.revisions.every(revision => itemE.revisions.includes(revision));
            let sameQuantity  = (itemM.quantity === itemE.quantity);
                 if(!sameRevisions) key = 'revision';
            else if(!sameQuantity ) key = 'quantity';
            else                    key = 'matching';
        }

        result[key].push(partNumber);
        typeMap[partNumber].comparison[key].push(partNumber);

    }

    return result;

}
// Inserts one bar per comparison category, the width reflects the number of items, categories without items are skipped
// filterClasses : classes (e.g. of the M/E type) in addition to the class of the comparison category to filter BOMs
// function insertComparisonBars(elemParent, comparison, filterClasses) {

//     for(let key of comparisonKeys) {

//         let partNumbers = comparison[key];

//         if(partNumbers.length === 0) continue;

//         let elemBar = $('<div></div>').appendTo(elemParent)
//             .addClass('report-bar')
//             .addClass('button')
//             .addClass(key)
//             .css('flex', partNumbers.length)
//             .click(function() {
//                 applyComparisonFilter($(this), filterClasses.concat(['cmp-' + key]), partNumbers);
//             });
        
//         $('<div></div>').appendTo(elemBar).addClass('label').html(comparisonLabels[key]);
//         $('<div></div>').appendTo(elemBar).addClass('value').html(partNumbers.length);

//     }

// }



// Highlight matching instance upon selection in Inventor
// selectInstance('002771.iam|Build Assembly:1|94500A231:2')
// selectInstance('01-0289.iam|01-0745:1|01-0743:1')
function selectInstance(locViewer) {

    console.log('selectInstance START')

    if(isBlank(locViewer)) return;

    for(let workspace of workspaces) {

        let fieldId = config.mappingTables.fieldIds.locViewer;

        $('#' + workspace.id + '-table').find('.field-id-' + fieldId).each(function() {

            let elemInput = $(this).children('input');
            let value     = elemInput.val();

            if(value === locViewer) {
                selectGridItem(elemInput.closest('tr'));
                $('#tabs').children().eq(workspace.index).click();
                return;
            }
                
        });
            
    }

    sendAddinMessage = true;

}


// Highlight matching items upon selection in viewer
// function onViewerSelectionChangedDone(viewerInstance, partNumbers, event) {

//     if(partNumbers.length === 0) return;

//     let partNumber = partNumbers.pop();
//     let instanceId = event.dbIdArray[0];

//     treeDisplayItemByPropertyValue('bom', 'data-part-number', partNumber);

//     $('#grids').find('tr.content-item').removeClass('selected').removeClass('highlighted');

//     for(let index = 0; index < workspaces.length; index++) {

//         let gridRows = getGridRows(index);

//         for(let gridRow of gridRows) {

//             if(gridRow.instanceId == instanceId) {                    
//                 gridRow.elem.addClass('highlighted');
//                 $('#grids').children().addClass('hidden');
//                 $('#table-' + index).removeClass('hidden');
//                 index =  workspaces.length + 1;
//             } else if(gridRow.partNumber === partNumber) {
//                 gridRow.elem.addClass('selected');

//             }
//         }
//     }

// }
// function selectContentRow(elemRow) {

//     console.log('selectContentRow');

//     let partNumber = elemRow.attr('data-part-number');
//     let dbId       = elemRow.attr('data-viewer-dbid');
    
//     $('#grids').find('tr.selected'   ).removeClass('selected'   );
//     $('#grids').find('tr.highlighted').removeClass('highlighted');
    
//     $('#grids').find('tr').each(function() {
//         let pn = $(this).attr('data-part-number');
//         if(pn === partNumber) $(this).addClass('selected');
//     });

//     elemRow.removeClass('selected').addClass('highlighted');

//     bomDisplayItemByPartNumber(partNumber);

//     viewerHighlightInstances(partNumber, [dbId], {
//         ghosting : true
//     });

// }


// Sync from MCAD Tree
function syncMCADItemsListWithAligment() {

    // Match is based on 
    // - Part Number
    // - Viewer Location

    if($('#mcad-mcad-sync').hasClass('disabled')) return;

    $('#overlay').show();
    $('#mcad-sync').show();
    $('*').removeClass('mcad-sync-result-match');
    $('*').removeClass('mcad-sync-result-update');
    $('*').removeClass('mcad-sync-result-new');
    $('*').removeClass('mcad-sync-result-mismatch');

    let iWS   = 0;
    let grids = [];

    for(let workspace of workspaces) {

        let gridRows = getGridRows(iWS);
        let refresh  = false;

        $('#' + workspace.id).removeClass('no-mcad-sync');

        workspace.counters = {
            match    : 0,
            update   : 0,
            new      : 0,
            mismatch : 0
            // ecad     : 0
        }

        // console.log(workspace);
        // console.log(gridRows);
        // console.log(workspace.items);

        insertGridSyncColumn(workspace.id);

        for(let item of workspace.items) {

            for(let instance of item.instances) {
                
                instance.action = instance.action || 'add';
                instance.status = 'new';

                for(let gridRow of gridRows) {
                    if(item.partNumber === gridRow.partNumber) {
                        if(instance.instancePath == gridRow.locViewer) {

                            if(!gridRow.elem.hasClass('new')) {
                                instance.status = 'match';
                                instance.action = '';
                                workspace.counters.match++;
                                setAlignmentRowMCADSyncStatus(workspace, gridRow, 'match');
                            } else {
                                instance.action = '';
                            }

                            gridRow.elem.attr('data-mapped', true);

                        } else if(gridRow.boundingBox === JSON.stringify(instance.boundingBox)) {
                            
                            instance.status = 'update';
                            instance.action = 'update';
                            workspace.counters.update++;
                            
                            gridRow.elem.attr('data-mapped', true);
                            gridRow.elem.addClass('changed');

                            let elemCell = gridRow.elem.find('.field-id-' + config.mappingTables.fieldIds.locViewer);
                                elemCell.children().first().val(instance.locViewer);
                                elemCell.addClass('changed');
                        
                            setAlignmentRowMCADSyncStatus(workspace, gridRow, 'update');

                        }

                    }
                }

                if(instance.status === 'new') workspace.counters.new++;

            }

        }

        for(let item of workspace.items) {
            
            let gridGroups = getGridGroups(iWS);
            let elemGroup  = null;

            gridGroups.each(function() {
                let gridGroup = $(this);
                if(gridGroup.attr('data-title') === item.partNumber) {
                    elemGroup = gridGroup;
                }
            });

            for(let instance of item.instances) {
                if(instance.action == 'add') {
                    
                    if(elemGroup === null) elemGroup = insertGridGroup(workspace.id, item.partNumber);
                    
                    let elemRow  = insertGridRow(workspace.id, null, null, item.partNumber);
                    let elemCell = insertGridSyncCell(elemRow);


                    // let gridData = getGridRowDetails(elemRow, config.mappingTables.fieldIds);

                    // elemRow.find('.field-id-' + config.mappingTables.fieldIds.source     ).children().first().val('M');
                    elemRow.find('.field-id-' + config.mappingTables.fieldIds.id         ).children().first().val(instance.instanceId);
                    elemRow.find('.field-id-' + config.mappingTables.fieldIds.partNumber ).children().first().val(item.partNumber);
                    elemRow.find('.field-id-' + config.mappingTables.fieldIds.title      ).children().first().val(item.details.TITLE);
                    elemRow.find('.field-id-' + config.mappingTables.fieldIds.rootMCAD   ).children().first().val(item.root);
                    elemRow.find('.field-id-' + config.mappingTables.fieldIds.locMCAD    ).children().first().val(instance.path);
                    elemRow.find('.field-id-' + config.mappingTables.fieldIds.locViewer  ).children().first().val(instance.instancePath);
                    elemRow.find('.field-id-' + config.mappingTables.fieldIds.boundingBox).children().first().val(JSON.stringify(instance.boundingBox));

                    let elemField = elemRow.find('.field-id-' + config.mappingTables.fieldIds.linkMCAD);

                    setFieldValue(elemField, item.link, item.title);

                    elemRow.find('input').click(function() {
                        selectGridItem($(this).closest('tr'));
                    });

                    elemRow.addClass('mcad-sync-result-new');

                    $('<div></div>').appendTo(elemCell)
                        .addClass('with-icon')
                        .addClass('icon-create')
                        .addClass('filled')
                        .html('New')
                        .attr('title', 'This line will be added to match the BOM instances');

                    let elemActions = $('<div></div>').appendTo(elemCell)
                        .addClass('sync-actions')

                    $('<div></div>').appendTo(elemActions)
                        .addClass('button')
                        .addClass('match-select')
                        .html('Select')
                        .attr('title', 'Match the instance to this line')
                        .click(function(e) {
                            e.preventDefault();
                            e.stopPropagation();
                            selectInstanceMapping($(this));
                            stopInstanceMapping($(this));
                        });

                    $('#' + workspace.id + '-no-data').hide();
                    $('#' + workspace.id + '-content').show();

                    instance.action = '';

                }
            }
            
        }

        for(let gridRow of gridRows) {
            if(gridRow.elem.attr('data-mapped') === 'false') {
                // let source = gridRow.elem.attr('data-source') || 'M';
                // let isECAD = (source === 'E');
                // if(isECAD) {    
                    // // setRowMCADSyncStatus(workspace, gridRow, 'ecad');
                    // workspace.counters.ecad++;
                // } else {
                    setAlignmentRowMCADSyncStatus(workspace, gridRow, 'mismatch');
                    workspace.counters.mismatch++;
                // }
            }
        }

        $('#mcad-sync-matches' ).children().eq(iWS + 2).html(workspace.counters.match);
        $('#mcad-sync-update'  ).children().eq(iWS + 2).html(workspace.counters.update);
        $('#mcad-sync-new'     ).children().eq(iWS + 2).html(workspace.counters.new);
        $('#mcad-sync-mismatch').children().eq(iWS + 2).html(workspace.counters.mismatch);
        // $('#mcad-sync-ecad'    ).children().eq(iWS + 2).html(workspace.counters.ecad);

        if(refresh) grids.push(iWS);

        iWS++;

    }

    return;

}
function insertGridSyncColumn(id) {

    let classNameID = 'field-id-' + config.mappingTables.fieldIds.id;

    let elemTHRef = $('#' + id + '-thead .' + classNameID);
    // let elemTHRow = elemTHead.children().first();
    let elemTBody = $('#' + id + '-tbody');


    $('<th></th>').insertAfter(elemTHRef)
        .addClass('mcad-sync-status-column')
        .html('Sync Result');

    elemTBody.children().each(function() {

        let elemRow = $(this);

        if(elemRow.hasClass('content-item')) {
            insertGridSyncCell(elemRow, config.mappingTables.fieldIds.id, 'mcad-sync-status-column');
        } else {
            elemRow.attr('colspan', '200');
        }

    });

}
function insertGridSyncCell(elemRow, fieldIdRef, className) {

    let elemCell  = elemRow.children('.' + className).first();
    

    if(elemCell.length === 0) {
        
        let selectRef   = '.field-id-' + fieldIdRef;
        let elemCellRef = elemRow.children(selectRef).first();
        
        elemCell = $('<td></td>').insertAfter(elemCellRef).addClass(className);

    }

    return elemCell;

}
function removeGridSyncColumns() {

    $('.mcad-sync-status-column').remove();

}
function getGridGroups(index) {

    let elemTBody = $('#table-' + index + '-tbody');

    return elemTBody.children('.table-group');

}
function getGridRows(index) {

    let results   = [];
    let elemTBody = $('#table-' + index + '-tbody');
    let columns   = config.mappingTables.fieldIds;

    elemTBody.children('.content-item').each(function() {

        let gridRow = getGridRowDetails($(this), columns);
        gridRow.elem = $(this);
        results.push(gridRow);

    });

    return results;

}
function getGridRowDetails(elemRow, columns) {

    let gridRow  =  {
        tag        : '',
        partNumber : '',
        locMCAD    : '',
        locViewer  : '',
        status     : 'mismatch'
    }

    elemRow.children().each(function() {

        let elemCell = $(this);
        let fieldId  = elemCell.attr('data-id');

        gridRow.partNumber = elemRow.attr('data-part-number');
        gridRow.locMCAD    = elemRow.attr('data-loc-mcad');

        if(!isBlank(fieldId)) {

            switch(fieldId) {

                case columns.tag:
                    gridRow.tag = elemCell.children().first().val();
                    break;                

                case columns.locViewer:
                    gridRow.locViewer = elemCell.children().first().val();
                    break;

                case columns.boundingBox:
                    gridRow.boundingBox = elemCell.children().first().val();
                    break;

            }

        }           
        
    });

    return gridRow;

}
function setAlignmentRowMCADSyncStatus(workspace, gridRow, status) {

    let elemCell = gridRow.elem.find('.mcad-sync-status-column');
        elemCell.html('');

    let elemIcon = $('<div></div>').appendTo(elemCell).addClass('with-icon');

    switch(status) {

        case 'match':
            gridRow.elem.addClass('mcad-sync-result-match');
            elemIcon.addClass('icon-checkmark')
                .addClass('filled')
                .html('Match')
                .attr('title', 'This line is in sync with the BOM')
            break;

        case 'update':
            gridRow.elem.addClass('mcad-sync-result-update');
            elemIcon.addClass('icon-product-alert')
                .addClass('filled')
                .html('Update')
                .attr('title', 'This instance has been moved in the structure, but will be mapped based on matching bounding box');
            break;

        case 'ecad':
            gridRow.elem.addClass('mcad-sync-result-ecad');
            elemIcon.addClass('icon-cpu')
                .addClass('filled')
                .html('ECAD Item')
                .attr('title', 'This instance has been added from ECAD BOM');
            break;            

        case 'mismatch':
            gridRow.elem.addClass('mcad-sync-result-mismatch');
            elemIcon.addClass('icon-warning')
                .attr('title', 'Requires manual action as there is no match in BOM')
                .addClass('filled')
                // .html('Requires Action')
                .css('color', colors.list[workspace.colorIndex]);

            let elemActions = $('<div></div>').appendTo(elemCell)
                    .addClass('sync-actions')

            $('<div></div>').appendTo(elemActions)
                .addClass('button')
                .addClass('match-start')
                .html('Match')
                .attr('title', 'Match this row to a new row')
                .click(function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    startInstanceMapping($(this));
                });

            $('<div></div>').appendTo(elemActions)
                .addClass('button')
                .addClass('match-stop')
                .html('Stop')
                .attr('title', 'Stop matching this row to an existing one')
                .click(function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    stopInstanceMapping($(this));
                });

            break;

    }

}
function setAlignmentRowECADSyncStatus(elemRow, elemCellSync) {

    elemCellSync.html('');

    let status   = 'missing';
    let elemIcon = $('<div></div>').appendTo(elemCellSync).addClass('icon');

    switch(status) {

        case 'missing':
            elemRow.addClass('ecad-sync-result-missing');
            elemIcon.addClass('icon-warning')
                .addClass('filled')
                .attr('title', config.labels.tooltipAlignMissing);
            break;

        case 'different':
            elemRow.addClass('ecad-sync-result-different');
            elemIcon.addClass('icon-join')
                .addClass('filled')
                .attr('title', config.labels.tooltipAlignDiffer);
            break;

        case 'match':
            elemRow.addClass('ecad-sync-result-match');
            elemIcon.addClass('icon-check')
                .addClass('filled')
                .attr('title', config.labels.tooltipAlignCheck);
            break;


    }

}
function startInstanceMapping(elemClicked) {

    $('*').removeClass('selected-for-mapping');
    $('.mcad-sync-result-match').addClass('hidden');
    $('.mcad-sync-result-update').addClass('hidden');
    $('.mapped').addClass('hidden');

    elemClicked.closest('table').addClass('mapping-start');

    let elemRow = elemClicked.closest('tr');
        elemRow.addClass('selected-for-mapping');

}
function stopInstanceMapping(elemClicked) {

    $('*').removeClass('mapping-start');

    $('*').removeClass('selected-for-mapping');
    $('.mcad-sync-result-match').removeClass('hidden');
    $('.mcad-sync-result-update').removeClass('hidden');
    $('.mapped').removeClass('hidden');

}
function selectInstanceMapping(elemClicked) {

    let elemTarget = elemClicked.closest('tr');
        elemTarget.addClass('mapped');

    let elemIcon = elemTarget.find('.sync-status').find('.icon');
        elemIcon.removeClass('icon-create').addClass('icon-swap-circle');

    let elemSource = $('.selected-for-mapping');
        elemSource.addClass('hidden');

    copyInstanceValues(elemSource, elemTarget);    

}
function copyInstanceValues(elemSource, elemTarget) {
    
    let elemTop      = elemSource.closest('.panel-top');
    let indexTop     = Number(elemTop.attr('data-index'));
    let workspace    = workspaces[indexTop];
    let sourceValues = elemSource.find('input');
    let targetValues = elemTarget.find('input');
    let index        = 0;
    let fieldsEx     = [];

    fieldsEx.push(config.mappingTables.fieldIds.partNumber);
    fieldsEx.push(config.mappingTables.fieldIds.title);
    fieldsEx.push(config.mappingTables.fieldIds.revision);
    fieldsEx.push(config.mappingTables.fieldIds.path);
    fieldsEx.push(config.mappingTables.fieldIds.instanceId);
    fieldsEx.push(config.mappingTables.fieldIds.locViewer);
    fieldsEx.push(config.mappingTables.fieldIds.boundingBox);

    sourceValues.each(function() {

        let elemInput = targetValues.eq(index);
        let idInput   = elemInput.attr('data-id');

        if(!fieldsEx.includes(idInput)) {
            elemInput.val($(this).val());
            elemInput.parent().addClass('changed');
        }

        index++;
        
    })

}




function filterByType(elemClicked) {

    let type = getAllTypes().find(type => type.value === elemClicked.attr('data-value'));

    applyDashboardFilter(elemClicked, [elemClicked.attr('data-class')], (type?.itemsM || []).concat((type?.itemsE || []).filter(partNumber => !type.itemsM.includes(partNumber))));

}
// Filters MBOM (mcad), EBOM (ecad) and viewer by the clicked counter or bar of the dashboard. Clicking it again resets the filters.
// classes     : classes rows must have to be displayed
// partNumbers : item numbers displayed in the viewer (only items existing in the 3D model can be displayed)
function applyDashboardFilter(elemClicked, classes, partNumbers) {

    let selected = elemClicked.hasClass('selected');

    $('#dashboard-counters-content .selected, #dashboard-comparison .selected, #mcad-status .selected, #ecad-status .selected').removeClass('selected');

    settings.mcad.panelContentFilterClasses = selected ? [] : classes;
    settings.ecad.panelContentFilterClasses = selected ? [] : classes;

    filterPanelContent('mcad');
    filterPanelContent('ecad');

    if(selected) {
        viewerResetSelection();
    } else {
        elemClicked.addClass('selected');
        viewerSelectModels(partNumbers, { showTags : true });
    }

}




// Removes filters and selections of dashboard and assignment from the BOMs and the viewer when switching modes
function resetBOMFilters() {

    if(isBlank(settings.mcad) || isBlank(settings.ecad)) return;

    let hasCounters = ($('#dashboard-counters-content').children('.dashboard-counter.selected').length > 0);

    if(hasCounters) clearCounterSelection();

    let hasFilters = hasCounters || (settings.mcad.panelContentFilterClasses || []).length + (settings.ecad.panelContentFilterClasses || []).length > 0;

    $('#dashboard-comparison .selected, #assignment .selected, #mcad-status .selected, #ecad-status .selected').removeClass('selected');

    if(!hasFilters) return;

    settings.mcad.panelContentFilterClasses = [];
    settings.ecad.panelContentFilterClasses = [];

    filterPanelContent('mcad');
    filterPanelContent('ecad');

    viewerResetSelection();

}




//  ASSIGNMENT
// ------------------------------------------------------------------------
//  Assignment of EBOM entries to instances in the viewer. The assignments are stored in the grid of the record links.loc,
//  one row per EBOM entry (identified by item number and tag) holding the instance path in the viewer and the parent in the MBOM.
//  Only EBOM entries of the defined M/E types (common and ecad nodes of config.types) are subject to assignment.
//
//  Status of an EBOM entry :
//   linked   : grid row exists and the stored instance path exists in the viewer
//   invalid  : grid row stores an instance path which does not exist in the viewer (anymore)
//   unlinked : there is no grid row or no instance path is stored yet
const assignmentStatusLabels = {
    linked   : 'Linked',
    unlinked : 'Not linked',
    invalid  : 'Invalid link'
};
const assignmentStatusKeys = ['linked', 'unlinked', 'invalid'];

let assignment = { loaded : false, entries : [], columns : [], items : [], locations : [], selected : null };

// The tag of an EBOM entry is found by the display name of the EBOM column, defined by config.assignment.tagColumn
function getEBOMTagFieldId() {

    let displayName = (config.assignment?.tagColumn || 'Ref Des').toLowerCase();
    let column      = (settings.ecad.columns || []).find(column => column.displayName.toLowerCase() === displayName);

    return column?.fieldId || '';

}
function getEBOMLocationFieldId() { return settings.ecad.groupBy || 'LOCATION'; }
function getAssignmentFieldIds()  { return config.mappingTables.fieldIds; }
function getLinkTail(link) { return (link || '').split('/workspaces/').pop(); }


// Retrieve the assignments stored in the grid
function loadAssignmentGrid() {

    assignment = { loaded : false, entries : [], columns : [], items : [], locations : [], selected : null };

    if(isBlank(links.loc)) {
        assignment.loaded = true;
        return;
    }

    let fieldIds = getAssignmentFieldIds();

    Promise.all([
        $.get('/plm/grid'        , { link : links.loc }),
        $.get('/plm/grid-columns', { link : links.loc, useCache : true })
    ]).then(function(responses) {

        assignment.columns = responses[1].data?.fields || [];

        for(let row of (responses[0].data || [])) {
            assignment.entries.push({
                rowId      : getGridRowId(row),
                partNumber : getGridRowValue(row, fieldIds.partNumber, ''),
                tag        : getGridRowValue(row, fieldIds.tag       , ''),
                locViewer  : getGridRowValue(row, fieldIds.locViewer , ''),
                linkParent : getGridRowValue(row, fieldIds.linkMCAD  , '')
            });
        }

        assignment.loaded = true;

        updateAssignment();

    });

}

// Compute status of all EBOM entries, update status columns, charts and filter classes
function updateAssignment() {

    if(!assignment.loaded         ) return;
    if(!completionEvents.ecad     ) return;
    if(!completionEvents.viewer   ) return;
    if(isBlank(settings.ecad.bomPartsList)) return;

    let tagFieldId      = getEBOMTagFieldId();
    let locationFieldId = getEBOMLocationFieldId();
    let typeFieldId     = getTypeFieldId();
    let elemTHRow       = $('#ecad-thead').children().first();
    let instancePaths   = {};
    let typesByNumber   = {};
    let assignmentTypes = getAssignmentTypes();
    let locations       = [];

    // Header columns
    if(elemTHRow.children('.assign-column').length === 0) {
        $('<th></th>').appendTo(elemTHRow).addClass('assign-column').addClass('assign-listed').attr('title', 'Entry is listed in the assignment grid').html('Listed');
        $('<th></th>').appendTo(elemTHRow).addClass('assign-column').addClass('assign-state' ).attr('title', 'Assignment to an instance in the viewer').html('Assigned');
        $('<th></th>').appendTo(elemTHRow).addClass('assign-column').addClass('assign-parent').attr('title', 'Parent of the item in the MBOM').html('MBOM Parent');
    }

    for(let part of settings.ecad.bomPartsList) {
        let type = assignmentTypes.find(type => type.value == (part.details[typeFieldId] || ''));
        if(!isBlank(type) && !isBlank(part.partNumber)) typesByNumber[part.partNumber] = type;
    }

    assignment.items = [];

    $('#ecad-tbody').children('.content-item').each(function() {

        let elemRow    = $(this);
        let partNumber = elemRow.attr('data-part-number');
        let type       = typesByNumber[partNumber];
        let tag        = isBlank(tagFieldId) ? '' : elemRow.children('td[data-id="' + tagFieldId + '"]').text().trim();
        let location   = elemRow.children('td[data-id="' + locationFieldId + '"]').text().trim() || '(No location)';

        elemRow.children('.assign-column').remove();
        elemRow.removeClass(function(index, className) { return (className.match(/\bassign-\S+/g) || []).join(' '); });

        let elemListed = $('<td></td>').appendTo(elemRow).addClass('assign-column').addClass('assign-listed');
        let elemState  = $('<td></td>').appendTo(elemRow).addClass('assign-column').addClass('assign-state');
        let elemParent = $('<td></td>').appendTo(elemRow).addClass('assign-column').addClass('assign-parent');

        if(isBlank(type)) return;

        if(!instancePaths.hasOwnProperty(partNumber)) {
            instancePaths[partNumber] = viewerGetComponentsInstances([partNumber])[0].instances.map(instance => instance.instancePath);
        }

        let entry  = assignment.entries.find(entry => entry.partNumber === partNumber && entry.tag === tag);
        let status = 'unlinked';

        if(!isBlank(entry) && !isBlank(entry.locViewer)) {
            status = instancePaths[partNumber].includes(entry.locViewer) ? 'linked' : 'invalid';
        }

        if(!locations.includes(location)) locations.push(location);

        assignment.items.push({
            elemRow    : elemRow,
            partNumber : partNumber,
            title      : elemRow.attr('data-title') || '',
            tag        : tag,
            location   : location,
            type       : type,
            entry      : entry,
            status     : status
        });

        elemRow.addClass('assign-' + status);
        elemRow.addClass('assign-type-' + assignmentTypes.indexOf(type));

        if(!isBlank(entry)) $('<div></div>').appendTo(elemListed).addClass('icon icon-checkmark filled xxs').attr('title', 'Listed in assignment grid');
        
        if(status === 'linked' ) $('<div></div>').appendTo(elemState).addClass('icon icon-checkmark filled xxs linked').attr('title', 'Assigned to a valid instance');
        if(status === 'invalid') $('<div></div>').appendTo(elemState).addClass('icon icon-warning   filled xxs invalid').attr('title', 'Assigned instance does not exist in the viewer anymore');

        if(!isBlank(entry) && !isBlank(entry.linkParent)) {
            let parent = getMBOMPartByLink(entry.linkParent);
            elemParent.html(isBlank(parent) ? entry.linkParent.split('/').pop() : parent.partNumber).attr('title', isBlank(parent) ? entry.linkParent : parent.title);
        }

    });

    locations.sort();

    for(let item of assignment.items) item.elemRow.addClass('assign-loc-' + locations.indexOf(item.location));

    assignment.locations = locations;

    updateAssignmentCharts();

    if((settings.ecad.panelContentFilterClasses || []).length > 0) filterPanelContent('ecad');

}
function getMBOMPartByLink(link) {

    let tail = getLinkTail(link);

    return settings.mcad.bomPartsList.find(part => getLinkTail(part.link) === tail);

}


// Charts to filter the EBOM
function updateAssignmentCharts() {

    let elemOverall   = $('#assignment-chart-overall'  ).html('');
    let elemTypes     = $('#assignment-chart-types'    ).html('');
    let elemLocations = $('#assignment-chart-locations').html('');

    insertAssignmentBars(elemOverall, assignment.items, []);

    for(let [index, type] of getAssignmentTypes().entries()) {
        insertAssignmentChartRow(elemTypes, type.label, assignment.items.filter(item => item.type === type), 'assign-type-' + index);
    }

    for(let [index, location] of assignment.locations.entries()) {
        insertAssignmentChartRow(elemLocations, location, assignment.items.filter(item => item.location === location), 'assign-loc-' + index);
    }

}
function insertAssignmentChartRow(elemParent, label, items, className) {

    if(items.length === 0) return;

    let elemRow = $('<div></div>').appendTo(elemParent).addClass('comparison');

    $('<div></div>').appendTo(elemRow)
        .addClass('comparison-label')
        .attr('title', label)
        .html(label)
        .click(function() {
            applyAssignmentFilter($(this), [className]);
        });

    let elemBars = $('<div></div>').appendTo(elemRow).addClass('comparison-bars').addClass('report-bars');

    insertAssignmentBars(elemBars, items, [className]);

}
function insertAssignmentBars(elemParent, items, filterClasses) {

    for(let status of assignmentStatusKeys) {

        let count = items.filter(item => item.status === status).length;

        if(count === 0) continue;

        let elemBar = $('<div></div>').appendTo(elemParent)
            .addClass('report-bar')
            .addClass('button')
            .addClass(status)
            .css('flex', count)
            .click(function() {
                applyAssignmentFilter($(this), filterClasses.concat(['assign-' + status]));
            });

        $('<div></div>').appendTo(elemBar).addClass('label').html(assignmentStatusLabels[status]);
        $('<div></div>').appendTo(elemBar).addClass('value').html(count);

    }

}
// Filters the EBOM by the classes and highlights matching instances in the viewer :
// assigned instances in red, instances of the same item numbers which are not assigned yet in blue (possible matches).
// Clicking the same element again resets the filter.
function applyAssignmentFilter(elemClicked, classes) {

    let selected = elemClicked.hasClass('selected');

    $('#assignment .selected').removeClass('selected');
    clearAssignmentSelection();

    settings.ecad.panelContentFilterClasses = selected ? [] : classes;
    filterPanelContent('ecad');

    if(selected) {
        viewerResetSelection();
        return;
    }

    elemClicked.addClass('selected');

    let items    = assignment.items.filter(item => classes.every(className => item.elemRow.hasClass(className)));
    let assigned = getAssignedInstanceKeys();
    let red      = [];
    let blue     = [];

    for(let item of items) {
        if(item.status === 'linked') red.push(item.partNumber + '|' + item.entry.locViewer);
        else blue.push(item.partNumber);
    }

    showAssignmentInstances(function(dataInstance) {
        let key = dataInstance.partNumber + '|' + dataInstance.instancePath;
        if(red.includes(key)) return 'red';
        if(blue.includes(dataInstance.partNumber) && !assigned.includes(key)) return 'blue';
        return '';
    });

}
// Keys (item number and instance path) of all valid assignments
function getAssignedInstanceKeys() {

    return assignment.items.filter(item => item.status === 'linked').map(item => item.partNumber + '|' + item.entry.locViewer);

}
// Displays only instances for which the function returns 'red' (highlighted) or 'blue' (possible match)
function showAssignmentInstances(getColor) {

    let [ viewerInstance, viewer, proceed ] = getViewerInstanceRunning(undefined, true);

    if(!proceed) return;

    let dbIds = [];

    viewerInstance.disableSelectEvent = true;

    viewer.hideAll();
    viewer.clearThemingColors();
    viewer.clearSelection();

    for(let dataInstance of viewerInstance.dataInstances) {

        let color = getColor(dataInstance);

        if(color === '') continue;

        dbIds.push(dataInstance.dbId);
        viewer.show(dataInstance.dbId);
        viewer.setThemingColor(dataInstance.dbId, (color === 'red') ? colorModelHighlighted : colorModelSelected, null, true);

    }

    for(let hiddenInstance of viewerInstance.hiddenInstances) viewer.hide(hiddenInstance.dbId);

    viewerClearSelectionTags(viewerInstance);
    if(dbIds.length > 0) viewer.fitToView(dbIds);

    viewerInstance.disableSelectEvent = false;

}


// Click on an EBOM entry : Display instances with the same item number in the viewer, the assigned one in red
function selectAssignmentRow(elemRow) {

    let item = assignment.items.find(item => item.elemRow[0] === elemRow[0]);

    if(isBlank(item)) {
        clearAssignmentSelection();
        return;
    }

    assignment.selected = item;

    displayAssignmentSelection();

}
function displayAssignmentSelection() {

    let item      = assignment.selected;
    let instances = viewerGetComponentsInstances([item.partNumber])[0].instances;

    showAssignmentInstances(function(dataInstance) {
        if(dataInstance.partNumber !== item.partNumber) return '';
        if((item.status === 'linked') && (dataInstance.instancePath === item.entry.locViewer)) return 'red';
        return 'blue';
    });

         if(instances.length === 0   ) showAssignmentMessage('There is no instance of ' + item.partNumber + ' in the viewer.');
    else if(item.status === 'linked' ) showAssignmentMessage('');
    else if(item.status === 'invalid') showAssignmentMessage('The assigned instance does not exist anymore, click on the matching instance in the viewer.');
    else                               showAssignmentMessage('This instance is not mapped yet, click on the matching instance in the viewer.');

}
function clearAssignmentSelection() {

    assignment.selected = null;
    showAssignmentMessage('');

}
function showAssignmentMessage(text) {

    let elemMessage = $('#assignment-message');

    if(elemMessage.length === 0) elemMessage = $('<div></div>').appendTo($('#viewer')).attr('id', 'assignment-message');

    if(text === '') elemMessage.addClass('hidden'); else elemMessage.removeClass('hidden').html(text);

}


// Click on an instance in the viewer : Assign it to the selected EBOM entry
function onViewerSelectionChangedDone(viewerInstance, partNumbers, event) {

    if(!$('body').hasClass('mode-assignment')) return;
    if(isBlank(assignment.selected)) return;
    if(event.dbIdArray.length !== 1) return;

    let item         = assignment.selected;
    let dataInstance = getAssignmentDataInstance(viewerInstance, event.dbIdArray[0]);

    if(isBlank(dataInstance)) return;

    if(dataInstance.partNumber !== item.partNumber) {
        showAssignmentMessage('The selected instance is ' + dataInstance.partNumber + ', please select an instance of ' + item.partNumber + '.');
        return;
    }

    if((item.status === 'linked') && (item.entry.locViewer === dataInstance.instancePath)) {
        displayAssignmentSelection();
        return;
    }

    saveAssignment(item, dataInstance);

}
// The clicked node may be a child of the node representing the component instance
function getAssignmentDataInstance(viewerInstance, dbId) {

    let tree = viewerInstance.viewer.model.getInstanceTree();

    while(!isBlank(dbId) && dbId > 0) {
        let dataInstance = viewerInstance.dataInstances.find(dataInstance => dataInstance.dbId === dbId);
        if(!isBlank(dataInstance)) return dataInstance;
        dbId = tree.getNodeParentId(dbId);
    }

    return null;

}
// Finds the parent of the item in the MBOM matching the path of the instance in the viewer
function getMBOMParent(dataInstance) {

    let parts = settings.mcad.bomPartsList.filter(part => part.partNumber === dataInstance.partNumber);
    let match = parts.find(part => part.path === dataInstance.pathNumbers) || parts[0];

    if(isBlank(match)) return null;

    return { link : match.linkParent, partNumber : match.parent };

}
function getAssignmentGridFieldType(fieldId) {

    let column = assignment.columns.find(column => column.fieldId === fieldId);

    if(isBlank(column)) return null;

    switch(column.type?.title) {
        case 'Single Selection' : return 'single-select';
        case 'Integer'          : return 'integer';
        default                 : return 'string';
    }

}
function saveAssignment(item, dataInstance) {

    if(isBlank(links.loc)) {
        showAssignmentMessage('The context record does not provide a grid for the assignments, please select a record in field ' + config.workspaces.context.fieldIds.loc + '.');
        return;
    }

    let fieldIds = getAssignmentFieldIds();
    let parent   = getMBOMParent(dataInstance);
    let values   = [
        { fieldId : fieldIds.partNumber, value : item.partNumber },
        { fieldId : fieldIds.tag       , value : item.tag },
        { fieldId : fieldIds.title     , value : item.title },
        { fieldId : fieldIds.locViewer , value : dataInstance.instancePath },
        { fieldId : fieldIds.linkMCAD  , value : isBlank(parent) ? '' : parent.link }
    ];
    let data = [];

    // Only write fields existing in the grid
    for(let value of values) {
        let type = getAssignmentGridFieldType(value.fieldId);
        if(type !== null) data.push({ fieldId : value.fieldId, type : type, value : value.value });
    }

    let entry  = item.entry;
    let isNew  = isBlank(entry);
    let params = { link : links.loc, data : data };

    if(!isNew) params.rowId = entry.rowId;

    showAssignmentMessage('Saving assignment...');

    $.post(isNew ? '/plm/add-grid-row' : '/plm/update-grid-row', params, function(response) {

        if(response.error) {
            showErrorMessage('Error when saving assignment', response.data.message);
            displayAssignmentSelection();
            return;
        }

        if(isNew) {
            entry = { rowId : String(response.data).split('/').pop(), partNumber : item.partNumber, tag : item.tag };
            assignment.entries.push(entry);
        }

        entry.locViewer  = dataInstance.instancePath;
        entry.linkParent = isBlank(parent) ? '' : parent.link;

        let elemRow = item.elemRow;

        updateAssignment();

        assignment.selected = assignment.items.find(item => item.elemRow[0] === elemRow[0]);

        displayAssignmentSelection();

    });

}



// // Prevent the browser from opening dropped files.
// ["dragenter", "dragover", "dragleave", "drop"].forEach(eventName => {
//     dropZone.addEventListener(eventName, event => {
//         event.preventDefault();
//         event.stopPropagation();
//     });
// });

// Highlight drop zone when files are dragged over it.
// ["dragenter", "dragover"].forEach(eventName => {
//     dropZone.addEventListener(eventName, () => {
//         dropZone.classList.add("drag-over");
//     });
// });

// Remove highlighting.
// ["dragleave", "drop"].forEach(eventName => {
//     dropZone.addEventListener(eventName, () => {
//         dropZone.classList.remove("drag-over");
//     });
// });

// Handle dropped files.
// dropZone.addEventListener("drop", event => {

//     const files = event.dataTransfer.files;

//     handleFiles(files);
// });

// // Allow clicking on drop zone.
// dropZone.addEventListener("click", () => {
//     fileInput.click();
// });


// // Handle files selected using file chooser.
// fileInput.addEventListener("change", event => {

//     handleFiles(event.target.files);

// });


function handleFiles(files) {


    // Convert FileList into normal array.
    const filesArray = Array.from(files);

    // Extract filenames.
    fileNames = filesArray.map(file => file.name);

    console.log("Filenames:", fileNames);


    
    

    for (const file of filesArray) {
        const isCsv = ((file.type === 'text/csv') || file.name.toLowerCase().endsWith('.csv'));

        if (isCsv) parseCSV(file);
        else mergeFile(file);
            
    }

    // displayFiles(fileNames);


    // You can now call your own function:
    // filesDropped(fileNames);
}

async function parseCSV(file) {
const csvContent = await file.text();

            console.log(`CSV content of ${file.name}:`);
            console.log(csvContent);

            // processCsv(file.name, csvContent);

}


function displayFiles(names) {

    fileListElement.innerHTML = "";

    names.forEach(name => {

        const listItem = document.createElement("li");

        listItem.textContent = name;

        fileListElement.appendChild(listItem);
    });
}


function filesDropped(names) {

    // This is where you receive the filenames.
    console.log("Received filenames:", names);

    // Example:
    //
    // sendToServer(names);
}


function mergeFile(file) {

    console.log(file);
    console.log(file.name);

    let isNew = true;

    for(let attachment of settings['ecad-import-files'].data) {

        console.log(attachment);
        if(attachment.name === file.name) {
            isNew = false;
        }

    }

    let elemList = $('#ecad-import-files-content');

    if(isNew) {


        let elemImport = $('<div></div>').appendTo(elemList)
            .addClass('file-import')
            .html(file.name);

    }


}
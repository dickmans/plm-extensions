let links            = {};
let completionEvents = { landing : false, viewer : false, ebom : false, pbom : false, mbom : false, colMBD : false };
let picklistOptions  = { make : '', buy : '', stock : '', empty : '--'};
let fieldIds         = { items   : {}, pbom : {}, mbom : {} };
let wsConfig         = { context : {}, pbom : {}, mbom : {}, proc : {}, prod : {} };
let partsListEBOM  = null;


// TODO : Double-click opens item summary for bom elements
// TODO : Dashboard Filtering

// TODO : Visual comparison of quantities in sourcing list tab
// TODO : Return to home
// TODO : Excel Export of Sourcing List
// TODO : color items in Viewer by procurement type
// TODO : Save progress indicator
// TODO : Download Panel on right hand side (per configuration setting in settings file)
// TODO : In Sourcing list indicate differences from Base BOM (ie items that got removed)
// TODO : Filter new items (Unreleased)
// TODO : EBOM : Mass Edit Procurement Type


$(document).ready(function() {

    setApplicationLabels();
    setDefaults();
    setUIEvents();
    insertMenu();
    appendOverlay(true);

    const picklistId   = config.picklistMakeBuy.id || 'CUSTOM_LOOKUP_ITEM_MAKE_OR_BUY';
    const linkPicklist = '/api/v3/lookups/' + picklistId;
 
    let requests  = [ 
        $.get('/services/chrome'),
        $.get('/plm/picklist', { link : linkPicklist, useCache : true }) 
    ];

    getFeatureSettings('mebom', requests, function(responses) {

        dataContextMenu = responses[0];

        for(let option of responses[1].data.items) {

                 if(option.title === config.picklistMakeBuy.values.make ) picklistOptions.make  = option.link;
            else if(option.title === config.picklistMakeBuy.values.buy  ) picklistOptions.buy   = option.link;
            else if(option.title === config.picklistMakeBuy.values.stock) picklistOptions.stock = option.link;

        }
               
        if(urlParameters.link === '') setLandingPage();
        else openItem(urlParameters.link);

    });

});


// Set UI controls
function setApplicationLabels() {

    $('#tab-ebom').html(config.labels.tabMakeBuyDefiniton     || 'Make/Buy Analysis'    );
    $('#tab-pbom').html(config.labels.tabProcurementBOM       || 'Procurement BOM'      );
    $('#tab-mbom').html(config.labels.tabProductionBOM        || 'Production BOM'       );
    $('#tab-pprc').html(config.labels.tabProcurementProcesses || 'Procurement Processes');
    $('#tab-mprc').html(config.labels.tabProductionOrders     || 'Production Orders'    );

}
function setDefaults() {

    fieldIds.items.makeBuy     = config?.workspaces?.items?.fieldIs?.makeBuy || 'MAKE_OR_BUY';

    fieldIds.pbom.item     = config?.workspaces?.procurementBOM?.grid?.fieldIs?.item     || 'ITEM';
    fieldIds.pbom.revision = config?.workspaces?.procurementBOM?.grid?.fieldIs?.revision || 'ITEM_REV';
    fieldIds.pbom.root     = config?.workspaces?.procurementBOM?.grid?.fieldIs?.root     || 'ITEM_ROOT';
    fieldIds.pbom.number   = config?.workspaces?.procurementBOM?.grid?.fieldIs?.number   || 'ITEM_NUMBER';
    fieldIds.pbom.qtyEBOM  = config?.workspaces?.procurementBOM?.grid?.fieldIs?.qtyEBOM  || 'QUANTITY_REQUIRED';
    fieldIds.pbom.quantity = config?.workspaces?.procurementBOM?.grid?.fieldIs?.quantity  || 'QUANTITY_REQUESTED';
    fieldIds.pbom.dateEBOM = config?.workspaces?.procurementBOM?.grid?.fieldIs?.dateEBOM || 'BOM_DATE';
    fieldIds.pbom.process  = config?.workspaces?.procurementBOM?.grid?.fieldIs?.process  || 'PROCUREMENT_PROCESS';
    
    fieldIds.mbom.item     = config?.workspaces?.productionBOMs?.grid?.fieldIs?.item     || 'ITEM';
    fieldIds.mbom.revision = config?.workspaces?.productionBOMs?.grid?.fieldIs?.revision || 'ITEM_REV';
    fieldIds.mbom.root     = config?.workspaces?.productionBOMs?.grid?.fieldIs?.root     || 'ITEM_ROOT';
    fieldIds.mbom.number   = config?.workspaces?.productionBOMs?.grid?.fieldIs?.number   || 'ITEM_NUMBER';
    fieldIds.mbom.qtyEBOM  = config?.workspaces?.productionBOMs?.grid?.fieldIs?.qtyEBOM  || 'QUANTITY_REQUIRED';
    fieldIds.mbom.quantity = config?.workspaces?.productionBOMs?.grid?.fieldIs?.quantity || 'QUANTITY_REQUESTED';
    fieldIds.mbom.dateEBOM = config?.workspaces?.productionBOMs?.grid?.fieldIs?.dateEBOM || 'BOM_DATE';
    fieldIds.mbom.process  = config?.workspaces?.productionBOMs?.grid?.fieldIs?.process  || 'PRODUCTION_ORDER';

}
function setUIEvents() {

    // Header Toolbar Buttons
    $('#home').click(function() {
    });   
    $('#toggle-dashboard').click(function() {
        $('body').toggleClass('no-dashboard');
        $(this).toggleClass('toggle-on').toggleClass('toggle-off');
        viewerResize(200);
    });          
    $('#layout').change(function() {
        $('body').removeClass('layout-viewer-left')
            .removeClass('layout-viewer-top')
            .removeClass('layout-viewer-float')
            .removeClass('layout-viewer-off');
        $('body').addClass('layout-viewer-' + $(this).val());
        viewerResize(200);
    });
    $('#toggle-details').click(function() {
        $('body').toggleClass('no-details');
        $(this).toggleClass('toggle-on').toggleClass('toggle-off');
        viewerResize(200);
        setDetailsPanel();
    });    

    
    // Dashboard
    $('.bar').click(function(e) {
        e.stopPropagation();
        const isSelected = $(this).hasClass('selected');
        $('#dashboard .selected').removeClass('selected');
        if(!isSelected) $(this).addClass('selected'); else resetDashboardFilters();
    });
    $('.counters').click(function(e) {
        e.stopPropagation();
        const isSelected = $(this).hasClass('selected');
        $('#dashboard .selected').removeClass('selected');
        if(!isSelected) $(this).addClass('selected'); else resetDashboardFilters();
    });
    $('.counter').click(function(e) {
        e.stopPropagation();
        const isSelected = $(this).hasClass('selected');
        $('#dashboard .selected').removeClass('selected');
        if(!isSelected) $(this).addClass('selected'); else resetDashboardFilters();
    });

  

    // Tabs
    $('#tabs').children().click(function() {
        clickTab($(this));
    });



    // $('#home').click(function(e) {
    //     updateURLLink();
    //     setLandingPage();
    //     removeContextMenuEntries();
    //     $('body').removeClass('screen-main').addClass('screen-landing');
    //     $('#header-subtitle').html('').addClass('hidden');
    // });
    // $('#excel-export').click(function(e) {
    //     e.stopPropagation();

    //     $('#overlay').show();

    //     let sheets = [];

    //     for(let workspace of workspaces) {
    //         sheets.push({ 
    //             type      : 'grid',
    //             link      : workspace.link,
    //             name      : workspace.label,
    //             color     : colors.list[workspace.colorIndex].split('#')[1],
    //             fieldsIn  : workspace.fieldsIn || [],
    //             fieldsEx  : workspace.fieldsEx || [],
    //             colWidths : []
    //         });
    //     }

    //     $.post('/plm/excel-export', {
    //         fileName   : config.exportFileName + ' ' + urlParameters.title.split(' - ')[0] + '.xlsx',
    //         sheets     : sheets
    //     }, function(response) {
    //         $('#overlay').hide();
    //         let url = document.location.href.split('/instances')[0] + '/' + response.data.fileUrl;
    //         document.getElementById('frame-download').pbom = url;
    //     });
        
    // });



    // Deselect grid item
    // $('body').click(function(e) {
    //     // TODO : Deselect grid row item
    //     let elemGrid = $(e.target).closest('table.grid');
    //     if(elemGrid.length === 0) {
    //         // viewerResetSelection();
    //         // applyViewerColors();
    //         // insertDetails(links.ebom, paramsDetails);
    //         // $('*').removeClass('highlighted');
    //         // $('#mcad').find('.selected').removeClass('selected');
    //         // gridResetSelection('ecad');
    //     }
    // });


}
function clickTab(elemClicked) {

    elemClicked.addClass('selected');
    elemClicked.siblings().removeClass('selected');

    const index = elemClicked.index() + 0;
    $('#contents').children().addClass('hidden');
    $('#contents').children().eq(index).removeClass('hidden');

}
function disableControlsAtStartup() {

    $('#layout').addClass('disabled');

}
function enableControlsUponCompletion() {

    if(!completionEvents.ebom   ) return;
    if(!completionEvents.viewer) return;
    
    $('#layout').removeClass('disabled');

}
function onViewerSelectionChanged(event) {

    if(viewerHideSelected(event)) return;

    viewerGetSelectedPartNumber(event, function(partNumber) {
        let selection = bomDisplayItemByPartNumber(partNumber);
        if(selection.links.length > 0) {
            links.selected = selection.links[0];
            setDetailsPanel();
        }
    });

}


// Dashboard Functionality
function filterEBOMByClassName(classNames) {

    settings['ebom'].panelContentFilterClasses = classNames.split(',');

    let partNumbers = [];

    $('#ebom-tbody').children().each(function() {

        let visible    = true;
        let elemItem   = $(this);
        let partNumber = elemItem.attr('data-part-number');

        for(let className of settings['ebom'].panelContentFilterClasses) {
            if(!elemItem.hasClass(className)) {
                visible = false;
                break;
            }
        }

        if(visible) {
            if(!partNumbers.includes(partNumber)) {
                partNumbers.push(partNumber);
            }
        }

    });

    
    filterPanelContent('ebom');
    viewerSelectModels(partNumbers);

}
function resetDashboardFilters() {

    settings['ebom'].panelContentFilterClasses = [];

    filterPanelContent('ebom');
    viewerResetSelection();
}


// Landing Page
function setLandingPage() {

    if(completionEvents.landing) return;

    let paramsLandingViews             = config.panels.landingViews;
        paramsLandingViews.id          = 'views';
        paramsLandingViews.onClickItem = function(elemClicked) { openItem(elemClicked.attr('data-link')); }
    
    let paramsLandingBookmarks             = config.panels.landingBookmarks;
        paramsLandingBookmarks.id          = 'bookmarks';
        paramsLandingBookmarks.onClickItem = function(elemClicked) { openItem(elemClicked.attr('data-link')); }     

    let wsIdContext = urlParameters.wsId || common.workspaceIds.equipments;

    insertWorkspaceViews(wsIdContext, paramsLandingViews );
    insertBookmarks     (paramsLandingBookmarks);

    completionEvents.landing = true;

}



// Start Editor for context / selected item
function openItem(link) {

    insertContextMenuEntries(link);
    disableControlsAtStartup();
    appendOverlay(false);
    updateURLLink(link);

    links.context  = link;
    links.selected = link;
    links.details  = '';

    completionEvents.viewer  = false;
    completionEvents.ebom    = false;
    completionEvents.pbom    = false;
    completionEvents.mbom    = false;
    completionEvents.colMBD  = false;

    const fieldIdEBOM = config.contextFieldIds.engineeringBOM || 'ENGINEERING_BOM';
    const fieldIdPBOM = config.contextFieldIds.procurementBOM || 'PROCUREMENT_BOM';
    const fieldIdMBOM = config.contextFieldIds.productionBOM  || 'PRODUCTION_BOM';

    let requests = [ 
        $.get('/plm/details' , { link : link }),
        $.get('/plm/sections', { link : link, useCache : true }),
        $.get('/plm/fields'  , { link : link, useCache : true }),
    ];

    const paramsBOM = Object.assign(config.panels.insertBOM, {
        id              : 'ebom',
        singleToolbar   : 'actions',
        hideHeader      : true,
        viewerSelection : true,
        onClickItem     : function(elemClicked) { selectBOMItem(elemClicked); },
        afterCompletion : function(id, data) { afterEBOMCompletion(id, data) }
    });
    
    const paramsGridPBOM = Object.assign(config.panels.insertGridProcurementBOM, {
        id               : 'pbom',
        singleToolbar    : 'actions',
        // editable         : false,
        multiSelect      : true,
        hideHeader       : true,
        hideButtonCreate     : true,
        hideButtonClone      : true,
        hideButtonDisconnect : true,
        onClickItem      : function(elemClicked) { selectGridItem('pbom', elemClicked); },        
        afterCompletion  : function(id, data) { afterPBOMCompletion(id, data) }
    });

    const paramsGridMBOM = Object.assign(config.panels.insertGridProductionBOM, {
        id               : 'mbom',
        singleToolbar    : 'actions',
        editable         : false,        
        multiSelect      : true,
        hideHeader       : true,
        hideButtonCreate     : true,
        hideButtonClone      : true,
        hideButtonDisconnect : true,
        onClickItem      : function(elemClicked) { selectGridItem('mbom', elemClicked); },  
        afterCompletion  : function(id, data) { afterMBOMCompletion(id, data) }
    });

    const paramsProcurementProceses = Object.assign(config.panels.insertResultsProcurementProcess, {
        id            : 'pprc',
        singleToolbar : 'actions',
        multiSelect   : true,
        hideHeader    : true,
        onClickItem   : function(elemClicked) { selectResultsItem(elemClicked); },        
    });

    const paramsProductionOrders = Object.assign(config.panels.insertResultsProductionOrders, {
        id            : 'mprc',
        singleToolbar : 'actions',
        multiSelect   : true,
        hideHeader    : true,
        onClickItem   : function(elemClicked) { selectResultsItem(elemClicked); },        
    });

    $('#tabs').children().first().click();

    Promise.all(requests).then(function(responses) {

        printResponsesErrorMessagesToConsole(responses);

        urlParameters.title          = responses[0].data.title;
        wsConfig.context.sections    = responses[1].data;
        wsConfig.context.workspaceId = links.context.split('/')[4];
        wsConfig.proc.workspaceId    = paramsProcurementProceses.workspaceId.toString();
        wsConfig.prod.workspaceId    = paramsProductionOrders.workspaceId.toString();

        links.ebom = getSectionFieldValue(responses[0].data.sections, fieldIdEBOM, '', 'link');
        links.pbom = getSectionFieldValue(responses[0].data.sections, fieldIdPBOM, '', 'link');
        links.mbom = getSectionFieldValue(responses[0].data.sections, fieldIdMBOM, '', 'link');

        $('body').addClass('screen-main').removeClass('screen-landing');
        $('#header-subtitle').html(urlParameters.title).removeClass('hidden');
        $('#overlay').hide();

        for(let field of responses[2].data) {

            const fieldId = field.__self__.split('/').pop();
            
            if(fieldId === fieldIdPBOM) {
                wsConfig.pbom.workspaceId = field.picklistFieldDefinition.split('/')[4];
            } else if(fieldId === fieldIdMBOM) {
                wsConfig.mbom.workspaceId = field.picklistFieldDefinition.split('/')[4];
            }

        }

        insertViewer(links.ebom, { 
            cacheInstances  : true,
            features        : config.viewerFeatures,
            afterCompletion : function(id) { afterViewerCompletion(id); }
        });

        console.log(wsConfig);

        insertBOM(links.ebom, paramsBOM);

        createMissingItem({
            link             : links.pbom, 
            workspaceId      : wsConfig.pbom.workspaceId, 
            fieldIdContext   : config.workspaces.procurementBOMs.fieldIds.context, 
            newDefaultValues : config.workspaces.procurementBOMs.newDefaultValues, 
            fieldIdNew       : fieldIdPBOM
        }, function(link) {
            links.pbom = link;
            insertGrid(links.pbom, paramsGridPBOM);
        });

        createMissingItem({
            link             : links.mbom, 
            workspaceId      : wsConfig.mbom.workspaceId, 
            fieldIdContext   : config.workspaces.productionBOMs.fieldIds.context, 
            newDefaultValues : config.workspaces.productionBOMs.newDefaultValues, 
            fieldIdNew       : fieldIdMBOM
        }, function(link) {
            links.mbom = link;
            insertGrid(links.mbom, paramsGridMBOM);            
        });

        insertResults(paramsProcurementProceses.workspaceId, [{
            field      : config.workspaces.procurementProcesses.fieldIds.context, 
            type       : 0, 
            comparator : 'is', 
            value      : urlParameters.title
        }], paramsProcurementProceses);

        insertResults(paramsProductionOrders.workspaceId, [{
            field      : config.workspaces.productionOrders.fieldIds.context, 
            type       : 0, 
            comparator : 'is', 
            value      : urlParameters.title
        }], paramsProductionOrders);

    });

}
async function createMissingItem({link, workspaceId, fieldIdContext, newDefaultValues = [], fieldIdNew = ''}, callback) {

    if(link !== '') {
        callback(link);
        return;
    }

    const responses = await Promise.all([
        $.get('/plm/sections', { wsId : workspaceId, useCache : true }),
        $.get('/plm/fields'  , { wsId : workspaceId, useCache : true })
    ]);

    const params = {
        wsId     : workspaceId,
        sections : responses[0].data,
        fields   : [{
            fieldId : fieldIdContext, value : { link : links.context }
        }]
    }

    for(const defaultValue of newDefaultValues) {
        params.fields.push({ fieldId : defaultValue[0], value : defaultValue[1] });     
    }

    await addDerivedFieldsValuesToPayload(params.fields, workspaceId, responses[1].data, {
        'EQUIPMENT' : links.context
    });

    $.post('/plm/create', params, function(response) {
        printResponseErrorMessagesToConsole(response);
        link = response.data.split('.autodeskplm360.net')[1];
        if(!isBlank(links.context)) {
            $.post('/plm/edit', {
                link     : links.context,
                sections : wsConfig.context.sections,
                fields   : [{
                    fieldId : fieldIdNew,
                    value   : link
                }]
            });
        }        
        callback(link);
    });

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



// Make / Buy Definition
function afterEBOMCompletion(id, data) {  

    const actionSetDefaults   = config.labels.actionSetDefaults   || 'Set Default Procurement Types';
    const actionSaveMBChanges = config.labels.actionSaveMBChanges || 'Save Make / Buy Changes';

    let elemActionSetDefaults = $('#mbd-action-set-defaults');
    let elemActionSaveChanges = $('#mbd-action-save-changes');

    partsListEBOM = data.bomPartsList;

    if(elemActionSetDefaults.length === 0) {
        $('<div></div>').prependTo($('#ebom-actions'))
            .attr('id', 'mbd-action-set-defaults')
            .attr('title', 'Applies standard procurement type (if not set yet) to match Make/Buy of item details')
            .addClass('button')
            .html(actionSetDefaults)
            .click(function() { setDefaultProcurementType(); });
    }

    if(elemActionSaveChanges.length === 0) {
        $('<div></div>').prependTo($('#ebom-actions'))
            .attr('id', 'mbd-action-save-changes')
            .addClass('button')
            .addClass('default')
            .addClass('disabled')
            .html(actionSaveMBChanges)
            .click(function() {
                saveMBDChanges();
            });
    } else elemActionSaveChanges.addClass('disabled');

    completionEvents.ebom = true;

    let counters    = [0, 0, 0, 0, 0, 0];
    let leadTimeMax = 0;
    let index       = 0;

    for(let part of partsListEBOM) {

        let elemItem = $('#ebom-tbody').children().eq(index - 1);
        
        if(part.revision === 'WIP') {
            counters[0]++;
            if(part.details.SUPPLIER == null) { counters[1]++; elemItem.addClass('unreleased-no-supplier'); }
            if(part.details.MAKE_OR_BUY == 'Make') { counters[2]++; elemItem.addClass('unreleased-make'); }
            elemItem.addClass('unreleased');
        }

        index++;
        
        if(part.details.LONG_LEAD_TIME == 'Yes') {
            counters[3]++;
            elemItem.addClass('long-lead-time');
            if(part.details.SUPPLIER == null) { 
                counters[5]++; 
                elemItem.addClass('long-lead-time-no-supplier'); 
            }
        }
        
        if(part.details.LEAD_TIME != null) {
            if(part.details.LEAD_TIME > leadTimeMax) leadTimeMax = part.details.LEAD_TIME;
        }

    }

    index = 0;

    for(let part of partsListEBOM) {

        let elemItem = $('#ebom-tbody').children().eq(index - 1);

        if(part.details.LEAD_TIME != null) {
            if(part.details.LEAD_TIME > (leadTimeMax * 0.7)) {
                counters[4]++;
                elemItem.addClass('long-lead-time-top'); 
            }
        }

        index++;

    }    

    $('#number-unreleased'         ).html(counters[0]);
    $('#number-unreleased-supplier').html(counters[1]);
    $('#number-unreleased-make'    ).html(counters[2]);
    $('#number-llt'                ).html(counters[3]);
    $('#number-llt-top'            ).html(counters[4]);
    $('#number-llt-suppliers'      ).html(counters[5]);

    insertMBDColumn();
    insertQtyComparisonColumn('pbom');
    insertQtyComparisonColumn('mbom');
    enableControlsUponCompletion();

}
function afterPBOMCompletion(id, data) {

    if(settings.pbom.isReload) return;

    let elemActionExport = $('#pbom-action-export');
    let elemActionCreate = $('#pbom-action-create');

    if(elemActionExport.length === 0) {
        $('<div></div>').prependTo($('#pbom-actions'))
            .attr('id', 'pbom-action-export')
            .addClass('button')
            .addClass('with-icon')
            .addClass('icon-download')
            .html('Excel Export');
    }

    if(elemActionCreate.length === 0) {
        $('<div></div>').prependTo($('#pbom-actions'))
            .attr('id', 'pbom-action-create')
            .addClass('button')
            .addClass('with-icon')
            .addClass('icon-create')
            // .addClass('single-select-action')
            .addClass('multi-select-action')
            .html('New Process')
            .click(function() {
                const params = Object.assign(config.panels.insertCreateProcurementProcess, {
                    id : 'create',
                    createContextItem : links.context,
                    createContextItemField : 'EQUIPMENT',
                    afterCreation : function(createId, createLink, data, contextId) { afterProcurementProcessCreation(createId, createLink, data, contextId); }
                });
                insertCreate(null, params.workspaceIds, params);
            });
    }

    completionEvents.pbom = true;

    let counters        = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    let lltSuppliers    = [];
    let allSuppliers    = [];
    let suppliedItems   = [];
    let dueConfirmation = [];

    for(let row of data.rows) {

        console.log(row);

        // const process  = getGridRowValue(row, 'PROCUREMENT_PROCESS' , '', 'title');
        const progress  = getGridRowValue(row, 'PROCUREMENT_PROGRESS', '', 'title');
        const supplier = getGridRowValue(row, 'SUPPLIER'            , '', 'title');
        const llt       = getGridRowValue(row, 'LONG_LEAD_TIME'      , '');
        
        // if(process === '') counters[0]++;

        switch(progress) {

            case '':          counters[0]++; break;
            case 'Submitted': counters[1]++; break;
            case 'Confirmed': counters[2]++; break;
            case 'Completed': counters[3]++; break;


        }

        if(llt == 'Yes') {
            if(progress === '') counters[4]++;
            if(supplier !== '') {
                if(!lltSuppliers.includes(supplier)) counters[5]++;
            }
        }

        if(supplier !== '') {
            let index = allSuppliers.indexOf(supplier);
            if(index < 0) {
                counters[6]++;
                allSuppliers.push(supplier);
                suppliedItems.push(1);
                dueConfirmation.push((progress !== 'Confirmed') && (progress !== 'Completed'));
            } else {
                suppliedItems[index]++;
                if(!dueConfirmation[index]) {
                    dueConfirmation[index] = (progress !== 'Confirmed') && (progress !== 'Completed');
                }
            }
        }

    }

    let maxSupplies = 0;

    for(let entry of suppliedItems) {
        if(entry > maxSupplies) maxSupplies = entry;
    }
    for(let entry of suppliedItems) {
        if(entry > (maxSupplies * 0.7)) counters[7]++;
    }


    $('#number-po-missing'   ).html(counters[0]);
    $('#number-po-submitted' ).html(counters[1]);
    $('#number-po-confirmed' ).html(counters[2]);
    $('#number-po-completed' ).html(counters[3]);
    $('#number-llt-no-po    ').html(counters[4]);
    // $('#number-llt-suppliers').html(counters[5]);
    $('#number-suppliers-all').html(counters[6]);
    $('#number-suppliers-all').html(counters[6]);
    $('#number-suppliers-top').html(counters[7]);
    $('#number-suppliers-due').html(counters[8]);

    insertMBDColumn();
    insertQtyComparisonColumn(id);

}
function afterMBOMCompletion(id, data) {

    completionEvents.mbom = true;

    insertMBDColumn();

}
function insertMBDColumn() {

    if(!completionEvents.ebom) return;
    if(!completionEvents.pbom) return;
    if(!completionEvents.mbom) return;
    
    if(completionEvents.colMBD) return;

    $('#overlay').hide();

    const labelType  = config.labels.columnProcurementType || 'Procurement Type';
    const labelEmpty = config.picklistMakeBuy.values.empty || '--';
    const labelMake  = config.picklistMakeBuy.values.make  || 'Make';
    const labelBuy   = config.picklistMakeBuy.values.buy   || 'Buy';
    const labelStock = config.picklistMakeBuy.values.stock || 'Stock';

    let elemTHFirst = $('#ebom-thead-row').children('.tree-first-col');

    $('<th></th>').insertAfter(elemTHFirst).addClass('mbd-separator');
    // $('<th></th>').insertAfter(elemTHFirst).addClass('mbd-highlight');
    // $('<th></th>').insertAfter(elemTHFirst).addClass('mbd-selector').html(labelType);
    $('<th></th>').insertAfter(elemTHFirst).addClass('mbd-qty-all').html('Qty Total');
    $('<th></th>').insertAfter(elemTHFirst).addClass('mbd-qty-row').html('Qty Row');
    $('<th></th>').insertAfter(elemTHFirst).addClass('mbd-selector').html(labelType).attr('colspan', '2');
    $('<th></th>').insertAfter(elemTHFirst).addClass('mbd-separator');

    const elemTBody = $('#ebom-tbody');

    let quantitiesAll = {};

    for(let bomPart of partsListEBOM) {

        let id = 'item-' + bomPart.link.split('/')[6];

          if(quantitiesAll[id] == null) quantitiesAll[id] = bomPart.totalQuantity;
        else quantitiesAll[id] += bomPart.totalQuantity;

    }

    elemTBody.children().each(function() {

        const elemRow   = $(this);
        const linkBOM   = elemRow.attr('data-link');
        const elemFirst = elemRow.children('.tree-first-col').first();
        const itemId    = 'item-' + linkBOM.split('/')[6];
        const mbdEBOM   = partsListEBOM[$(this).index() + 1].details[config.workspaces.items.fieldIds.makeBuy];

        $('<td></td>').insertAfter(elemFirst).addClass('mbd-separator');
        let elemCellQtyAll    = $('<td></td>').insertAfter(elemFirst).addClass('mbd-qty-all').html(quantitiesAll[itemId]);
        let elemCellQtyRow    = $('<td></td>').insertAfter(elemFirst).addClass('mbd-qty-row').html(elemRow.attr('data-total-quantity'));
        let elemCellHighlight = $('<td></td>').insertAfter(elemFirst).addClass('mbd-highlight');
        let elemCellSelector  = $('<td></td>').insertAfter(elemFirst).addClass('mbd-selector');
        $('<td></td>').insertAfter(elemFirst).addClass('mbd-separator');

        $('<div></div>').appendTo(elemCellHighlight).addClass('icon').addClass('filled');

        let elemSelect = $('<select></select>').appendTo(elemCellSelector)
            .addClass('mbd-select')
            .addClass('button')
            .click(function(e) { e.stopPropagation(); })
            .on('change', function(e) {
                e.stopPropagation();
                changedMBD($(this));
            });

        $('<option></option>').appendTo(elemSelect).attr('value', ''                   ).html(labelEmpty);
        $('<option></option>').appendTo(elemSelect).attr('value', picklistOptions.make ).html(labelMake);
        $('<option></option>').appendTo(elemSelect).attr('value', picklistOptions.buy  ).html(labelBuy);
        $('<option></option>').appendTo(elemSelect).attr('value', picklistOptions.stock).html(labelStock);

        let valueMBD = '';

        for(let row of settings.pbom.rows) {

            const linkPBOM = getGridRowValue(row, fieldIds.pbom.item, '', 'link');

            if(linkBOM === linkPBOM) {
                valueMBD = 'buy';
                elemRow.attr('data-mbd-type', 'buy');
                elemSelect.val(picklistOptions.buy);
                setItemMBDClass(elemRow, picklistOptions.buy);
                if(mbdEBOM === labelBuy) elemRow.addClass('mbd-match'); else elemRow.addClass('mbd-mismatch'); 
                break;
            }

        }

        if(valueMBD === '') {

            for(let row of settings.mbom.rows) {

                const linkMBOM = getGridRowValue(row, fieldIds.mbom.item, '', 'link');

                if(linkBOM === linkMBOM) {
                    valueMBD = 'make';
                    elemRow.attr('data-mbd-type', 'make');
                    if(mbdEBOM === labelMake) elemRow.addClass('mbd-match'); else elemRow.addClass('mbd-mismatch'); 
                    elemSelect.val(picklistOptions.make);
                    setItemMBDClass(elemRow, picklistOptions.make);
                    break;
                }
            }            

        }

        if(valueMBD === '') {

            elemRow.addClass('mbd-missing');

        }

    });    

    updateDashboardCounters();
    completionEvents.colMBD = true;

}



// Compare required against requested quantity
function insertQtyComparisonColumn(id) {

    if(!completionEvents.ebom) return;
    if(!completionEvents[id] ) return;

    const elemTHeady = $('#' + id + '-thead');
    const elemTHItem = elemTHeady.find('th.field-id-' + fieldIds[id].item);

    // $('<th></th>').addClass('quantity-separator').insertAfter(elemTHItem);
    $('<th></th>').html('Quantity').insertAfter(elemTHItem);
    // $('<th></th>').addClass('quantity-separator').insertAfter(elemTHItem);

    $('#' + id + ' .content-item').each(function() {

        const elemRow  = $(this);
        const elemItem = elemRow.find('.field-id-' + fieldIds[id].item);
        const index    = elemRow.index();
        const data     = settings[id].rows[index];
        const qtyEBOM  = getGridRowValue(data, fieldIds[id].qtyEBOM, 0);
        const quantity = getGridRowValue(data, fieldIds[id].quantity, 0);

        let className = (qtyEBOM > quantity) ? 'quantity-comparison-lower' : (quantity > qtyEBOM) ? 'quantity-comparison-higher': 'quantity-comparison-match';

        let elemCell       = $('<td></td>').insertAfter(elemItem).addClass('quantity-comparison');
        let elemComparison = $('<div></div>').appendTo(elemCell);
        
        $('<div></div>').appendTo(elemComparison).addClass('source').html(qtyEBOM);
        $('<div></div>').appendTo(elemComparison).addClass('icon  ').html('➡︎');
        $('<div></div>').appendTo(elemComparison).addClass('target').html(quantity);

        // $('<td></td>').addClass('quantity-separator').insertBefore(elemCell);
        // $('<td></td>').addClass('quantity-separator').insertAfter(elemCell);

        elemRow.addClass(className);

    });

}



// Set default procurement type based on item details
function setDefaultProcurementType() {

    $('#ebom-tbody .content-item').each(function() {

        const elemSelect = $(this).find('.mbd-select');

        if(elemSelect.val() === '') {
            const item  = getBOMPartsListItem({ id : 'ebom', link : $(this).attr('data-link')});
            const value = item.details[fieldIds.items.makeBuy];

            switch(value) {

                case config.picklistMakeBuy.values.make  : elemSelect.val(picklistOptions.make); break;
                case config.picklistMakeBuy.values.buy   : elemSelect.val(picklistOptions.buy); break;
                case config.picklistMakeBuy.values.stock : elemSelect.val(picklistOptions.stock); break;

            }

            changedMBD(elemSelect);

        }

    });

    updateDashboardCounters();

}



// Update Procurement BOM based on MBD
function saveMBDChanges() {

    $('#overlay').show();

    const elemTBody = $('#ebom-tbody');

    let listP     = { mbd : [], all : [] };
    let listM     = { mbd : [], all : [] };
    let requests  = [];

    elemTBody.children().each(function() {

        const elemBOM  = $(this);
        const valueMBD = elemBOM.find('.mbd-select').val();
        const link     = elemBOM.attr('data-link');
        const bomPart  = partsListEBOM[$(this).index() + 1];

        bomPart.mbd = {};

        let index = 1;

        if(valueMBD === picklistOptions.buy) {

            index = listP.all.indexOf(link);

            if(index < 0) {

                bomPart.mbd = {
                    type     : valueMBD,
                    quantity : Number(elemBOM.attr('data-total-quantity')),
                    action   : 'add'
                }

                listP.mbd.push(bomPart)
                listP.all.push(link);
            }

        } else if(valueMBD === picklistOptions.make) {

            index = listM.all.indexOf(link);

            if(index < 0) {    

                bomPart.mbd = {
                    type     : valueMBD,
                    quantity : Number(elemBOM.attr('data-total-quantity')),
                    action   : 'add'
                }

                listM.mbd.push(bomPart)
                listM.all.push(link);

            }

        }

        if(index >= 0) bomPart.mbd.quantity += Number(elemBOM.attr('data-total-quantity'));


    });

    saveGrid('pbom', listP, requests, config.workspaces.procurementBOMs.grid.mapping);
    saveGrid('mbom', listM, requests, config.workspaces.productionBOMs.grid.mapping );

    Promise.all(requests).then(function(responses) {
        
        $('#mbd-action-save-changes').addClass('disabled');
        elemTBody.children().removeClass('changed');
        
        settings.pbom.isReload = true;
        settings.pbom.load();

        settings.mbom.isReload = true;
        settings.mbom.load();

        $('#overlay').hide();

    });

}
function saveGrid(id, list, requests, mapping) {

    for(let row of settings[id].rows) {

        const linkRow   = getGridRowLink(row);
        const linkItem  = getGridRowValue(row, fieldIds[id].item, '', 'link');
        const indexAll = list.all.indexOf(linkItem);

        if(indexAll < 0) {

            requests.push($.post('/plm/remove-grid-row', { link : linkRow }));

        } else {

            let bomPart = list.mbd[indexAll];
            let params  = genPayloadGridSave(id, links[id], bomPart, mapping);

            params.rowLink     = linkRow;
            bomPart.mbd.action = 'update';

            requests.push($.post('/plm/update-grid-row', params, function(response) {}));            

        }

    }

    for(let bomPart of list.mbd) {
        if(bomPart.mbd.action === 'add') {
            let params = genPayloadGridSave(id, links[id], bomPart, mapping);
            requests.push($.post('/plm/add-grid-row', params, function(response) {}));
        }
    }

}
function genPayloadGridSave(id, link, bomPart, mapping) {

    const now = new Date();

    let params = {
        link    : link,
        data    : [
            { fieldId : fieldIds[id].item    , value : { link : bomPart.link } },
            { fieldId : fieldIds[id].revision, value : bomPart.revision        },
            { fieldId : fieldIds[id].root    , value : bomPart.root.split('/').pop() },
            { fieldId : fieldIds[id].number  , value : bomPart.partNumber      },
            { fieldId : fieldIds[id].qtyEBOM , value : bomPart.totalQuantity   },
            { fieldId : fieldIds[id].dateEBOM, value : 'now', type : 'date'},
        ]
    }

    for(let property of mapping) {
        params.data.push({
            fieldId : property.to,
            value   : bomPart.details[property.from]
        })
    }

    return params;

}








function applyViewerColors() {

    let applyBOMColors = $('#apply-bom-colors').hasClass('main');

    viewerResetColors();

    if(applyBOMColors) {

        viewerHideAll();

        for(let workspace of workspaces) {

            let partNumbers = [];

            for(let item of workspace.items) partNumbers.push(item.partNumber);

        viewerSetColors(partNumbers, { unhide : true, color : colors.vectors.list[workspace.colorIndex], resetColors : false } );

        }

    } else {

        viewerResetSelection();

    }


}



// Viewer
function afterViewerCompletion(id) {

    completionEvents.viewer = true;

    enableControlsUponCompletion();

}


// BOM Interactions
function selectBOMItem(elemClicked) {

    links.selected = elemClicked.hasClass('selected') ? elemClicked.attr('data-link') : null;

    setDetailsPanel();

}
function changedMBD(elemSelect) {

    const elemItem = elemSelect.closest('.content-item');
    const linkItem = elemItem.attr('data-link');
    const bomPart  = getBOMPartsListItem({ id : 'ebom', link : linkItem});
    const itemMBD  = bomPart.details.MAKE_OR_BUY || '';
    const pbomMBD   = elemItem.attr('data-mbd-type');
    const bomMBD   = elemSelect.children('option:selected').text();

    // setItemMBDClass(elemItem, elemSelect.val());

    $('#mbd-action-save-changes').addClass('disabled');

    $('.content-item').each(function() {

        let elemRow   = $(this);
        let linkRow   = $(this).attr('data-link');
        let selectRow = elemRow.find('.mbd-select.button');

        if(linkItem === linkRow) {

            selectRow.val(elemSelect.val());

            setItemMBDClass(elemRow, elemSelect.val());

            elemRow.removeClass('changed')
                .removeClass('mbd-match')
                .removeClass('mbd-mismatch')
                .removeClass('mbd-missing');

            if(itemMBD === bomMBD) {
                elemRow.addClass('mbd-match');
            } else if(bomMBD === picklistOptions.empty) {
                elemRow.addClass('mbd-missing');
            } else {
                elemRow.addClass('mbd-mismatch');
            } 

            if(elemSelect.val() !== pbomMBD) elemRow.addClass('changed');

            if((bomMBD === config.picklistMakeBuy.values.buy) || (bomMBD === config.picklistMakeBuy.values.stock)) {

                let children = treeGetItemChildren(elemRow, false);

                for(let child of children) {
                    let elemSelect = child.find('.mbd-select').first();
                    elemSelect.val('Buy');
                    elemSelect.addClass('disabled').attr('disabled', 'disabled');
                    child.addClass('mbd-disabled')
                        .removeClass('mbd-match')
                        .removeClass('mbd-mismatch')
                        .removeClass('mbd-missing');


                };

            }            

        }

    });

    if($('.content-item.changed').length > 0) $('#mbd-action-save-changes').removeClass('disabled');

}
function setItemMBDClass(elemItem, value) {

    elemItem.removeClass('mbd-make').removeClass('mbd-buy').removeClass('mbd-empty')

         if(value === picklistOptions.buy ) elemItem.addClass('mbd-buy' );
    else if(value === picklistOptions.make) elemItem.addClass('mbd-make');

    updateDashboardCounters();

}
function updateDashboardCounters() {

    let counters = [
        $('.mbd-buy'      ).length,
        $('.mbd-make.leaf').length,
        $('.mbd-make.node').length
    ]

    let countTotal = partsListEBOM.length;
    let countEmpty = countTotal - counters[0] - counters[1] - counters[2];

    if(countTotal < 1) countTotal = 1;

    const percent0 = countEmpty  * 100 / countTotal;
    const percent1 = counters[0] * 100 / countTotal;
    const percent2 = counters[1] * 100 / countTotal;
    const percent3 = counters[2] * 100 / countTotal;

    $('#number-type-empty'     ).html(countEmpty);
    $('#number-buy-parts'      ).html(counters[0]);
    $('#number-make-parts'     ).html(counters[1]);
    $('#number-make-assemblies').html(counters[2]);    

    $('#bar-type-empty'     ).css('background', 'linear-gradient(to top, var(--color-blue-600), var(--color-blue-800) ' + percent0 + '%, transparent ' + percent0 + '%, transparent)')
    $('#bar-buy-parts'      ).css('background', 'linear-gradient(to top, var(--color-blue-600), var(--color-blue-800) ' + percent1 + '%, transparent ' + percent1 + '%, transparent)')
    $('#bar-make-parts     ').css('background', 'linear-gradient(to top, var(--color-blue-600), var(--color-blue-800) ' + percent2 + '%, transparent ' + percent2 + '%, transparent)')
    $('#bar-make-assemblies').css('background', 'linear-gradient(to top, var(--color-blue-600), var(--color-blue-800) ' + percent3 + '%, transparent ' + percent3 + '%, transparent)')

}


// Grid Interactions
function selectGridItem(id, elemClicked) {

    const index   = elemClicked.index();
    const row     = settings[id].rows[index];
    const item    = getGridRowValue(row, fieldIds[id].item  , '', 'link');
    const number  = getGridRowValue(row, fieldIds[id].number, '');

    links.selected = item;

    setDetailsPanel();
    viewerSelectModel(number);

}


// Search Results Interactions
function selectResultsItem(elemClicked) {

    links.selected = elemClicked.attr('data-link');
    setDetailsPanel();

}


// Details Panel
function setDetailsPanel() {

    let link = links.selected || links.context;

    if(link === links.details) return;
    
    if($('#toggle-details').hasClass('toggle-off')) return;    

    links.details = link;

    const workspaceId = links.details.split('/')[4];

    let paramsDetails;

    console.log(workspaceId);

    switch(workspaceId) {

        case wsConfig.context.workspaceId:

            paramsDetails = Object.assign(config.panels.insertContextDetails, {
                id              : 'details',
                hideCloseButton : true,
            });    

            insertDetails(link, paramsDetails);         

            break;

        case wsConfig.proc.workspaceId:

            paramsDetails = Object.assign(config.panels.insertItemSummaryProcurementProcess, {
                id              : 'details',
                hideCloseButton : true,
            });    

            insertItemSummary(link, paramsDetails);         

            break;

        case wsConfig.prod.workspaceId:

            paramsDetails = Object.assign(config.panels.insertItemSummaryProductionOrder, {
                id              : 'details',
                hideCloseButton : true,
            });    

            insertItemSummary(link, paramsDetails);         

            break;

        default :        
        
            const paramsSummary = Object.assign(config.panels.insertItemSummary, {
                id              : 'details',
                hideCloseButton : true,
            });    

            insertItemSummary(link, paramsSummary);



    }


    // if(links.details === links.context) {

    //     const paramsDetails = Object.assign(config.panels.insertContextDetails, {
    //         id              : 'details',
    //         hideCloseButton : true,
    //     });    

    //     insertDetails(link, paramsDetails);        

    // } else {

    //     const paramsSummary = Object.assign(config.panels.insertItemSummary, {
    //         id              : 'details',
    //         hideCloseButton : true,
    //     });    

    //     insertItemSummary(link, paramsSummary);

    // }

}


// Procurement Process Handling
function afterProcurementProcessCreation(createId, createLink, data, contextId) {

    console.log('afterProcurementProcessCreation START')
    console.log(createLink)

    $('#pbom-content').find('.content-item.selected').each(function() {

        let link = $(this).attr('data-link');
        let params = {
            link : createLink,
            data : [
                {fieldId : 'ITEM', value : { link : link }}
                // {fieldId : 'ITEM', value : { link : link }}
            ]
        }

        $.post('/plm/add-grid-row', params, function(response) {
            console.log(response);
        });

    });


}
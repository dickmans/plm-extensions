let linkTask = '';


$(document).ready(function() {

    setUIEvents();
    setAddinEvents();
    addinSelectionPanels = ['task-managed-items'];
    appendOverlay();

    insertMOW({
        headerLabel       : config.tasks.headerLabelTasks,
        number            : true,
        filterByDueDate   : true,
        filterByWorkspace : true,
        openSelectedInPLM : true,
        reload            : true,
        search            : false,
        contentSize       : 'xxs',
        fieldsEx          : config.tasks.columnsExTasks,
        workspacesIn      : config.tasks.workspacesInTasks,
        onClickItem       : function(elemClicked) { openTask(elemClicked); }
    });

});


function setUIEvents() {

    $('#close-task').click(function() {
        $('#task').hide();  
        $('#mow').show();  
    })

    $('#add-affected-item').click(function() {

        $('#add-root').html('');


        getActiveDocument($(this).attr('data-context-descriptor')).then(partNumber => {

            if(isBlank(partNumber)) { showNoActiveDocumentError(); return; }

            let params = {
                'wsId'  : config.search.wsId,
                'limit' : 1,
                'query' : partNumber
            }        

            $.post('/plm/search-descriptor', params, function(response) {
            
                if(response.data.items.length > 0) {

                    let link = response.data.items[0].__self__;

                    // let elemTile = genTile(link, '', '', 'view_in_ar', response.data.items[0].descriptor);
                    let elemTile = genTile(link, '', '', 'icon-3d', response.data.items[0].descriptor);
                        elemTile.appendTo($('#add-root'));
                        insertTileActions('add-root');

                    // $('#add-title').html(partNumber);
                    $('#add').show();
                    insertChildrenChanged(link, 'add-list', '80');
                    
                } else {
        
                    showErrorMessage('Error when searching item', 'Could not find matching item when searching for ' + partNumber);
        
                }
            });        

        });

    });

    $('#add-select').click(function() {
        $('#add-list').children().addClass('selected');
    });
    $('#add-deselect').click(function() {
        $('#add-list').children().removeClass('selected');
    });
    $('#add-cancel').click(function() {
        $('#add').hide();
    });
    $('#add-confirm').click(function() {
        $('#add').hide();

        let items = [ $('#add-root').children().first().attr('data-link') ];

        $('#add-list').children('.selected').each(function() {
            items.push($(this).attr('data-link'));
        });

        setManagedItemsProcessing(true);

        $.post('/plm/add-managed-items', { link : $('#task').attr('data-link'), items : items }, function(response) {
            reloadManagedItems();
        }).fail(function() {
            setManagedItemsProcessing(false);
            showErrorMessage('Error when adding items', 'The items could not be added to the task');
        });

    });

}


// Click entry in the My Outstanding Work list
function openTask(elemClicked) {

    linkTask = elemClicked.attr('data-link');

    insertItemSummary(linkTask, {
        id              : 'task',
        bookmark        : false,
        openInPLM       : true,
        reload          : true,
        toggleBodyClass : 'display-task',
        workflowActions : true,
        summaryLayout   : 'tabs',
        summaryContents : [{ 
            type   : 'details', 
            params : { 
                id              : 'task-details', 
                expandSections  : config.tasks.expandSectionsTask, 
                editable        : true,
                toggles         : true,
                afterCompletion : function(id) { setPicklistActions(id); }
            } 
        },{ 
            type   : 'attachments', 
            params : { 
                id              : 'task-attachments',
                editable        : true,
                layout          : 'list',
                singleToolbar   : 'controls',
                contentSize     : 'm'
            } 
        },{ 
            type   : 'managed-items', 
            params : managedItemsParams()
        },{
            type   : 'grid', 
            params : { 
                id          : 'task-grid',
                contentSize : 's',
                editable    : true,
                multiSelect : true
            } 
        },{ 
            type      : 'workflow-history', 
            params : { 
                id     : 'task-workflow-history'
            } 
        }],
        statesColors : [
            { label : 'Planning',    color : '#000000', states : ['Create']  },
            { label : 'Review',      color : '#ffa600', states : ['Review', 'Review & Impact Analysis', 'Peform Tasks', 'Change Control Board Review']  },
            { label : 'In Work',     color : '#ee4444', states : ['Change Order in progress', 'Assigned', 'In Work']   },
            { label : 'Completed',   color : '#8fc844', states : ['Completed'] }
        ]

    });  

}
function setPicklistActions(id) {
    
    $('.picklist-selected-item').each(function() {
        
        let elemFieldItem  = $(this);
        let fieldItemLink  = elemFieldItem.attr('data-link');

        elemFieldItem.hide();
        
        if(!isBlank(fieldItemLink)) {

            let wsId       = fieldItemLink.split('/')[4];
            let elemParent = elemFieldItem.parent();

            if(wsId == common.workspaceIds.items) {

                elemParent.addClass('tiles').addClass('list').addClass('xxs').addClass('surface-level-2');

                $.get('/plm/details', { link : fieldItemLink} , function(response) {

                    let partNumber  = getSectionFieldValue(response.data.sections, common.workspaces.items.fieldIdNumber, '');
                    let pdmFileName = getSectionFieldValue(response.data.sections, 'PRIMARY_FILE_NAME', '');
                    let pdmLocation = getSectionFieldValue(response.data.sections, 'PDM_LOCATION', '');

                    let elemTile    = genSingleTile({
                        link        : fieldItemLink,
                        partNumber  : partNumber,
                        subtitle    : pdmFileName,
                        tileIcon    : 'icon-product',
                        title       : response.data.title
                    },{});
                        
                    elemTile.appendTo(elemParent);
                    elemTile.css('color', 'var(--color-font)')
                        .addClass('plm-item')
                        .addClass('component')
                        .attr('data-type'  , 'plm-item')
                        .attr('data-id'    , partNumber)
                        .attr('data-name'  , pdmFileName)
                        .attr('data-folder', pdmLocation);

                    // genAddinTileActions(elemTile);

                    elemFieldItem.remove();

                });
            }

        }

    });

}
// Settings of the affected items panel: used when the task opens and when the list reloads after items were added
function managedItemsParams() {

    return {
        id              : 'task-managed-items',
        layout          : 'list',
        search          : true,
        onClickItem     : function(elemClicked) { selectManagedItem(elemClicked); },
        afterCompletion : function(id) { setManagedItemsActions(id); }
    };

}
// Upon selection of an affected item, select the matching components in the CAD application
function selectManagedItem(elemClicked) {

    if(typeof host === 'undefined' || isBlank(host) || !isCadHost()) return;

    // A click on a selected row deselects it
    if(!elemClicked.hasClass('selected')) return;

    invokeAddinAction([elemClicked], 'selectComponent');

}
// Highlight the affected item that matches the component selected in the CAD application (called by the add-in)
function selectComponent(number) {

    let elemContent = $('#task-managed-items-content');

    if(isBlank(number) || elemContent.length === 0) return;

    let elemFirst = null;

    elemContent.children('.content-item').each(function() {

        $(this).removeClass('last');

        if($(this).attr('data-part-number') === number) {
            $(this).addClass('selected').addClass('last');
            if(elemFirst === null) elemFirst = $(this);
        } else {
            $(this).removeClass('selected');
        }

    });

    if(elemFirst !== null) elemFirst[0].scrollIntoView({ block : 'nearest' });

}
function reloadManagedItems() {

    insertManagedItems(linkTask, managedItemsParams());

}
function setManagedItemsActions(id) {

    let elemContent = $('#' + id + '-content');

    elemContent.children('.tile').each(function() { $(this).attr('data-type', 'plm-item'); });

    // This runs after every (re)load of the list: generate the row actions again instead of adding them to
    // the ones that exist, otherwise Open / Place show up twice
    console.log('setManagedItemsActions : ' + elemContent.children('.tile').length + ' rows, existing actions : ' + elemContent.find('.addin-actions').length);
    elemContent.find('.addin-actions').remove();

    genAddinTilesActions(elemContent);

    let elemControls = $('#task-managed-items-controls');

    if(elemControls.children('.add-selected').length === 0) {

        $('<div></div>').appendTo(elemControls)
            .addClass('button')
            .addClass('with-icon')
            .addClass('icon-link')
            .addClass('default')
            .addClass('add-selected')
            .html('Add Selected')
            .click(function() {
                addSelected();
            });

    }

}
// Add the components selected in the CAD application as affected items. Without a selection the user is asked
// whether the item of the active document is to be added instead.
function addSelected() {

    $('#add-root').html('');

    // The rolling dots show until the list is reloaded (reading the selection and Vault takes a moment)
    setManagedItemsProcessing(true);

    getSelectedPartNumbers().then(partNumbers => {

        if(partNumbers === null) { setManagedItemsProcessing(false); showNoActiveDocumentError(); return; }

        if(partNumbers.length > 0) { addPartNumbers(partNumbers); return; }

        // Not while the dialog waits for the user
        setManagedItemsProcessing(false);

        showConfirmationDialog({
            title     : 'Nothing selected',
            message   : 'Nothing selected. Do you want to add the active document\'s item instead?',
            onConfirm : function() {

                setManagedItemsProcessing(true);

                getActiveDocument().then(partNumber => {

                    if(isBlank(partNumber)) { setManagedItemsProcessing(false); showNoActiveDocumentError(); return; }

                    addPartNumbers([partNumber]);

                });

            }
        });

    });

}
// Show or hide the rolling dots of the affected items list (the panel itself shows them while it loads)
function setManagedItemsProcessing(show) {

    const id = 'task-managed-items';

    if(show) {

        $('#' + id + '-content').hide();
        $('#' + id + '-no-data').hide();
        $('#' + id + '-processing').show();

    } else {

        $('#' + id + '-processing').hide();

        if($('#' + id + '-content').find('.content-item').length > 0) $('#' + id + '-content').show();
        else $('#' + id + '-no-data').show();

    }

}
// Find or create the PLM item of each part number (updated with data from Vault), then add them all as affected items
function addPartNumbers(partNumbers) {

    setManagedItemsProcessing(true);

    $.get('/plm/sections', { wsId : common.workspaceIds.items }, function(responseSections) {

        let plmSections = responseSections.data;
        let jobs        = partNumbers.map(partNumber => addPartNumber(partNumber, plmSections));

        Promise.all(jobs).then(function(links) {

            links = links.filter(link => !isBlank(link));

            if(links.length === 0) {
                reloadManagedItems();
                return;
            }

            $.post('/plm/add-managed-items', { link : linkTask, items : links }, function() {
                reloadManagedItems();
            }).fail(function() {
                setManagedItemsProcessing(false);
                showErrorMessage('Error when adding items', 'The items could not be added to the task');
            });

        });

    }).fail(function() {

        setManagedItemsProcessing(false);
        showErrorMessage('Error when adding items', 'Could not read the item definition from PLM');

    });

}
// Resolves with the link of the PLM item of the part number, or null if it could not be found or created
function addPartNumber(partNumber, plmSections) {

    let requests = [
        $.post('/plm/search-descriptor', { wsId : common.workspaceIds.items, limit : 1, query : partNumber }),
        $.get('/vault/search-items'    , { query : partNumber })
    ];

    return Promise.all(requests).then(function(responses) {

        let plmItems   = responses[0].data.items;
        let vaultItems = responses[1].data.results;
        let params     = { sections : [] }

        addFieldToPayload(params.sections, plmSections, null, common.workspaces.items.fieldIdNumber, partNumber);

        if(vaultItems.length > 0) {

            let vaultItem = vaultItems[0];

            addFieldToPayload(params.sections, plmSections, null, 'TITLE', vaultItem.title);
            addFieldToPayload(params.sections, plmSections, null, 'DESCRIPTION', vaultItem.description);
            addFieldToPayload(params.sections, plmSections, null, 'PDM_CATEGORY', vaultItem.category);
            addFieldToPayload(params.sections, plmSections, null, 'PDM_STATUS_NAME', vaultItem.state);
            addFieldToPayload(params.sections, plmSections, null, 'PDM_ITEM_REVISION', vaultItem.revision);
            addFieldToPayload(params.sections, plmSections, null, 'RESPONSIBLE_DESIGNER', vaultItem.lastModifiedUserName);

        }

        if(plmItems.length === 0) {

            params.wsId = common.workspaceIds.items;

            return $.post('/plm/create', params).then(function(response) {
                return response.data.split('.autodeskplm360.net')[1];
            });

        }

        params.link = plmItems[0].__self__;

        return $.post('/plm/edit', params).then(function() {
            return params.link;
        });

    }).catch(function(error) {

        console.log(' could not add ' + partNumber, error);
        showErrorMessage('Error when adding item', 'Could not add the item of ' + partNumber);

        return null;

    });

}

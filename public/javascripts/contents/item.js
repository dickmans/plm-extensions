// Library file to contain reusable methods for various UI components
let cachePicklists  = []; // keys: link, data
let cacheSections   = [];
let cacheWorkspaces = [];
let selectedItems   = [];
let requestsLimit   = 5;


/*
// Insert grid for phases, gates and tasks
function insertPhaseGates(link, id) {

    if(isBlank(id)) id = 'project-phase-gates';

    let elemParent = $('#' + id);
        elemParent.addClass('project-phase-gates');
        elemParent.html('');

    $.get('/plm/project', { 'link' : link}, function(response) {

        console.log(response);

        for(projectItem of response.data.projectItems) {

            let elemColumn = $('<div></div>');
                elemColumn.appendTo(elemParent);

            let elemHead = $('<div></div>');
                elemHead.addClass('project-grid-head');
                elemHead.html(projectItem.title);
                elemHead.appendTo(elemColumn);

            if(isBlank(projectItem.projectItems)) {


            } else {

                elemColumn.addClass('tiles');
                elemColumn.addClass('list');
                elemColumn.addClass('xxxs');

                for(task of projectItem.projectItems) {

                    let elemTask;
                    let className = 'task-not-started';
                    let elemProgress = $('<div></div>');
                    elemProgress.addClass('task-progress-bar');

                    if(task.progress === 100) {
                        className = 'task-completed';
                    } else if(task.statusFlag === 'CRITICAL') {
                        className = 'task-overdue';
                    }

                    if(task.type.link === '/api/v3/project-item-type/WFM') {

                        elemTask = genTile(task.item.link, '', null, 'check_circle', task.title);
                    } else {
                        elemTask = genTile('', '', null, 'not_started', task.title);

                    }

                        elemTask.addClass('project-grid-task');
                        elemTask.addClass(className);
                        elemTask.appendTo(elemColumn);

                        elemProgress.appendTo(elemTask);

                }
            }

        }

    });

}*/

/*// Insert Item Details
// function getFilteredPicklistOptions(elemClicked) {

//     closeAllFilteredPicklists();

//     let listName = elemClicked.attr('data-filter-list');
//     let elemList = elemClicked.next();
//     let filters  = [];

//     elemClicked.addClass('filter-list-refresh');

//     $('.filtered-picklist-input').each(function() {
//         if(listName === $(this).attr('data-filter-list')) {
//             let value = $(this).val();
//             if(!isBlank(value)) {
//                 filters.push([ $(this).parent().attr('data-id'), $(this).val() ]);
//             }
//         }
//     });
    
//     $.get( '/plm/filtered-picklist', { 'link' : elemClicked.parent().attr('data-link'), 'filters' : filters, 'limit' : 100, 'offset' : 0 }, function(response) {
//         elemClicked.removeClass('filter-list-refresh');
//         if(!response.error) {
//             for(item of response.data.items) {
//                 let elemOption = $('<div></div>');
//                     elemOption.html(item)    ;
//                     elemOption.appendTo(elemList);
//                     elemOption.click(function() {
//                         $(this).parent().hide();
//                         $(this).parent().prev().val($(this).html());
//                     });
//             }
//             elemList.show();
//         }
//     });   

// }
// function clearFilteredPicklist(elemClicked) {
    
//     closeAllFilteredPicklists();
//     elemClicked.siblings('input').val('');

// }
// function closeAllFilteredPicklists() {

//     $('.filtered-picklist-options').html('').hide();

// }

*/


// Set tab labels and toggle tab visibility based on user permission
function setItemTabLabels(wsId, callback) {

    $.get('/plm/tabs', { wsId : wsId }, function(response) {
        callback(setTabLabels(response.data));
    });

}
function setTabLabels(data) {

    let permissions = [];

    $('#tabItemDetails'  ).hide();
    $('#tabWhereUsed'    ).hide();
    $('#tabAttachments'  ).hide();
    $('#tabBOM'          ).hide();
    $('#tabManagedItems' ).hide();
    $('#tabWorkflow'     ).hide();
    $('#tabGrid'         ).hide();
    $('#tabProject'      ).hide();
    $('#tabRelationships').hide();
    $('#tabMilestones'   ).hide();
    $('#tabChangeLog'    ).hide();

    for(let tab of data) {

        let label = (tab.name === null) ? tab.key : tab.name;

        switch(tab.workspaceTabName) {
            case 'ITEM_DETAILS'         : $('#tabItemDetails'  ).html(label).show(); permissions.push('itemDetails'  ); break;
            case 'PART_ATTACHMENTS'     : $('#tabAttachments'  ).html(label).show(); permissions.push('attachments'  ); break;
            case 'BOM_LIST'             : $('#tabBOM'          ).html(label).show(); permissions.push('bom'          ); break;
            case 'BOM_WHERE_USED'       : $('#tabWhereUsed'    ).html(label).show(); permissions.push('whereUsed'    ); break;
            case 'LINKEDITEMS'          : $('#tabManagedItems' ).html(label).show(); permissions.push('managedItems' ); break;
            case 'WORKFLOW_ACTIONS'     : $('#tabWorkflow'     ).html(label).show(); permissions.push('workflow'     ); break;
            case 'PART_GRID'            : $('#tabGrid'         ).html(label).show(); permissions.push('grid'         ); break;
            case 'PROJECT_MANAGEMENT'   : $('#tabProject'      ).html(label).show(); permissions.push('project'      ); break;
            case 'RELATIONSHIPS'        : $('#tabRelationships').html(label).show(); permissions.push('relationships'); break;
            case 'PART_MILESTONES'      : $('#tabMilestones'   ).html(label).show(); permissions.push('milestons'    ); break;
            case 'PART_HISTORY'         : $('#tabChangeLog'    ).html(label).show(); permissions.push('changeLog'    ); break;
        }

    }

    return permissions;

}


// Insert Item Status
function insertItemStatus(link, id) {

    $('#' + id).html('');

    $.get('/plm/details', { link : link }, function(response) {
        $('#' + id).html(response.data.currentState.title);
    });

}



// Insert Workflow Actions Menu
function insertWorkflowActions(link, params) {

    if(isBlank(link)) return;

    //  Set defaults for optional parameters
    // --------------------------------------
    let id               = 'workflow-actions';  // id of DOM element where the actions menu will be inserted
    let label            = 'Change Status';     // Label that will be shown in the select control
    let hideIfEmpty      = true;                // If set to true, the select control will be hidden if there are not workflow actions available
    let disableAtStartup = false;               // If set to true, the select control will be disabled until the available actions have been retrieved
    let onComplete       = function(link) {}

    if( isBlank(params)                 )           params = {};
    if(!isBlank(params.id)              )               id = params.id;
    if(!isBlank(params.label)           )            label = params.label;
    if(!isBlank(params.hideIfEmpty)     )      hideIfEmpty = params.hideIfEmpty;
    if(!isBlank(params.disableAtStartup)) disableAtStartup = params.disableAtStartup;
    if(!isBlank(params.onComplete)      )       onComplete = params.onComplete;

    let elemActions = $('#' + id)
        .attr('data-link', link)
        .html('')
        .change(function() {
            clickWorkflowAction($(this), params);
        });

    if(disableAtStartup) elemActions.addClass('disabled').attr('disabled', '')

    $('<option></option>')
        .attr('value', '')
        .attr('selected', '')
        .html(label)
        .appendTo(elemActions);

    $.get('/plm/transitions', { 'link' : link }, function(response) {

        for(let action of response.data) {

            $('<option></option>').appendTo(elemActions)
                .attr('value', action.__self__)
                .html(action.name);

        }

        if(response.data.length > 0) {
            elemActions.show()
                .removeClass('disabled')
                .removeAttr('disabled');
        } else if(hideIfEmpty) {
            elemActions.hide();
        }

        insertWorkflowActionsDone(id, response);

    });

}
function insertWorkflowActionsDone(id, data) {}
function clickWorkflowAction(elemClicked, params) {

    $('#overlay').show();

    let link       = elemClicked.attr('data-link');
    let transition = elemClicked.val();

    $.post('/plm/transition', { link : link, transition : transition }, function(response) {
        if(response.error) showErrorMessage('Workflow Action Failed', response.data.message);
        $('#overlay').hide();
        clickWorkflowActionDone(response.params.link, response.params.tranistion, response);
        params.onComplete(link);
    });

}
function clickWorkflowActionDone(link, transition, data) {}



// Insert Create
function insertCreate(workspaceNames, workspaceIds, params) {

    if(isBlank(workspaceNames) && isBlank(workspaceIds)) return;
    if(isBlank(workspaceNames)) workspaceNames = [];
    if(isBlank(workspaceIds)) workspaceIds = [];

    if(!Array.isArray(workspaceNames)) workspaceNames = workspaceNames.split(',');
    if(!Array.isArray(workspaceIds  )) workspaceIds   =   workspaceIds.split(',');

    const id = getPanelSettings('insertCreate', params); 

    genPanelElements(id);
    
    // settings[id] = getPanelSettings('insertCreate', params, {}, [
    //     [ 'fieldValues'         , [] ],
    //     [ 'contextId'           , null ],
    //     [ 'contextItem'         , null ],
    //     [ 'contextItems'        , [] ],
    //     [ 'contextItemField'    , null ],
    //     [ 'contextItemsField'   , null ],
    //     [ 'contextItemFields'   , [] ],
    // ]);

    settings[id].wsId           = '';
    settings[id].editable       = true;
    settings[id].derived        = [];
    settings[id].onClickCancel  = params.onClickCancel || function(id) { };
    settings[id].afterCreation  = params.afterCreation || function(id, link, data, contextPanelId) { };

    genPanelToggleButtons(id, function() {
        $('#' + id + '-content').find('.section.collapsed').click();
    }, function() {
        $('#' + id + '-content').find('.section.expanded').click();
    });

    $('#' + id + '-content').addClass(settings[id].layout).addClass('sections');

    genPanelFooterMessage(id);

    if(settings[id].cancelButton) {
        genPanelFooterActionButton(id, 'cancel', {

            label   : settings[id].cancelButtonLabel,
            icon    : settings[id].cancelButtonIcon,
            title   : settings[id].cancelButtonTitle,

        }, function() { 

            $('#overlay').hide();
            $('#' + id).hide();
            settings[id].onClickCancel(id);

        });
    }

    genPanelFooterActionButton(id, 'save', {

        label   : settings[id].createButtonLabel,
        icon    : settings[id].createButtonIcon,
        title   : settings[id].createButtonTitle,
        default : true

    }, function() { 

        $('#' + id + '-processing').show();
        $('#' + id + '-actions').hide();
        $('#' + id + '-content').hide();
        $('#' + id + '-footer').hide();

        submitCreate(settings[id].wsId, settings[id].sections, $('#' + id + '-content'), settings[id], function(response) {

            $('#' + id + '-processing').hide();
            $('#' + id + '-actions'   ).show();
            $('#' + id + '-content'   ).show();
            $('#' + id + '-footer'    ).show();

            if(response !== null) {
                if(!isBlank(response.link)) {
                    insertCreateAfterCreation(id, response.link);
                    settings[id].afterCreation(id, response.link, response.data, settings[id].contextPanelId);
                }
            }

        });

    });

    if(workspaceIds.length === 1) {

        settings[id].wsId = workspaceIds[0];
        settings[id].load();

    } else {

        $.get('/plm/workspaces?limit=500', { useCache : true }, function(response) {

            if(workspaceNames.length === 1) {

                for(let workspace of workspaceNames) {
                    for(let result of response.data.items) {
                        if(result.title.toLowerCase() === workspace.toLowerCase()) {
                            settings[id].wsId = result.link.split('/')[4];
                            settings[id].load();
                        }
                    }
                }

            } else {

                let elemToolbar = genPanelToolbar(id, 'actions').css('justify-content', 'center');

                $('<span></span>').appendTo(elemToolbar)
                    .html('Select workspace of new record:');

                let elemSelect = $('<select></select>').appendTo(elemToolbar)
                    .addClass('button')
                    .addClass('main')
                    .on('change', function() {
                        settings[id].wsId = elemSelect.val();
                        settings[id].load();
                    });


                for(let result of response.data.items) {

                    let add = false;

                    if(workspaceIds.length === 0) {

                        for(let workspaceName of workspaceNames) {
                            if(result.title.toLowerCase() === workspaceName.toLowerCase()) {
                                add = true;
                                break;
                            }
                        }

                    } else {
                        for(let workspaceId of workspaceIds) {
                            if(result.link.split('/')[4] == workspaceId) {
                                add = true;
                                break;
                            }                         
                        }
                    }

                    if(add) {
                        $('<option></option>').appendTo(elemSelect)
                            .attr('value', result.link.split('/')[4])
                            .html(result.title);
                    }


                }

                settings[id].wsId = elemSelect.children().first().attr('value');
                settings[id].load();

            }
        });
    }

}
function insertCreateData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let requests = [
        $.get('/plm/sections', { wsId : settings[id].wsId, useCache : settings[id].useCache, timestamp : settings[id].timestamp } ),
        $.get('/plm/fields'  , { wsId : settings[id].wsId, useCache : settings[id].useCache } )
    ]

    for(let contextItem of settings[id].createContextItems) {
        if(typeof contextItem === 'string') {
            requests.push($.get('/plm/details', { link : contextItem }));
        }
    }

    if(!isBlank(settings[id].createContextItem)) {
        if(typeof settings[id].createContextItem === 'string') {
            requests.push($.get('/plm/details', { link : settings[id].createContextItem }));
        }
    }

    if((settings[id].picklistShortcuts)) {
        requests.push($.get('/plm/bookmarks'));
        requests.push($.get('/plm/recent'));
    }
    
    if(!isBlank(settings[id].createPerformTransition)) {
        requests.push($.get('/plm/workspace-workflow-transitions', { wsId : settings[id].wsId }));
    }

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        let bookmarks   = [];
        let recents     = [];
        let transitions = [];

        for(let response of responses) {

            let url = response.url.split('?')[0];

            switch(url) {

                case '/bookmarks'                     : bookmarks   = response.data.bookmarks;           break;
                case '/recent'                        : recents     = response.data.recentlyViewedItems; break;
                case '/workspace-workflow-transitions': transitions = response.data;                     break;

            }
            
        }

        if(!isBlank(settings[id].createPerformTransition)) {
            for(let transition of transitions) {
                if(transition.customLabel === settings[id].createPerformTransition) {
                    settings[id].transition = transition.__self__;
                    break;
                }
            }
        }

        settings[id].sections = responses[0].data;

        insertDetailsFields(id, responses[0].data, responses[1].data, null, settings[id], bookmarks, recents, function() {

            if(settings[id].createContextItems.length > 0) {

                let index = 0;

                if(settings[id].createContextItems.length === settings[id].createContextItemFields.length) {

                    for(let contextItemField of settings[id].createContextItemFields) {
                        settings[id].createFieldValues.push({
                            fieldId      : contextItemField,
                            value        : settings[id].createContextItems[index],
                            displayValue : responses[2 + index++].data.title
                        });
                    }

                } if(!isBlank(settings[id].createContextItemsField)) {

                    let fieldValue = {
                        fieldId      : settings[id].createContextItemsField,
                        value        : [],
                        displayValue : []
                    }

                    for(let contextItem of settings[id].createContextItems) {
                        if(typeof contextItem === 'string') {
                            fieldValue.value.push(contextItem),
                            fieldValue.displayValue.push(responses[2 + index++].data.title)
                        } else {
                            fieldValue.value.push(contextItem.value);
                            fieldValue.displayValue.push(contextItem.display);
                        }
                    }

                    settings[id].createFieldValues.push(fieldValue);

                }
            }

            if(!isBlank(settings[id].createContextItem)) {

                if(!isBlank(settings[id].createContextItemField)) {

                    let response = getResponseFromResponses(responses, '/plm/details', settings[id].createContextItem);

                    settings[id].createFieldValues.push({
                        fieldId      : settings[id].createContextItemField,
                        value        : settings[id].createContextItem,
                        displayValue : response.data.title
                    });

                }

                // for(let contextItemField of settings[id].createContextItemFields) {
                //     settings[id].createFieldValues.push({
                //         fieldId      : contextItemField,
                //         value        : settings[id].createContextItem,
                //         displayValue : responses[2].data.title
                //     });
                // }

            }
            
            for(let viewerImageField of settings[id].createViewerImageFields) {
                settings[id].createFieldValues.push({
                    fieldId      : viewerImageField,
                    viewerImage  : 'viewer-markup-image'
                });
            }

            insertCreateDataSetFieldValues(id);
            finishPanelContentUpdate(id);
            
        });

    });

}
function insertCreateDataSetFieldValues(id) {

    if(isBlank(settings[id].createFieldValues)) return;

    $('#' + id + '-content').find('.field-value').each(function() {

        let elemField = $(this);
        let fieldId   = elemField.attr('data-id');

        if(!isBlank(fieldId)) {

            for(let fieldValue of settings[id].createFieldValues) {

                if(fieldValue.fieldId === fieldId) {

                    if(isBlank(fieldValue.viewerImage)) { 

                        elemField.removeClass('field-editable').addClass('field-locked');
                        elemField.find('input').attr('disabled', 'disabled');
                        setFieldValue(elemField, fieldValue.value, fieldValue.displayValue);

                    } else {
                        let elemCanvas = $('#viewer-markup-' + fieldValue.fieldId);
                        if(elemCanvas.length === 0) {
                            elemCanvas = $('<canvas>').attr('id', 'viewer-markup-' + fieldValue.fieldId).addClass('viewer-screenshot');
                        }
                        elemField.html('').append(elemCanvas);
                        viewerCaptureScreenshot('viewer', 'viewer-markup-' + fieldValue.fieldId, function() {});
                    }

                    // if(elemField.hasClass('field-type-single-select')) {

                    //     let elemInput= elemField.find('input').first();

                    //     elemInput.val(fieldValue.value);
                    //     elemInput.attr('disabled', 'disabled');
                    //     elemInput.attr('data-value', fieldValue.value);
                    //     elemInput.val(fieldValue.displayValue);
                    //     elemInput.siblings().remove();

                    // } else if(elemField.hasClass('picklist')) {

                    //     let elemSelect = elemField.children().first();
                    //         elemSelect.attr('disabled', 'disabled');
                    //         elemSelect.children().remove();

                    //     $('<option></option>').appendTo(elemSelect)
                    //         .attr('id', fieldValue.value)
                    //         .attr('value', fieldValue.value)
                    //         .attr('displayValue', fieldValue.displayValue)
                    //         .html(fieldValue.displayValue);

                    //     elemSelect.val(fieldValue.value);

                    // } else if(!isBlank(fieldValue.viewerImage)) { 
                    //     let elemCanvas = $('#viewer-markup-' + fieldValue.fieldId);
                    //     if(elemCanvas.length === 0) {
                    //         elemCanvas = $('<canvas>').attr('id', 'viewer-markup-' + fieldValue.fieldId).addClass('viewer-screenshot');
                    //     }
                    //     elemField.html('').append(elemCanvas);
                    //     viewerCaptureScreenshot('viewer', 'viewer-markup-' + fieldValue.fieldId, function() {});
                    // } else {

                    //     let elemInput    = elemField.children('input').first();
                    //     let elemTextarea = elemField.children('textarea').first();

                    //     if(elemInput.length   > 0) {
                    //         elemInput.val(fieldValue.value);
                    //         elemInput.attr('disabled', 'disabled');
                    //     }
                    //     if(elemTextarea.length > 0) elemTextarea.val(fieldValue.value);

                    // }

                }

                elemField.removeClass('editable').addClass('readonly').addClass('locked');
                elemField.parent().removeClass('editable').addClass('readonly').addClass('locked');


            }
        }

    });

}
function insertCreateAfterCreation(id, link) {

    clearAllFormFields(id);

    if((settings[id].dialog) || $('#' + id).hasClass('dialog'))  {
        $('#overlay').hide();
        $('#' + id).hide();
    } else {
    }

}
function submitCreate(wsIdNew, sections, elemParent, settings, callback) {

    if(!validateForm(elemParent)) {
    
        showErrorMessage('Error', 'Field validations do not permit creation');
        callback(null);
    
    } else {

        if(isBlank(settings)) settings = {};

        let params = { 
            wsId       : wsIdNew,
            sections   : sections,
            getDetails : settings.getDetails,
            fields     : getFieldValues(elemParent),
            image      : getImagePayload(elemParent)
        };
        
        let requestsDerived = [];

        if(!isBlank(settings)) {
            if(!isBlank(settings.derived)) {
                for(let derivedField of settings.derived) {
                    for(let field of params.fields) {
                        if(field.fieldId === derivedField.source) {
                            requestsDerived.push($.get('/plm/derived', {
                                wsId        : wsIdNew,                         //'create item wsid
                                fieldId     : derivedField.source,             //'BASE_ITEM'
                                pivotItemId : field.value.split('/').pop()   //'dmsid of selected picklist ittem;
                            }));
                        }
                    }
                }
            }
        }

    // if(!isBlank(idMarkup)) {

    //     let elemMarkupImage = $('#' + idMarkup);

    //     if(elemMarkupImage.length > 0) {
    //         params.image = {
    //             'fieldId' : elemParent.attr('data-field-id-markup'),
    //             'value'   : elemMarkupImage[0].toDataURL('image/jpg')
    //         }
    //     }

    // }

        Promise.all(requestsDerived).then(function(responses) {

            for(let response of responses) {
                for(let section of response.data.sections) {
                    for(let field of section.fields) {
                        params.fields.push({
                            fieldId : field.__self__.split('/').pop(),
                            value : field.value
                        })
                    }
                }
            }

            $.post({
                url         : '/plm/create', 
                contentType : 'application/json',
                data        : JSON.stringify(params)
            }, function(response) {

                printResponseErrorMessagesToConsole(response);

                if(response.error) {
                    showErrorMessage('Error creating item', response.message);
                    callback(response);
                } else {
                    let result = {};
                    result.link = (settings.getDetails) ? response.data.__self__ : response.data.split('.autodeskplm360.net')[1];
                    result.data = (settings.getDetails) ? response.data : {};

                    if(isBlank(settings.transition)) callback(result);
                    else {
                        $.post('/plm/transition', { link : result.link, transition : settings.transition}, function() {
                            callback(result);
                        });
                    }
                    
                }
                
            });

        });

    }

}
function getFieldValues(elemParent, filter) {

    let fields = [];

    if(isBlank(filter)) filter = '';

    elemParent.find('.field-value' + filter).each(function() {

        let elemField = $(this);
        let fieldData = getFieldValue(elemField);
        let included  = elemField.hasClass('field-editable') || elemField.hasClass('field-locked');  
        // field-locked is used when fields are disabled per contextItem* parameters
                        
        if(included) {
                            
            if(elemField.hasClass('field-classification')) {
                // field-classification is used for fields driven by classification which must always be included in the payload
                fieldData.fieldTypeId = elemField.attr('data-type-id');
                fields.push(fieldData);
            } else if(typeof fieldData.value !== 'undefined') {
                if(fieldData.type !== 'image') {
                    fields.push(fieldData);
                }
            }

            if(elemField.hasClass('field-type-image')) {
                let elemCanvas = elemField.children('canvas');
                if(elemCanvas.length > 0) {
                    
                }
            }
        }

    });

    return fields;

}
// function getSectionsPayload(elemParent) {

//     let sections = [];

//     elemParent.find('.section-fields').each(function() {

//         let elemSection = $(this);

//         let section = {
//             id     : elemSection.attr('data-id'),
//             fields : []
//         };

//         elemSection.find('.field-value').each(function() {

//             let elemField = $(this);
//             let included  = elemField.hasClass('field-editable') || elemField.hasClass('field-locked');  // field-locked is used when fields are disabled per contextItem* parameters
//             let fieldData = getFieldValue(elemField);

//             if(included) {

//                 // if(!elemField.hasClass('multi-picklist')) {
//                     // if(fieldData.value !== null) {
//                         if(typeof fieldData.value !== 'undefined') {
//                             if(fieldData.type !== 'image') {
//                                 section.fields.push(fieldData);
//                             }
//                         }
//                     // }
//                 // }

//                 // }

//                 if(elemField.hasClass('field-type-image')) {
//                     let elemCanvas = elemField.children('canvas');
//                     if(elemCanvas.length > 0) {
                        
//                     }
//                 }
//             }

//         });

//         if(section.fields.length > 0) sections.push(section);

//     });

//     return sections;

// }
function getFieldValue(elemField) {

    // Returns basic link value for picklist fields instead of object as 
    // processing will be performed in the create/edit wrapper call

    let elemSection = elemField.closest('.section-fields');
    let elemInput   = elemField.find('input');
    let value       = (elemInput.length > 0) ? elemInput.val() : '';
    // let hasSelect = (elemField.find('select').length > 0);

    if(elemField.children().length === 0) value = elemField.html();

    let result = {
        fieldId   : elemField.attr('data-id'),
        link      : elemField.attr('data-link'),
        title     : elemField.attr('data-title'),
        typeId    : elemField.attr('data-type-id'),
        value     : value,
        display   : value,
        type      : elemField.attr('data-type') || 'string',
        sectionId : '',
        classId   : elemField.attr('data-class-id') || ''
    }

    if(elemSection.length === 1) {
        result.sectionId = elemSection.attr('data-id') || '';
    }

    switch(elemField.attr('data-type')) {

        case 'string':
        case 'date':
        case 'url':
        case 'email':
            break;

        case 'integer':
            if(result.value === '') result.value = null; else result.value = Number(result.value);
            break;

        case 'float':
        case 'money':
            if(result.value === '') result.value = null; else result.value = parseFloat(result.value);
            break;

        case 'paragraph':
        case 'paragraph-nlb':
        case 'csv':
            result.value = elemField.find('textarea').val();
            break;

        case 'checkbox':
            elemInput = elemField.children('.checkbox')
            result.value = (elemInput.hasClass('icon-check-box-checked')) ? 'true' : 'false';
            break;

        case 'radio':
            let selected = elemField.find('.radio-option.selected');
            if(selected.length === 0) result.value = null; else result.value = selected.attr('data-link');
            break;

        case 'buom':
        case 'single-select':
            if(elemField.hasClass('field-readonly')) {
                result.value    = elemField.attr('data-value');
                result.display  = elemField.attr('data-display');
            } else result.value = elemField.find('.picklist-input').first().attr('data-value');
            result.lookup = { link : result.value }
            if(typeof result.value === 'undefined') {
                result.value  = null;
                result.lookup = { link : null };
            }
            break;

        case 'multi-select':
            result.value = [];
            elemField.find('.picklist-selected-item').each(function() {
                result.value.push($(this).attr('data-link'));
            });
            if(result.value.length === 0) result.value = null;
            break;

        default : 

            // if(elemField.hasClass('image')) {
            //     result.type = 'image';
            // } else if(elemField.hasClass('paragraph')) {
            //     value           = elemField.find('textarea').val();
            //     result.value    = value;
            //     result.display  = value;
            // } else if(elemField.hasClass('radio')) {
            //     result.type  = 'picklist';
            //     result.value = null;
            //     elemField.find('input').each(function() {
            //     // elemField.children().each(function() {
            //         if($(this).prop('checked')) {
            //             result.value    = { 'link' : $(this).attr('value') };
            //             result.display  = $(this).siblings('label').first().html();
            //             result.type     = 'picklist';
            //         }
            //     });
            // } else if(elemField.hasClass('single-picklist')) {
            //     result.type  = 'single selection';
            //     result.value = elemInput.attr('data-value') || null;
            // } else if(elemField.hasClass('multi-picklist')) {
            //     result.value = [];
            //     elemField.find('.picklist-selected-item').each(function () {
            //         result.value.push({ link : $(this).attr('data-link')});
            //     });
            //     if(result.value.length === 0) result.value = null;
            // } else if(hasSelect) {
            //     elemInput = elemField.find('select');
            //     result.type ='picklist';
            //     if(elemInput.val() === '') {
            //         result.value = null;
            //     } else {
            //         result.value = {
            //             'link' : elemInput.val()
            //         };
            //         result.display = elemInput.val();
            //     }
            // } else if(elemField.hasClass('filtered-picklist')) {
            //     if(result.value === '') result.value = null; else result.value = { 'title' : result.value };
            //     result.type = 'filtred-picklist';
            // } else if(elemField.hasClass('float')) {
            //     if(result.value === '') result.value = null; else result.value = parseFloat(result.value);
            //     result.type = 'float';
            // } else if(elemField.hasClass('integer')) {
            //     if(result.value === '') result.value = null; else result.value = Number(result.value);
            //     result.type = 'integer';
            // } else if(elemField.hasClass('checkbox')) {
            //     result.value = (elemInput.is(':checked')) ? 'true' : 'false';
            // }

            break;
    }

    return result;

}
function getImagePayload(elemParent) {

    let result = null;

    elemParent.find('canvas.viewer-screenshot').each(function() {
        let elemField = $(this).closest('.field-value');
        result = {
            fieldId : elemField.attr('data-id'),
            value   : $(this)[0].toDataURL('image/jpg')
        }
    });


    return result;


    // if(!isBlank(idMarkup)) {

    //     let elemMarkupImage = $('#' + idMarkup);

    //     if(elemMarkupImage.length > 0) {
    //         params.image = {
    //             'fieldId' : elemParent.attr('data-field-id-markup'),
    //             'value'   : elemMarkupImage[0].toDataURL('image/jpg')
    //         }
    //     }

    // }


    // let sections = [];

    // elemParent.find('.section-fields').each(function() {

    //     let section = {
    //         'id'        : $(this).attr('data-id'),
    //         'fields'    : []
    //     };

    //     $(this).find('.field.editable').each(function() {

    //         let elemField = $(this).children('.field-value').first();
    //         let fieldData = getFieldValue(elemField);
            
    //         // if(!elemField.hasClass('multi-picklist')) {
    //             if(fieldData.value !== null) {
    //                 if(typeof fieldData.value !== 'undefined') {
    //                     if(fieldData.value !== '') {
    //                         section.fields.push({
    //                             fieldId   : fieldData.fieldId,
    //                             link      : fieldData.link,
    //                             value     : fieldData.value,
    //                             type      : fieldData.type,
    //                             title     : fieldData.title,
    //                             typeId    : fieldData.typeId,
    //                         });
    //                     }
    //                 }
    //             }
    //         // }

    //         if(elemField.hasClass('image')) {
    //             let elemCanvas = elemField.children('canvas');
    //             if(elemCanvas.length > 0) {
                    
    //             }
    //         }

    //     });

    //     if(section.fields.length > 0) sections.push(section);

    // });

    // return sections;

}
function validateForm(elemForm) {

    let result = true;

    $('.required-empty').removeClass('required-empty');

    elemForm.find('.field-value').each(function() {

        if($(this).parent().hasClass('required')) {

            let elemInput = $(this);
            let fieldData = getFieldValue($(this));

            if (isBlank(fieldData.value)) {
                elemInput.addClass('required-empty');
                result = false;
            }
        }
       
    });
    
    return result;
    
}
function clearAllFormFields(id) {

    let elemForm = $('#' + id);

    elemForm.find('.field-value').each(function() {
        $(this).children().val('');
    });

    elemForm.find('.radio-option').removeClass('selected');
    elemForm.find('.radio-option.default').click();
    elemForm.find('.picklist-input').val('');

}



// Insert Item Details
function insertDetails(link, params, data) {

    if(isBlank(link)) return;
    if(isBlank(data)) data   = {};

    params = params || {};

    const id = getPanelSettings('insertDetails', params, { link : link });
    
    genPanelElements(id);

    settings[id].isComponent = params.isComponent ?? data.isComponent ?? false;
    settings[id].modelId     = params.modelId     ?? data.modelId     ?? '';

    settings[id].sections    = data.sections    || [];
    settings[id].fields      = data.fields      || [];
    settings[id].permissions = data.permissions || [];
    settings[id].picklists   = data.picklists   || [];
    settings[id].load        = function() { insertDetailsData(id); }

    if(settings[id].isComponent) {
        settings[id].cloneable         = false;
        settings[id].picklistShortcuts = false;
    }

    genPanelToggleButtons(id, function() {
        $('#' + id + '-content').find('.section.collapsed').click();
    }, function() {
        $('#' + id + '-content').find('.section.expanded').click();
    });

    // genPanelCloneButton    (id);
    // genPanelWorkflowActions(id);

    const elemContent = $('#' + id + '-content');

    elemContent.addClass('sections');

    if(settings[id].narrowPanel) elemContent.addClass('narrow');

    if(settings[id].showAsCloneDialog) {

        genPanelFooterActionButton(id, 'clone-cancel', {
            label   : 'Cancel',
            title   : 'Cancel',
            default : false
        }, function() {             
            $('#overlay').hide();
            $('#' + id).hide();
        });

        genPanelFooterActionButton(id, 'clone-confirm', {
            label   : 'Clone',
            title   : 'Create clone in PLM',
            default : true
        }, function() {           
            appendOverlay(false);  
            submitClone(id, function(url) {
                $('#overlay').hide();
                $('#' + id).hide();
                settings[id].afterCloning(id, url);
            });
        });

    } else if(settings[id].editable) {

        genPanelFooterActionButton(id, 'save', {

            label   : settings[id].saveButtonLabel,
            title   : 'Save changes to PLM',
            default : true

        }, function() { 

            appendOverlay(false);
            submitEdit(settings[id].link, settings[id].sections, $('#' + id + '-content'), function() {
                $('#overlay').hide();
            });

        });

    }

    insertDetailsDone(id);

    settings[id].load();

}
function insertDetailsDone(id) {}
function insertDetailsData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let requestor = 'item.js | insertDetailsData()';

    let params = { 
        link        : settings[id].link, 
        isComponent : settings[id].isComponent, 
        modelId     : settings[id].modelId, 
        timestamp   : settings[id].timestamp,
        requestor   : requestor
    }

    let requests = [ $.get('/plm/details', params) ];

    params.useCache = settings[id].useCache;

    if(settings[id].sections.length === 0) requests.push($.get('/plm/sections', params));
    if(settings[id].fields.length   === 0) requests.push($.get('/plm/fields'  , params));

    if((settings[id].cloneable)) requests.push($.get('/plm/permissions', { link : settings[id].link, requestor : requestor}));

    if((settings[id].picklistShortcuts) && (settings[id].editable)) {
        requests.push($.get('/plm/bookmarks', { requestor : requestor }));
        requests.push($.get('/plm/recent'   , { requestor : requestor }));
    } else if((settings[id].bookmark) ) requests.push($.get('/plm/bookmarks', { requestor : requestor }));

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        if(settings[id].sections.length === 0) settings[id].sections = getResponseFromResponses(responses, '/plm/sections', settings[id].link).data;
        if(settings[id].fields.length   === 0) settings[id].fields   = getResponseFromResponses(responses, '/plm/fields'  , settings[id].link).data;

        settings[id].descriptor = responses[0].data.title;

        if(responses[0].data.hasOwnProperty('version')) {
            settings[id].descriptor = responses[0].data.title + ' ' + responses[0].data.version;
        }

        setPanelBookmarkStatus(id, responses);
        setPanelCloneStatus(id, responses);

        if(settings[id].workflowActions) {
            insertWorkflowActions(settings[id].link, {
                id          : id + '-workflow-actions',
                hideIfEmpty : true,
                onComplete  : function() { settings[id].load() }
            });
        }

        let bookmarks = [];
        let recents   = [];

        if((settings[id].picklistShortcuts)) {
            bookmarks = getResponseFromResponses(responses, '/plm/bookmarks').data;
            recents   = getResponseFromResponses(responses, '/plm/recent'   ).data;
            if(!bookmarks.hasOwnProperty('bookmarks'        )) bookmarks.bookmarks         = [];
            if(!recents.hasOwnProperty('recentlyViewedItems')) recents.recentlyViewedItems = [];;
        }

        insertDetailsFields(id, null, null, responses[0].data, settings[id], bookmarks, recents, function() {
            finishPanelContentUpdate(id);
            insertDetailsDataDone(id, responses[0].data);
        });

    });

}
function insertDetailsFields(id, sections, fields, data, panelSettings, bookmarks, recents, callback) {

    $('#' + id + '-processing').hide();

    if(isBlank(sections     )) sections      = settings[id].sections || [];
    if(isBlank(fields       )) fields        = settings[id].fields   || [];
    if(isBlank(panelSettings)) panelSettings = settings[id]          || {};

    let elemContent = $('#' + id + '-content');
    let sectionsIn  = panelSettings.sectionsIn  || [];
    let sectionsEx  = panelSettings.sectionsEx  || [];
    let fieldsIn    = panelSettings.fieldsIn    || [];
    let fieldsEx    = panelSettings.fieldsEx    || [];
    let fieldValues = panelSettings.fieldValues || panelSettings.createFieldValues || [];

    elemContent.scrollTop();
    panelSettings.derived = [];

    if(isBlank(panelSettings.expandSections  )) panelSettings.expandSections   = [];
    if(isBlank(panelSettings.collapseContents)) panelSettings.collapseContents = false;
    if(isBlank(panelSettings.firstSectionOnly)) panelSettings.firstSectionOnly = false;
    if(isBlank(panelSettings.editable        )) panelSettings.editable         = false;

    if(!panelSettings.editable   ) elemContent.addClass('readonly');    
    if(panelSettings.hideSections) elemContent.addClass('sections-hidden');    

    if(!isBlank(panelSettings.sectionsOrder)) {

        let sort = 1;

        for(let orderedSection of panelSettings.sectionsOrder) {
            for(let section of sections) {
                if(orderedSection === section.name) {
                    section.order = sort++;
                }
            }
        }

        for(let section of sections) {
            if(isBlank(section.order)) {
                section.order = sort++;
            }
        }

        sortArray(sections, 'order', 'Integer');

    }

    if(panelSettings.firstSectionOnly) {

        if(sectionsIn.length > 0) {
            
            sectionsIn.splice(1, sectionsIn.length - 1);
            
        } else if(sectionsEx.length > 0) {

            for(let section of sections) {
                if(!sectionsEx.includes(section.name)) {
                    sectionsIn.push(section.name);
                    break;
                }
            }

        } else {

            sectionsIn.push(sections[0].name);

        }

    } 

    for(let section of sections) {
        section.visible = false;
        if(sectionsIn.length === 0 || sectionsIn.includes(section.name)) {
            if(sectionsEx.length === 0 || !sectionsEx.includes(section.name)) {
                section.visible = true;
            }
        }
    }

    let allVisibleSectionsFields = getAllVisibleSectionsFieldIDs(sections);

    for(let field of fields) {

        field.id       = field.urn.split('.').pop();
        field.visible  = false;
        field.hasValue = false;
        field.setValue = null;
        field.required = isFieldRequired(field);

        if(field.visibility !== 'NEVER') {
            if(!panelSettings.requiredFieldsOnly || field.required) {
                if(fieldsIn.length === 0 || fieldsIn.includes(field.id)) {
                    if(fieldsEx.length === 0 || !fieldsEx.includes(field.id)) {
                        for(let section of allVisibleSectionsFields) {
                            if(section.fields.includes(field.id)) {
                                field.visible = true;
                                break;
                            }
                        }
                    }
                }
            }
        }
        for(let fieldValue of fieldValues) {
            if(fieldValue.fieldId === field.id) {
                field.hasValue = true;
                field.setValue = fieldValue.value;
                continue;
            }
        }
    }

    getFieldsPicklistsData(id, fields, function(picklistsData) {

        if(panelSettings.editable) {
            for(let field of fields) {
                if(!isBlank(field.derived)) {
                    if(field.derived) {

                        let source = field.derivedFieldSource.__self__.split('/').pop();
                        let isNew  = true;

                        for(let derived of panelSettings.derived) {
                            if(derived.source === source) {
                                isNew = false;
                                break;
                            }
                        }

                        if(isNew) {
                            panelSettings.derived.push({
                                fieldId : field.__self__.split('/').pop(),
                                source  : source
                            });
                        }
                    }
                }
            }
        }

        for(let section of sections) {

            if(!section.visible) continue;

            let sectionId   = section.__self__.split('/')[6];
            let isNew       = true;
            let sectionLock = false;
            let className   = (panelSettings.collapseContents) ? 'collapsed' : 'expanded';
            let elemSection = $('<div></div>');

            if(!isBlank(panelSettings.expandSections)) {
                if(panelSettings.expandSections.length > 0) {
                    className = (panelSettings.expandSections.includes(section.name)) ? 'expanded' : 'collapsed';
                }
            }

            if(!isBlank(data)) {
                if(!isBlank(data.sections)) {
                    for(let dataSection of data.sections) {
                        if(sectionId === dataSection.link.split('/')[10]) {
                            sectionLock = dataSection.sectionLocked;
                        }
                    }
                }
            }

            if(!panelSettings.hideSections) {

                if(panelSettings.saveSectionsToggle) {
                    for(let cacheSection of cacheSections) {
                        if(cacheSection.link === id + section.__self__) {
                            isNew     = false;
                            className = cacheSection.className;
                        }
                    }
                }

                if(isNew) {
                    cacheSections.push({
                        link      : id + section.__self__, 
                        className : className
                    })
                }

                elemSection = $('<div></div>').appendTo(elemContent)
                    .attr('data-urn', section.urn)
                    .attr('data-link', section.__self__)
                    .addClass('section')
                    .addClass(className)
                    .html(section.name)
                    .attr('title', 'Keep the [Shift] key pressed when clicking this section to toggle all sections at once')
                    .click(function(e) {
                        
                        $(this).next().toggle();
                        $(this).toggleClass('expanded').toggleClass('collapsed');

                        if (e.shiftKey) {
                            if($(this).hasClass('expanded')) {
                                $(this).siblings('.section').addClass('expanded').removeClass('collapsed');
                                $(this).siblings('.section-fields').show();
                            } else {
                                $(this).siblings('.section').removeClass('expanded').addClass('collapsed');
                                $(this).siblings('.section-fields').hide();
                            }
                        }
    
                        for(let cacheSection of cacheSections) {
                            if(cacheSection.link === id + $(this).attr('data-link')) {
                                cacheSection.className = $(this).hasClass('expanded') ? 'expanded' : 'collapsed';
                            }
                        }

                    });

            }

            let elemFields = $('<div></div>').appendTo(elemContent)
                .addClass('section-fields')
                .attr('data-id', sectionId);


            if(className !== 'expanded') elemFields.toggle();

            if((section.type === 'CLASSIFICATION') && (!isBlank(data))) {

                let sectionId = section.__self__.split('/').pop();

                for(let dataSection of data.sections) {

                    let dataSectionId = dataSection.link.split('/').pop();

                    if(dataSectionId === sectionId) {

                        elemSection.html(section.name + ' : ' + dataSection.classificationName);

                        sortArray(dataSection.fields, 'title');

                        for(let dataSectionField of dataSection.fields) {

                            let fieldId = dataSectionField.__self__.split('/').pop();

                            if(fieldsIn.length === 0 || fieldsIn.includes(fieldId)) {
                                if(fieldsEx.length === 0 || !fieldsEx.includes(fieldId)) {

                                    let wsField = {
                                        id              : dataSectionField.__self__.split('/').pop(),
                                        name            : dataSectionField.title,
                                        type            : dataSectionField.type,
                                        classId         : dataSection.classificationId,
                                        unitOfMeasure   : null,
                                        urn             : dataSectionField.urn,
                                        value           : dataSectionField.value || null,
                                        editability     : dataSectionField.editability || 'NEVER',
                                        visible         : true,
                                        visibility      : 'ALWAYS'
                                    };

                                    let fieldTypeId = wsField.type.link.split('/').pop();

                                    switch(fieldTypeId) {

                                        case '2':
                                        case '4':
                                            wsField.type.title = 'Single Line Text';
                                            break;
                                        
                                        case '20':
                                            wsField.type.title = 'Single Selection';
                                            break;

                                    }

                                    let elemField = insertDetailsField(wsField, data, elemFields, panelSettings, sectionLock, bookmarks, recents, picklistsData);

                                    if(typeof elemField !== 'undefined') elemField.find('.field-value').addClass('field-classification');

                                }
                            }
                        }
                    }
                }
                
            } else {

                for(let sectionField of section.fields) {

                    let fieldId  = sectionField.link.split('/')[8];
                    let included = false;

                    if(sectionField.type === 'MATRIX') {
                        for(let matrix of section.matrices) {
                            if(matrix.urn === sectionField.urn) {
                                for(let matrixFields of matrix.fields) {
                                    for(let matrixField  of matrixFields) {
                                        if(matrixField !== null) {
                                            for(let wsField of fields) {
                                                
                                                if(wsField.urn === matrixField.urn) {
                                                    // let matrixFieldId = matrixField.link.split('/').pop();
                                                    if(wsField.visible) {
                                                    // if(fieldsIn.length === 0 || fieldsIn.includes(matrixFieldId)) {
                                                        // if(fieldsEx.length === 0 || !fieldsEx.includes(matrixFieldId)) {
                                                            insertDetailsField(wsField, data, elemFields, panelSettings, sectionLock, bookmarks, recents, picklistsData);
                                                            included = true;
                                                        // }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    } else if(sectionField.type === 'MDM') {
                        insertDetailsField({
                            urn          : '.' + sectionField.id,
                            name         : sectionField.name,
                            hasValue     : false,
                            visible      : (!sectionField.isHidden),
                            editability  : (sectionField.isReadOnly) ? 'NEVER' : 'ALWAYS',
                            formulaField : false,
                            type         : { title : 'Single Line Text', link : '/-' },
                            unitOfMeasure : null
                        }, data, elemFields, panelSettings, false, false, false, picklistsData);
                        included = true;
                    } else {
                        for(let wsField of fields) {
                            if(wsField.urn === sectionField.urn) {
                                if(wsField.visible) {
                                    insertDetailsField(wsField, data, elemFields, panelSettings, sectionLock, bookmarks, recents, picklistsData);
                                    included = true;
                                }
                            }
                        }
                    }

                // if(sectionField.derived) included = false;

                    if(!included) {
                        for(let fieldValue of fieldValues) {
                            for(let wsField of fields) {
                                if(wsField.urn === sectionField.urn) {
                                    if(fieldValue.fieldId === fieldId) {
                                       
                                        wsField.hasValue = true;
                                        let elemField = insertDetailsField(wsField, data, elemFields, panelSettings, sectionLock, bookmarks, recents, picklistsData);
                                        elemField.addClass('hidden');
                                        // insertHiddenDetailsField(wsField, elemFields, fieldValue);
                                    }
                                }
                            }
                        }
                    }


                }
            }

            if(elemFields.children().length === 0) {
                elemFields.remove();
                elemSection.remove();
            }

        }

        insertAllPicklistData(panelSettings, picklistsData, elemContent);

        callback();

    });

}
function submitEdit(link, sections, elemParent, callback) {

    if(!validateForm(elemParent)) {

        showErrorMessage('Error', 'Field validations are not met');
        callback();

    } else {

        let params = { 
            link     : link,
            sections : sections,
            fields   : getFieldValues(elemParent, '.changed')
        };

        if(params.fields.length === 0) callback();
        else {
            $.post('/plm/edit', params, function(response) {
                elemParent.find('.field-value.changed').removeClass('changed');
                callback(response);
            });
        }
    }
        
}
function getFieldsPicklistsData(id, fields, callback) {
    
    if(!settings[id].editable) { callback([]); return; }

    if(settings[id].hasOwnProperty('picklists')) {
        if(settings[id].picklists.length > 0) { callback(settings[id].picklists); return; }
    }

    if(isBlank(settings[id].createContextItemFields)) settings[id].createContextItemFields = [];
    if(isBlank(settings[id].fieldsIn         )) settings[id].fieldsIn          = [];
    if(isBlank(settings[id].fieldsEx         )) settings[id].fieldsEx          = [];

    let picklistsData     = [];
    let picklistsLinks    = [];
    let picklistsRequests = [];    

    for(let field of fields) {

        let fieldId   = field.urn.split('.').pop();
        let fieldName = field.name;

        if(fieldId !== settings[id].createContextItemField) {
            if(!settings[id].createContextItemFields.includes(fieldId)) {
                if(field.visibility !== 'NEVER') {
                    if(field.editability !== 'NEVER') {
                        if(isBlank(field.visible)) field.visible = true;
                        if(field.visible) {
                            if(settings[id].fieldsIn.length === 0 || settings[id].fieldsIn.includes(fieldId) || settings[id].fieldsIn.includes(fieldName)) {
                                if(settings[id].fieldsEx.length === 0 || ((!settings[id].fieldsEx.includes(fieldId)) && (!settings[id].fieldsEx.includes(fieldName)))) {
                                    if(!isBlank(field.picklist)) {
                                        if(!picklistsLinks.includes(field.picklist)) {
                                            picklistsLinks.push(field.picklist);
                                            if(field.type.title === 'Radio Button') {
                                                let useCache = isBlank(field.picklistFieldDefinition) ? settings[id].useCache : false;
                                                let limit    = isBlank(field.picklistFieldDefinition) ? 100 : 15;
                                                picklistsRequests.push($.get('/plm/picklist', { link : field.picklist, limit : limit, useCache : useCache }));
                                            } else {
                                                picklistsData.push({
                                                    link       : field.picklist,
                                                    items      : [],
                                                    totalCount : -1
                                                });
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    Promise.all(picklistsRequests).then(function(responses) {   
        for(let response of responses) {
            picklistsData.push(response.data);
        }
        if(settings[id].useCache) settings[id].picklists = picklistsData;
        callback(picklistsData);
    });

}
function insertAllPicklistData(settings, picklistsData, elemContent) {

    let requests = [];

    for(let picklist of picklistsData) {

        let params     = { 
            link  : picklist.link, 
            limit : settings.picklistLimit 
        }


        if(picklist.totalCount < 0) requests.push($.get('/plm/picklist', params))
    }

    Promise.all(requests).then(function(responses) {

        for(let picklist of picklistsData) {
            for(let response of responses) {
                if(response.params.link === picklist.link) {
                    picklist.items = response.data.items;
                    picklist.totalCount = response.data.totalCount;
                }
            }
        }

        elemContent.find('input.picklist-input').each(function() {
            updatePickListOptions($(this), 0, false, picklistsData);
        });

    });

}
function getAllVisibleSectionsFieldIDs(sections) {

    let results = [];

    for(let section of sections) {

        if(section.visible) {

            let newSection = {
                link   : section.__self__,
                fields : []
            };

            for(let field of section.fields) {
                if(field.type === 'MATRIX') {
                    for(let matrix of section.matrices) {
                        if(matrix.urn === field.urn) {
                            for(let matrixFields of matrix.fields) {
                                for(let matrixField  of matrixFields) {
                                    if(matrixField !== null) {
                                        let matrixFieldId = matrixField.link.split('/').pop();
                                        newSection.fields.push(matrixFieldId)
                                    }
                                }
                            }
                        }
                    }
                } else if(field.type === 'MDM') {
                    newSection.fields.push(field.name);
                } else {
                    let fieldId = field.urn.split('.').pop();
                    newSection.fields.push(fieldId);
                }
            }

            results.push(newSection);

        }

    }

    return results;

}
function insertDetailsField(field, data, elemFields, settings, sectionLock, bookmarks, recents, picklistsData) {

    if(isBlank(sectionLock)) sectionLock = false;
    if(isBlank(bookmarks  )) bookmarks   = false;
    if(isBlank(recents    )) recents     = false;

    if(isBlank(settings)) {
        settings = {
            hideComputed      : false,
            hideReadOnly      : false,
            hideLabels        : false,
            suppressLinks     : false,
            editable          : false,
            picklistShortcuts : false,
            fieldsIn          : []
        }
    } else {
        if(isBlank(settings.fieldsIn)) settings.fieldsIn = [];
    }

    let hideComputed = settings.hideComputed || false;
    let hideReadOnly = settings.hideReadOnly || false;
    let hideLabels   = settings.hideLabels   || false;
    let editable     = settings.editable     || false;

    if(!field.hasValue) {
        if(!field.visible) return;
        if(field.visibility === 'NEVER') return;
        if((field.editability === 'NEVER') && hideReadOnly) return;
        if(field.formulaField  && hideComputed) return;
    }

    // let value    = null;
    // let urn      = field.urn.split('.');
    // let fieldId  = urn[urn.length - 1];
    let readonly = (!settings.editable || field.editability === 'NEVER' || (field.editability !== 'ALWAYS' && (typeof data === 'undefined')) || field.formulaField);
    // let required = isFieldRequired(field, fieldId, settings);

    if(sectionLock) { readonly = true; editable = false; }

    if(readonly) editable = false;

    // if(!required && settings.requiredFieldsOnly) return;

    let elemField = $('<div></div>')
        .addClass('field')
        .addClass('content-item')
        .attr('id', 'field-' + field.id)
    let elemValue = $('<div></div>').attr('data-class-id', field.classId || '');
    let elemInput = $('<input>');

    // setFieldDataAndClasses(elemValue, field, settings.editable); // moved to function insertField

    if(!hideLabels) $('<div></div>').appendTo(elemField).addClass('field-label').html(field.name);

    if(!isBlank(data)) {
        if(data.hasOwnProperty('sections')) {
            for(let nextSection of data.sections) {
                for(let itemField of nextSection.fields) {
                    if(itemField.hasOwnProperty('urn')) {
                        let urn = itemField.urn.split('.');
                        let itemFieldId = urn[urn.length - 1];
                        if(field.id === itemFieldId) {
                            // value = itemField.value;
                            break;
                        }
                    }
                }
            }
        }
    }

    // if(isBlank(value)) {
        // if(field.hasOwnProperty('value')) value = field.value;
    // }

    // if(typeof value === 'undefined') value = null;

   
    insertField(settings, elemValue, field, data, picklistsData, bookmarks, recents);

    /*switch(field.type.title) {

        case 'Auto Number':
            value = (value !== null) ? value : '';
            if(editable) {            
                elemValue.addClass('auto-number');
                elemValue.addClass('string');
                elemValue.append(elemInput);
                elemInput.val(value);
            } else {
                elemValue.html(value);
            }
            break;

        case 'Single Line Text':
            elemValue.addClass('single-line-text');
            if(field.formulaField) {
                elemValue.addClass('computed');
                elemValue.addClass('no-scrollbar');
                elemValue.html($('<div></div>').html(value).text());
            } else {
                elemValue.addClass('string');
                value = (value === null) ? '' : value;
                if(editable) {
                    elemInput.val(value);
                    if(field.fieldLength !== null) {
                        elemInput.attr('maxlength', field.fieldLength);
                        elemInput.css('max-width', field.fieldLength * 8 + 'px');
                    }
                    elemValue.append(elemInput);
                } else {
                    elemValue.html(value);
                }
            }
            break;

        case 'Paragraph':
            elemValue.addClass('paragraph');
            if(editable) {
                elemInput = $('<textarea></textarea>');
                elemValue.append(elemInput);
                // if(value !== null) elemValue.val($('<div></div>').html(value).text());
                if(value !== null) elemInput.html(value);
            } else {
                elemValue.html($('<div></div>').html(value).text());
            }
            break;

        case 'URL':
            elemValue.addClass('url');
            if(editable) {
                elemValue.append(elemInput);
                if(value !== null) elemInput.val(value);
            } else {
                elemInput = $('<div></div>');
                elemValue.addClass('link');
                elemValue.append(elemInput);
                if(value !== '') {
                    elemInput.attr('onclick', 'window.open("' + value + '")');
                    elemInput.html(value);
                }
            }
            break;

        case 'Integer':
            if(value === null) value = '';
            if(editable) {
                elemValue.addClass('integer');
                elemValue.append(elemInput);
                elemInput.val(value);
            } else {
                elemValue.html(value);
            }
            break;
            
        case 'Float':
        case 'Money':
            if(value === null) value = '';
            if(editable) {
                elemValue.addClass('float');
                elemValue.append(elemInput);
                elemInput.val(value);
            } else {
                elemValue.html(value);
            }
            break;

        case 'Date':
            if(editable) {
                elemInput.attr('type', 'date');
                elemValue.addClass('date');
                elemValue.append(elemInput);
                if(value !== null) elemInput.val(value);
            } else {
                if(value !== null) {
                    var date = new Date(value);
                    value = date.toLocaleDateString();
                }
                elemValue.html(value);
            }
            break;
            
        case 'Check Box':
            elemInput.attr('type', 'checkbox');
            elemValue.addClass('checkbox');
            elemValue.append(elemInput);
            if(value !== null) if(value === 'true') elemInput.attr('checked', true);
            break;

        case 'Single Selection':
        case 'Multiple Selection':
            elemValue.addClass((field.type.title === 'Multiple Selection') ? 'multi-picklist' : 'single-picklist');
            if(editable) {

                if(field.type.title === 'Multiple Selection') {
                    let elemControls = $('<div></div>').appendTo(elemValue).addClass('picklist-controls');
                    elemControls.append(elemInput);
                    insertFieldPicklistControls(field, elemControls, elemInput, settings, field.picklistFieldDefinition, value, bookmarks, recents);
                    $('<div></div>').appendTo(elemValue).addClass('picklist-selected-items').addClass('hidden');
                } else {
                    elemValue.append(elemInput);
                    insertFieldPicklistControls(field, elemValue, elemInput, settings, field.picklistFieldDefinition, value, bookmarks, recents);
                }

                updatePickListOptions(elemInput, 0, false, picklistsData);

            } else if(field.type.title === 'Multiple Selection') {

                if(value !== null) {
                    for(optionValue of value) {
                        let elemOption = $('<div></div>');
                            elemOption.attr('data-link', optionValue.link);
                            elemOption.html(optionValue.title);
                            elemOption.appendTo(elemValue);
                            if(!suppressLinks) {
                                elemOption.addClass('picklist-selected-item');
                                elemOption.click(function() { openItemByLink($(this).attr('data-link')); });
                            }
                    }
                }

            } else {
                elemValue = $('<div></div>');
                elemValue.addClass('string');
                if(value !== null) {
                    elemValue.html(value.title);
                    if(field.type.link === '/api/v3/field-types/23') {
                        elemValue.attr('data-item-link', value.link);
                        if(!suppressLinks) {
                            elemValue.addClass('link');
                            elemValue.attr('onclick', 'openItemByURN("' + value.urn + '")');
                        }
                    }
                }
                if(field.type.link === '/api/v3/field-types/23') elemValue.addClass('linking');
            }
            break;

        // case 'Multiple Selection':
        //     elemValue.addClass('multi-picklist');
        //     console.log(field);
        //         if(value !== null) {
        //             for(optionValue of value) {
        //                 let elemOption = $('<div></div>');
        //                     elemOption.attr('data-link', optionValue.link);
        //                     elemOption.html(optionValue.title);
        //                     elemOption.appendTo(elemValue);
        //                     if(!suppressLinks) {
        //                         elemOption.addClass('field-multi-picklist-item');
        //                         elemOption.click(function() { openItemByLink($(this).attr('data-link')); });
        //                     }
        //             }
        //         }
        //     break;

        case 'Filtered':
            if(editable) {
                
                elemValue.addClass('filtered-picklist').append(elemInput);
                elemInput.attr('data-filter-list', field.picklist)
                    .attr('data-filter-field', field.picklistFieldDefinition.split('/')[8])
                    .addClass('filtered-picklist-input')
                    .click(function() {
                        getFilteredPicklistOptions($(this));
                    });
                
                if(value !== null) elemInput.val(value);
                
                $('<div></div>').appendTo(elemValue)
                    .addClass('filtered-picklist-options');
                
                $('<div></div>').appendTo(elemValue)
                    .addClass('icon')
                    .addClass('icon-close')
                    .addClass('xxs')
                    .click(function() {
                        clearFilteredPicklist($(this));
                    });

            } else {
                elemValue = $('<div></div>');
                elemValue.addClass('string')
                if(value !== null) {
                    if(typeof value === 'string') elemValue.html(value);
                    else elemValue.html(value.title);
                    if(field.type.link === '/api/v3/field-types/23') {
                        elemValue.attr('onclick', 'openItemByURN("' + value.urn + '")')
                            .attr('data-item-link', value.link)
                            .addClass('link');
                    }
                }
                if(field.type.link === '/api/v3/field-types/23') elemValue.addClass('linking');
            }
            break;

        case 'BOM UOM Pick List':
            if(editable) {
                
                elemInput = $('<select>');
                elemValue.addClass('picklist');
                elemValue.append(elemInput);

                let elemOptionBlank = $('<option></option>');
                    elemOptionBlank.attr('value', null);
                    elemOptionBlank.appendTo(elemInput);

                getPickListOptions(elemInput, field.picklist, fieldId, 'select', value, picklistsData);

            } else {
                elemInput = $('<div></div>');
                elemValue.addClass('string');
                elemValue.append(elemInput);

                if(value !== null) {
                    elemInput.html(value.title);
                    if(field.type.link === '/api/v3/field-types/28') {
                        elemInput.attr('data-item-link', value.link);
                    }
                }
                if(field.type.link === '/api/v3/field-types/28') elemValue.addClass('bom-uom');
            }
            break;

        case 'Image':
            elemValue.addClass('drop-zone');
            elemValue.addClass('image');
            getImageField(elemValue, value);
            break;

        case 'Radio Button':
            if(editable) {
                elemValue = $('<div></div>');
                elemValue.addClass('radio');
                getPickListOptions(elemValue, field.picklist, fieldId, 'radio', value, picklistsData);
            } else {
                // elemValue = $('<input>');
                // elemValue.addClass('string');
                if(value !== null) elemValue.html(value.title);
            }
            break;

        default:

            if(!isBlank(field.defaultValue)) {
                elemValue.val(field.defaultValue);
            }

            break;

    }*/

    elemValue.addClass('field-value');

    // elemValue.attr('data-id'        , fieldId);
    // elemValue.attr('data-title'     , field.name);
    // elemValue.attr('data-link'      , field.__self__);
    // elemValue.attr('data-type-id'   , field.type.link.split('/')[4]);

    if(readonly) {
        elemInput.attr('readonly', true);
        elemInput.attr('disabled', true);
        // elemValue.addClass('readonly');    
        // elemField.addClass('readonly');    
    } else {
        // elemField.addClass('editable');               

        if(field.hasOwnProperty('fieldValidators')) {
            if(field.fieldValidators !== null) {
                for(let validator of field.fieldValidators) {
                    if(validator.validatorName === 'required') {
                        elemField.addClass('required');
                    } else if(validator.validatorName === 'dropDownSelection') {
                        elemField.addClass('required');
                    } else if(validator.validatorName === 'maxlength') {
                        elemValue.attr('maxlength', validator.variables.maxlength);
                    }
                }
            }
        }

    }
    
    if(hideLabels) {
        if(elemFields !== null) {
            elemValue.appendTo(elemFields); 
            elemValue.addClass('content-item');
        }
        return elemValue;
    } else {
        elemValue.appendTo(elemField);
        if(elemFields !== null) elemField.appendTo(elemFields);
        return elemField;
    }
    
}
function insertField(settings, elemParent, field, data, picklistsData, bookmarks, recents) {

    if(field.visibility === 'NEVER') elemParent.addClass('hidden');

    if(isBlank(field.id)) field.id = field.fieldId;
    if(isBlank(field.id)) field.id = field.urn.split('.').pop();

    let value     = (field.hasValue) ? field.setValue : getFieldValueFromResponseData(field.id, data) || '';
    let editable  = settings.editable || false;
    let elemInput = $('<input>').attr('data-id', field.id);

    settings.readonly = (field.editability === 'NEVER') || (field.formulaField) || (field.type.title === 'Image') || false;

    if(settings.readonly) editable = false;
    if(   field.readonly) editable = false;

    setFieldDataAndClasses(elemParent, field, settings.editable);

    if(!editable) {

        if(value === null) value = '';

        let displayValue = value;

        if(field.unitOfMeasure !== null) displayValue = value + ' ' + field.unitOfMeasure;

        switch(field.type.title) {

            case 'Auto Number':
                elemParent.html(value);
                break;
            
            case 'Single Line Text':
                if(field.formulaField) {
                    elemParent.addClass('field-computed');
                    elemParent.addClass('no-scrollbar');
                    elemParent.html($('<div></div>').html(displayValue).text());
                } else elemParent.html(displayValue);
                break;

            case 'Date':
                if(!isBlank(value)) {
                    var date = new Date(value);
                    elemParent.html(date.toLocaleDateString());
                }
                break;

            case 'Integer':
                elemParent.html(displayValue);
                break;

            case 'Float':
            case 'Money':
                value = (value !== '') ? parseFloat(value).toFixed(field.fieldPrecision) : '';
                if(value === '' ) { 
                    displayValue = '';
                } else if(field.unitOfMeasure !== null) { displayValue = value + ' ' + field.unitOfMeasure; }
                elemParent.html(displayValue);
                break;

            case 'Paragraph':
            case 'Paragraph w/o Line Breaks':
                elemParent.html(value);
                break;

            case 'Check Box':
                insertFieldCheckBox(elemParent, value, editable);
                break; 

            case 'URL':
                elemParent.html(value);
                if(!isBlank(value)) elemParent.click(function() { 
                    let url = $(this).html();
                        if(url.indexOf('http') < 0) url = 'https://' + url;
                        window.open(url);
                });
                break;

            case 'Email':
                elemParent.html(value);
                if(!isBlank(value)) elemParent.click(function() { window.open('mailto:' + value); });
                break;

            case 'CSV':
                elemParent.html(value);
                break;
 

            case 'Radio Button':
                if(!isBlank(value)) elemParent.html(value.title);
                if(!isBlank(field.picklistFieldDefinition)) {
                    if(!settings.suppressLinks) {
                        elemParent.addClass('with-link');
                        elemParent.click(function() { openItemByLink(value.link); })
                    }
                }
                break; 

            case 'Single Selection':
            case 'Pick List (With search filter)':
            case 'Linking Pick List (With search filter)':                
                elemParent.addClass('nowrap');
                if(!isBlank(value)) elemParent.html(value.title);
                if(!isBlank(field.picklistFieldDefinition)) {
                    if(!settings.suppressLinks) {
                        elemParent.addClass('with-link');
                        if(value !== '') elemParent.click(function() { openItemByLink(value.link); })
                    }
                }
                break;       
                
            case 'Filtered':
                elemParent.addClass('nowrap');
                if(!isBlank(value)) {
                    if(typeof value === 'string') elemParent.html(value);
                    else elemParent.html(value.title);
                    // if(field.type.link === '/api/v3/field-types/23') {
                    //     elemValue.attr('onclick', 'openItemByURN("' + value.urn + '")')
                    //         .attr('data-item-link', value.link)
                    //         .addClass('link');
                    // }
                }
                break;

            case 'Multiple Selection':
                let elemList = $('<div></div>').addClass('picklist-selected-items').appendTo(elemParent);
                for(let item of value) {
                    $('<div></div>').appendTo(elemList).addClass('picklist-selected-item').addClass('nowrap').html(item.title).attr('data-link', item.link);
                }
                if(!isBlank(field.picklistFieldDefinition)) {
                    if(!settings.suppressLinks) {
                        elemList.children().addClass('with-link');
                        elemList.children().click(function() {  
                            openItemByLink($(this).attr('data-link'));
                        });
                    }
                }
                break;  

            case 'Image':
                insertFieldImage(elemParent, value);
                break;

            case 'BOM UOM Pick List':
                if(!isBlank(value)) elemParent.html(value.title);
                break;     

            default : 
                console.log('insertField ReadOnly');
                console.log(field);
                console.log(value);
                console.log(field.type.title);
                break;
        }

    } else {
    
        switch(field.type.title) {

            case 'Single Line Text':
                elemInput.appendTo(elemParent).addClass('single-line-text');
                elemInput.on('focus', function() {
                    let elemField = $(this).parent();
                    if(!elemField.hasClass('changed')) $(this).attr('data-initial-value', $(this).val());
                });
                elemInput.on('keyup', function() { 
                    let elemField = $(this).parent();
                    if($(this).val() !== $(this).attr('data-initial-value')) {
                        elemField.addClass('changed');
                        matchSelectionAndInstancesOnEdit(elemField);
                    } else elemField.removeClass('changed');
                    if($(this).val() !== '') $(this).parent().removeClass('required-empty');
                });
                if(!isBlank(value)) elemInput.val(value).attr('data-initial-value', value);
                break;            

            case 'Date':
                elemInput.appendTo(elemParent).attr('type', 'date').addClass('date');
                elemInput.click(function(e) {
                    e.stopPropagation();
                });
                elemInput.on('change', function() { 
                    let elemField = $(this).parent();
                    elemField.addClass('changed');
                    matchSelectionAndInstancesOnEdit(elemField);
                });
                if(!isBlank(value)) {
                    if(value.indexOf('/') > -1) {
                        let split = value.split('/');
                        value = split[2] + '-' + split[0] + '-' + split[1];
                    }
                    elemInput.val(value);
                }
                break;

            case 'Integer':
                elemInput.appendTo(elemParent).addClass('integer');
                elemInput.attr('type', 'number');
               
                elemInput.on('keyup', function() { $(this).parent().addClass('changed')});
                if(!isBlank(value)) elemInput.val(value);
                break;

            case 'Float':
            case 'Money':
                value = (value !== '') ? parseFloat(value).toFixed(field.fieldPrecision) : '';
                elemInput.appendTo(elemParent).addClass('float');
                elemInput.attr('type', 'number');
                elemInput.on('keyup', function() { $(this).parent().addClass('changed')});
                if(!isBlank(value)) elemInput.val(value);
                break;

            case 'Paragraph':
            case 'Paragraph w/o Line Breaks':
            case 'CSV':
                elemInput = $('<textarea></textarea');
                elemInput.appendTo(elemParent).addClass('paragraph');
                elemInput.on('keyup', function() { $(this).parent().addClass('changed')});
                if(!isBlank(value)) elemInput.val(value);
                break;

            case 'Check Box':
                insertFieldCheckBox(elemParent, value, editable);
                break;

            case 'URL':
                elemInput.appendTo(elemParent).addClass('url');
                elemInput.on('keyup', function() { $(this).parent().addClass('changed')});
                if(!isBlank(value)) elemInput.val(value);
                $('<div></div>').appendTo(elemParent)
                    .attr('title', 'Open URL in new tab')
                    .addClass('field-action')
                    .addClass('button')
                    .addClass('icon')
                    .addClass('icon-open').click(function() {
                        let url = $(this).prev().val();
                        if(url.indexOf('http') < 0) url = 'https://' + url;
                        window.open(url);
                    });
                break;

            case 'Email':
                elemInput.appendTo(elemParent).addClass('email');
                elemInput.on('keyup', function() { $(this).parent().addClass('changed')});
                if(!isBlank(value)) elemInput.val(value);
                $('<div></div>').appendTo(elemParent)
                    .attr('title', 'Click to send new mail to the given address')
                    .addClass('field-action')
                    .addClass('button')
                    .addClass('icon')
                    .addClass('icon-send').click(function() {
                        window.open('mailto:' + $(this).prev().val());
                    });                
                break;

            case 'Radio Button':
                elemInput = insertFieldRadios(field, picklistsData, value);
                elemInput.appendTo(elemParent).addClass('radio');
                break;

            case 'Single Selection':
            case 'Multiple Selection':
            case 'BOM UOM Pick List':
            case 'Pick List (With search filter)':
            case 'Linking Pick List (With search filter)':
                elemInput = insertFieldPicklistControls(settings, field, elemParent, value, bookmarks, recents);
                updatePickListOptions(elemInput, 0, false, picklistsData);
                break;

            case 'Filtered':
                // elemValue.addClass('filtered-picklist').append(elemInput);
                elemInput.appendTo(elemParent).addClass('filtered-picklist');
                elemInput.attr('data-filter-list', field.picklist)
                    .attr('data-filter-field', field.picklistFieldDefinition.split('/')[8])
                    .addClass('filtered-picklist-input')
                    .click(function() {
                        getFilteredPicklistOptions($(this));
                    });
                
                // if(value !== null) elemInput.val(value);
                
                $('<div></div>').appendTo(elemParent).addClass('filtered-picklist-options');
                
                $('<div></div>').appendTo(elemParent)
                    .addClass('icon')
                    .addClass('icon-close')
                    .addClass('xxs')
                    .click(function() {
                        clearFilteredPicklist($(this));
                    });
                break;

            default : 
                console.log('insertField : Unsuppoorted field.type');
                console.log(field);
                break;

        }

        if(field.hasOwnProperty('unitOfMeasure')) {
            if(field.unitOfMeasure !== null) {
                $('<div></div>').appendTo(elemParent)
                    .addClass('field-unit')
                    .html(getUnitAbbreviation(field.unitOfMeasure));
            }
        }

        if(field.required) elemInput.addClass('column-required');

    }

    return elemInput; 
  
}
function matchSelectionAndInstancesOnEdit(elemField) {

    let elemContentItem = elemField.closest('.content-item');
    let elemContent     = elemContentItem.parent();
    let isTypeTBody     = elemContent.is('tbody');
    let topPanel        = getTopPanel(elemField);


    if(!isTypeTBody) return;

    let link     = elemContentItem.attr('data-link');
    let indexRow = elemField.parent().index();
    let indexCol = elemField.index();

    elemContent.children('.content-item').each(function() {

        let elemRow = $(this);

        if(elemRow.index() !== indexRow) {

            if(elemRow.hasClass('checked') || elemRow.attr('data-link') === link) {

                elemRow.addClass('changed');
                let elemCopy = elemRow.children().eq(indexCol);
                copyFieldValue(elemField, elemCopy);
                elemCopy.addClass('changed');

            }

        }

    });

    updatePanelCalculations(topPanel.id);

}
function setFieldValue(elemField, value, display) {

    if(elemField.hasClass('field-type-multi-select')) {

        let elemList = elemField.find('.picklist-selected-items');
            elemList.removeClass('hidden');
            elemList.siblings().addClass('hidden');

        for(let index in value) {
            insertPicklistSelectedItem({}, elemList, value[index], display[index]);
        }

    } else if(elemField.hasClass('field-type-single-select')) {
        
        let elemInput = elemField.find('.picklist-input');

        if(value === null) {
            elemInput.val('').attr('data-value', '');
        } else if(typeof value === 'object') {
            elemInput.val(value.display || value.title).attr('data-value', value.value || value.link)
        } else {
            elemInput.val(display).attr('data-value', value);
        }

    } else if(elemField.hasClass('field-type-radio')) {

        let elemSelected  = elemField.find('.radio-option.selected');
        let valueSelected = '';

        if(elemSelected.length > 0) valueSelected = elemSelected.attr('data-link');

        if(valueSelected !== value) {
            elemSelected.removeClass('selected');
            elemField.find('.radio-option').each(function() {
                if($(this).attr('data-link') === value) $(this).addClass('selected');
            });
        }
        
    } else if(elemField.hasClass('field-type-checkbox')) {
    } else {
        elemField.children().val(value.display || value);
    }

}
function copyFieldValue(elemSource, elemTarget) {

    let fieldData = getFieldValue(elemSource);

    setFieldValue(elemTarget, fieldData.value, fieldData.display);

}
function getFieldValueFromResponseData(fieldId, data) {

    if(isBlank(data)) return null;

    if(data.hasOwnProperty('sections')) {

        for(let section of data.sections) {
            for(let field of section.fields) {
                if(!isBlank(field.__self__)) {
                    let id = field.__self__.split('/').pop();
                    if(id === fieldId) return field.value;
                }
            }
        }

    } else if(data.hasOwnProperty(fieldId)) {
        return data[fieldId];
    } else {
        for(let field of data) {
            let id = field.id || '';
            if(isBlank(id)) {
                     if(!isBlank(field.fieldId )) id = field.fieldId;
                else if(!isBlank(field.__self__)) id = field.__self__.split('/').pop();
                else if(!isBlank(field.urn     )) id = field.urn.split('.').pop();
                field.id = id;
            }
            if(id === fieldId) return field.value;
        }
    }

    if(data.hasOwnProperty('fields')) {
        for(let field of data.fields) {
            if(field.name === fieldId) return field.displayValue;
        }
    }

    return null;

}
function setFieldDataAndClasses(elem, field, editable) {

    let fieldId  = field.fieldId || field.urn.split('.').pop();
    let readonly = (field.editability === 'NEVER') || field.formulaField || field.readonly || false;

    elem.attr('data-id'     , fieldId);
    elem.attr('data-link'   , field.__self__);
    elem.attr('data-title'  , field.name);
    elem.attr('data-type-id', field.type.link.split('/').pop());

    elem.addClass('field-id-' + fieldId);

    if(readonly) editable = false;
    if(editable) elem.addClass('field-editable'); else elem.addClass('field-readonly');
    if(field.type.title === 'URL'  ) elem.addClass('field-with-action');
    if(field.type.title === 'Email') elem.addClass('field-with-action');

    if(field.hasOwnProperty('unitOfMeasure')) {
        if(field.unitOfMeasure !== null) elem.addClass('field-with-unit');
    }

    switch(field.type.title) {

        case 'Single Line Text'         : elem.attr('data-type', 'string'       ); elem.addClass('field-type-string'       ); break;
        case 'Date'                     : elem.attr('data-type', 'date'         ); elem.addClass('field-type-date'         ); break;
        case 'Integer'                  : elem.attr('data-type', 'integer'      ); elem.addClass('field-type-integer'      ); break;
        case 'Float'                    : elem.attr('data-type', 'float'        ); elem.addClass('field-type-float'        ); break;
        case 'Money'                    : elem.attr('data-type', 'money'        ); elem.addClass('field-type-money'        ); break;
        case 'Paragraph'                : elem.attr('data-type', 'paragraph'    ); elem.addClass('field-type-paragraph'    ); break;
        case 'Paragraph w/o Line Breaks': elem.attr('data-type', 'paragraph-nlb'); elem.addClass('field-type-paragraph-nlb'); break;
        case 'Check Box'                : elem.attr('data-type', 'checkbox'     ); elem.addClass('field-type-checkbox'     ); break;
        case 'URL'                      : elem.attr('data-type', 'url'          ); elem.addClass('field-type-url'          ); break;
        case 'Email'                    : elem.attr('data-type', 'email'        ); elem.addClass('field-type-email'        ); break;
        case 'CSV'                      : elem.attr('data-type', 'csv'          ); elem.addClass('field-type-csv'          ); break;
        case 'Radio Button'             : elem.attr('data-type', 'radio'        ); elem.addClass('field-type-radio'        ); break;
        case 'Single Selection'         : elem.attr('data-type', 'single-select'); elem.addClass('field-type-single-select'); break;
        case 'Multiple Selection'       : elem.attr('data-type', 'multi-select' ); elem.addClass('field-type-multi-select' ); break;
        case 'Image'                    : elem.attr('data-type', 'image'        ); elem.addClass('field-type-image'        ); break;
        case 'BOM UOM Pick List'        : elem.attr('data-type', 'buom'         ); elem.addClass('field-type-buom,'        ); break;

    }

}
function insertFieldCheckBox(elemParent, value, editable) {

    let elemCheckbox = $('<div></div>').appendTo(elemParent)
        .addClass('checkbox')
        .addClass('icon');
        
    if((value !== null) && (value === 'true')) elemCheckbox.addClass('icon-check-box-checked').addClass('filled'); else elemCheckbox.addClass('icon-check-box');

    if(editable) elemCheckbox.parent().click(function() {
        $(this).children().first().toggleClass('filled')
            .toggleClass('icon-check-box')
            .toggleClass('icon-check-box-checked');

        let elemCell = $(this).closest('.field-editable');

        if(elemCell.length > 0) {
            elemCell.addClass('changed');
            elemCell.parent().addClass('changed');
        }

    })


}
function insertFieldRadios(field, picklistsData, value) {

    let elemInput     = $('<div></div>').addClass('radio-options');
    let picklistItems = [];
    let picklistLink  = field.picklist || field.lookups;

    for(let picklist of picklistsData ) {
        if(picklist.link === picklistLink) {
            picklistItems = picklist.items;
            break;
        }
    }

    for(let option of picklistItems) {

        let elemRadioOption = $('<div></div>').appendTo(elemInput)
            .addClass('radio-option')
            .attr('data-link', option.link)
            .click(function() {
                
                let elemCell = $(this).closest('td.field-editable');
                if(elemCell.length > 0) {
                    elemCell.addClass('changed');
                    elemCell.parent().addClass('changed');
                }

                $(this).toggleClass('selected');
                $(this).siblings().removeClass('selected');
                $(this).closest('.field-value').addClass('changed');
                if($(this).hasClass('selected')) {
                    $(this).closest('.field-value').removeClass('required-empty');
                }
                
            });

        if(option.link === value.link) elemRadioOption.addClass('selected').addClass('default');

        $('<div></div>').appendTo(elemRadioOption)
            .addClass('icon')
            .addClass('radio-icon');

        $('<div></div>').appendTo(elemRadioOption)
            .addClass('radio-label')
            .html(option.title)
    
    }

    return elemInput;

}
function insertFieldImage(elemParent, value) {

    if(isBlank(value)) return;

    if(value.hasOwnProperty('imageFile')) {
        if(value.imageFile !== '') {
            $("<img src='/storage/images/" + value.imageFile + "'>").appendTo(elemParent);
            return;
        }
    }

    $.get('/plm/image-cache', { imageLink : value.link }, function(response) {
        $("<img src='" + response.data.url + "'>").appendTo(elemParent);
                                
    });
    
}
function insertFieldPicklistControls(settings, field, elemParent, value, bookmarks, recents) {
    
    let elemControls = $('<div></div>').addClass('picklist-controls').appendTo(elemParent);
    let elemList     = $('<div></div>').addClass('picklist-selected-items').addClass('hidden');
    
    if(field.type.title === 'Multiple Selection') {
        elemList.appendTo(elemParent);
        elemControls.addClass('picklist-multi-select');
    }

    let elemInput = $('<input></input>').appendTo(elemControls)
        .addClass('picklist-input')
        .attr('data-last-filter', '')
        .attr('placeholder', 'Type to search')
        .attr('data-picklist', field.picklist || field.lookups)
        .attr('data-picklist-ws', field.picklistFieldDefinition || '')
        .keyup(function(e) {
            if(e.key === 'Tab') return;
            else if(e.key === 'Escape') return;
            $(this).addClass('filtering');
            updatePickListOptions($(this), 0, true);
        })
        .focus(function() {
            $('.picklist').addClass('hidden');
        });

    if(!isBlank(value)) {
        if(field.type.title === 'Multiple Selection') {
            if(value.length > 0) {
                for(let item of value) insertPicklistSelectedItem(settings, elemList, item.link, item.title);
                elemList.removeClass('hidden');
            }
        } else if(typeof value === 'string') {
            elemInput.val(value);
            elemInput.attr('data-value', value);
        } else {
            elemInput.val(value.title);
            elemInput.attr('data-value', value.link);
        }
    }

    let elemPicklist = $('<div></div>').appendTo(elemControls)
        .addClass('picklist')
        .addClass('box-shadow')
        .addClass('query')
        .addClass('no-scrollbar')
        .addClass('hidden')
        .attr('data-limit', settings.picklistLimit || '10')
        .attr('data-offset', 0);
        
    let elemActions = $('<div></div>').appendTo(elemControls)
        .addClass('picklist-actions');

    if(settings.picklistShortcuts) {
        if(!isBlank(field.picklistFieldDefinition)) {
            if(bookmarks.length > 0 || recents.length > 0) {

                elemActions.addClass('with-shortcuts');

                let workspace = field.picklistFieldDefinition.split('/views/')[0];
                let matches   = [];

                for(let recent of recents) {
                    if(recent.item.link.indexOf(workspace) === 0) matches.push({
                        link  : recent.item.link,
                        title : recent.item.title,
                        icon  : 'icon-history'
                    })
                }

                for(let bookmark of bookmarks) {
                    if(bookmark.item.link.indexOf(workspace) === 0) matches.push({
                        link  : bookmark.item.link,
                        title : bookmark.item.title,
                        icon  : 'icon-bookmark-off'
                    })
                }

                if(matches.length > 0) {

                    $('<div></div>').appendTo(elemActions)
                        .addClass('button')
                        .addClass('icon')
                        .addClass('icon-clipboard-add')
                        .addClass('pickklist-open-shortcuts')
                        .attr('title', 'Insert from bookmarks or recent items');
                        
                    let elemShortcuts = $('<div></div>').appendTo(elemControls)
                        .addClass('picklist')
                        .addClass('shortcuts')
                        .addClass('hidden');
                        
                    let elemShortcutOptions = $('<div></div>').appendTo(elemShortcuts).addClass('picklist-options');

                    for(let match of matches) {

                        let elemShortcut = $('<div></div>').appendTo(elemShortcutOptions)
                            .addClass('picklist-option')
                            .addClass('picklist-option-shortcut')
                            .attr('data-link', match.link)
                            .attr('value', match.link)
                            .attr('displayValue', match.title)
                            .click(function() {
                                selectPicklistValue($(this));
                            });

                        $('<div></div>').appendTo(elemShortcut).addClass('picklist-option-icon').addClass('icon').addClass(match.icon);
                        $('<div></div>').appendTo(elemShortcut).addClass('picklist-option-title').html(match.title);

                    }

                }

            }
        }
    }

    $('<div></div>').appendTo(elemActions)
        .addClass('button')
        .addClass('icon')
        .addClass('icon-cancel')
        .attr('title', 'Clear field')
        .click(function(e) {

            e.preventDefault();
            e.stopPropagation();

            let elemInput = $(this).parent().siblings('input').first();
            let elemCell  = $(this).closest('td.field-editable');

            if(elemCell.length > 0) {
                elemCell.addClass('changed');
                elemCell.parent().addClass('changed');
            }
            
            elemInput.val('')
                .attr('data-value', '')
                .attr('data-last-filter', '')
                .removeClass('filtering')
                .next().removeClass('no-matches');

            updatePickListOptions(elemInput, 0, false);

            let elemControls = $(this).closest('.picklist-controls');
            let elemSelected = elemControls.siblings('.picklist-selected-items');
            
            if(elemSelected.length > 0) {
                elemSelected.children().remove();
                elemSelected.addClass('hidden');
            }
           
            $(this).parent().siblings('.picklist').find('.picklist-option').removeClass('hidden');
            $(this).closest('.field-value').addClass('changed');

        });

    $('<div></div>').appendTo(elemPicklist).addClass('picklist-options').addClass('no-scrollbar').addClass('pos-abs-max');
    $('<div></div>').appendTo(elemPicklist).addClass('picklist-no-data').addClass('with-icon').addClass('icon-important').html('No matching entires');
    
    let elemUpdate     = $('<div></div>').appendTo(elemPicklist).addClass('picklist-update').addClass('pos-abs-max').addClass('hidden');
    let elemProcessing = $('<div></div>').appendTo(elemUpdate).addClass('processing');

    $('<div></div>').addClass('bounce1').appendTo(elemProcessing);
    $('<div></div>').addClass('bounce2').appendTo(elemProcessing);
    $('<div></div>').addClass('bounce3').appendTo(elemProcessing);

    let elemFooter = $('<div></div>').appendTo(elemPicklist).addClass('picklist-footer').addClass('pos-abs-bottom');
    
    $('<div></div>').appendTo(elemFooter).addClass('picklist-counter');

    $('<div></div>').appendTo(elemFooter)
        .addClass('picklist-next')
        .addClass('button')
        .addClass('default')
        .addClass('with-icon')
        .addClass('icon-chevron-right')
        .html('Next')
        .click(function() {
            let elemPicklist = $(this).closest('.picklist');
            let elemInput    = elemPicklist.prev();
            let isUpdate     = elemInput.attr('data-last-filter') !== '';
            updatePickListOptions(elemPicklist.prev(), elemPicklist.find('.picklist-option').length, isUpdate);
        });    

    return elemInput;

}
function updatePickListOptions(elemInput, offset, isUpdate, picklistsData) {

    let elemField    = elemInput.closest('.field-value');
    let elemPicklist = elemInput.next();
    let filterValue  = elemInput.val().toLowerCase();

    if(elemField.hasClass('field-classification')) return;

    if(elemInput.val() === '') elemInput.removeClass('filtering');

    if(elemPicklist.length === 0) return;
    if(!elemPicklist.hasClass('picklist')) return;

    if(offset === 0) {
        if(filterValue !== '') {
            if(filterValue === elemInput.attr('data-last-filter')) {
                return;
            }
        }
    }

    if(isUpdate) elemInput.attr('data-value', '');

    if(!isBlank(picklistsData)) {
        for(let picklistData of picklistsData) {
            if(picklistData.link === elemInput.attr('data-picklist')) {
                updatePickListOptionsList(elemPicklist, picklistData, offset, '');
                break;
            }
        }
    } else if(elemPicklist.hasClass('static')) {

        elemInput.attr('data-last-filter', filterValue);

        elemPicklist.find('.picklist-option').each(function() {
            
            let elemOption  = $(this);
            let valueOption = elemOption.html().toLowerCase();
            
            if(valueOption.includes(filterValue)) elemOption.removeClass('hidden'); else elemOption.addClass('hidden');

        });    
        
        let countTotal  = elemPicklist.find('.picklist-option').length;
        let countHidden = elemPicklist.find('.picklist-option.hidden').length;

        if(countTotal === countHidden) elemPicklist.addClass('no-matches'); else elemPicklist.removeClass('no-matches'); 

    } else {

        let elemUpdate = elemPicklist.find('.picklist-update');
        let timestamp  = new Date().getTime();
        let params     = { 
            link       : elemInput.attr('data-picklist'), 
            filter     : (isUpdate) ? filterValue : '', 
            limit      : elemPicklist.attr('data-limit'), 
            offset     : offset,
            timestamp  : timestamp
        }

        elemInput.attr('data-last-filter', params.filter.toLowerCase());
        elemUpdate.removeClass('hidden');
        
        $.get('/plm/picklist', params, function(response) {

            if(response.error) {}

            if(response.params.timestamp == timestamp) {
                if((!isUpdate) || (response.params.filter === elemInput.val())) {
                    
                    if(offset === 0) elemPicklist.find('.picklist-option').remove();
                    
                    elemUpdate.addClass('hidden');

                    updatePickListOptionsList(elemPicklist, response.data, offset, params.filter);

                }
            }

        });        
    }

}
function updatePickListOptionsList(elemPicklist, picklistData, offset, filter) {

    if(picklistData.totalCount === -1) return;

    let elemOptions       = elemPicklist.find('.picklist-options');
    let elemCounter       = elemPicklist.find('.picklist-counter');
    let elemControls      = elemOptions.closest('.picklist-controls');
    let multiSelect       = elemControls.hasClass('picklist-multi-select');
    let elemSelectedItems = elemControls.find('.picklist-selected-items');
    let elemLast          = null;

    for(let option of picklistData.items) {

        let title = option.title;

        if(!isBlank(option.version)) title += ' ' + option.version;

        let elemOption = $('<div></div>').appendTo(elemOptions)
            .addClass('picklist-option')
            .addClass('picklist-option-result')
            .attr('id', option.link)
            .attr('value', option.link)
            .attr('displayValue', title)
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                selectPicklistValue($(this));
            });

        $('<div></div>').appendTo(elemOption)
            .addClass('picklist-option-counter')
            .html(elemOptions.children().length);

        if(multiSelect) {
            
            let checked      = false;
            let elemCheckbox = $('<div></div>').appendTo(elemOption).addClass('icon').addClass('picklist-option-checkbox');
                
            elemSelectedItems.children().each(function() {
                if($(this).attr('data-link') === option.link) checked = true;
            });

            if(checked) {
                elemCheckbox.addClass('filled').addClass('icon-check-box-checked');
            } else {
                elemCheckbox.addClass('icon-check-box');
            }
        }

        $('<div></div>').appendTo(elemOption)
            .addClass('picklist-option-title')
            .html(title);

        elemLast  = elemOption;

    }

    if(elemLast !== null) elemLast.get(0).scrollIntoView({ behavior : 'smooth', block: 'nearest', inline: 'start' });
        
    let countAll    = elemPicklist.find('.picklist-option').length;
    let countHidden = elemPicklist.find('.picklist-option.hidden').length;

    if(countAll === picklistData.totalCount) {
        if(offset === 0) {
            if(filter === '') {
                elemPicklist.addClass('static'); 
                elemPicklist.css('min-height', ((countAll * 29) - 1) + 'px');
            }
        }
    }

    if(!elemPicklist.hasClass('static')) {

        let limit = Number(elemPicklist.attr('data-limit'));
        elemPicklist.css('min-height', ((limit * 29) + 61) + 'px');
        elemPicklist.addClass('with-footer'); 
        // elemCounter.html('Displaying ' + countAll + ' of ' + picklistData.totalCount + ' results');
        // elemCounter.html(picklistData.totalCount + ' total matches');
        elemCounter.html(countAll + ' of ' + picklistData.totalCount + ' results');

        let elemButtonNext = elemPicklist.find('.picklist-next');

        if(countAll === picklistData.totalCount) {
            elemButtonNext.addClass('hidden');
        } else {
            elemButtonNext.removeClass('hidden');
        }

    } 

    if(countAll === countHidden) elemPicklist.addClass('no-matches'); else elemPicklist.removeClass('no-matches'); 



}
function selectPicklistValue(elemClicked) {

    let elemControls    = elemClicked.closest('.picklist-controls');
    let elemPicklist    = elemClicked.closest('.picklist');
    let isMultiPicklist = elemControls.hasClass('picklist-multi-select');


    elemClicked.closest('.field-value').addClass('changed');

    if(isMultiPicklist) {

        let elemList   = elemControls.siblings('.picklist-selected-items');
        let elemCheck  = elemClicked.find('.picklist-option-checkbox');
        let isShortcut = elemClicked.hasClass('picklist-option-shortcut')
        let add        = isShortcut;

        if(!isShortcut) {
            elemCheck.toggleClass('icon-check-box-checked').toggleClass('filled').toggleClass('icon-check-box');
            add = elemCheck.hasClass('icon-check-box-checked');
        } else {
            let link = elemClicked.attr('data-link');
            $('.picklist-option-result').each(function() {
                if($(this).attr('value') === link) {
                    let elemIcon = $(this).find('.picklist-option-checkbox');
                    elemIcon.addClass('filled').addClass('icon-check-box-checked').removeClass('icon-check-box');
                }
            });
        }
        
        if(!add) {
            elemList.children().each(function() {
                if($(this).attr('data-link') === elemClicked.attr('value')) $(this).remove();
            });
        } else {
            elemList.children().each(function() {
                if($(this).attr('data-link') === elemClicked.attr('value')) add = false;
            });
        }

        if(add) insertPicklistSelectedItem({}, elemList, elemClicked.attr('value'), elemClicked.attr('displayValue'));
        if(elemList.children().length === 0) elemList.addClass('hidden'); 

    } else {
    
        let elemInput = elemPicklist.siblings('input').first();
            elemInput.val(elemClicked.attr('displayValue'));
            elemInput.attr('data-value', elemClicked.attr('value'));
            elemInput.removeClass('filtering');

        elemPicklist.addClass('hidden');

        let elemField = elemInput.closest('td.field-editable');

        if(elemField.length > 0) {
            elemField.addClass('changed');
            elemField.parent().addClass('changed');
            matchSelectionAndInstancesOnEdit(elemField);
        }

    }   

}
function insertPicklistSelectedItem(settings, list, link, displayValue) {

    if(isBlank(settings.suppressLinks)) settings.suppressLinks = false;

    let item = $('<div></div>').appendTo(list)
        .addClass('picklist-selected-item')
        .attr('data-link', link);

    if(!settings.suppressLinks) {
        item.click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            openItemByLink($(this).attr('data-link'));
        });
    }
        
    $('<div></div>').appendTo(item)
        .addClass('picklist-selected-item-title')
        .html(displayValue);

    list.removeClass('hidden');

    if(!settings.readonly) {

        $('<div></div>').appendTo(item)
            .addClass('picklist-selected-item-remove')
            .addClass('icon')
            .addClass('icon-cancel')
            .click(function(e) {

                e.preventDefault();
                e.stopPropagation();

                let elemClicked     = $(this).closest('.picklist-selected-item');
                let link            = elemClicked.attr('data-link');
                let elemFieldValue  = $(this).closest('.field-value');
                let elemList        = $(this).closest('.picklist-selected-items');

                elemFieldValue.find('.picklist-option').each(function() {
                    if(link === $(this).attr('value')) {
                        let elemCheckbox = $(this).find('.picklist-option-checkbox');
                        $(elemCheckbox).removeClass('filled').removeClass('icon-check-box-checked').addClass('icon-check-box');
                    }
                });
                elemFieldValue.addClass('changed');
                elemClicked.remove();
                if(elemList.children().length === 0) elemList.addClass('hidden');

        });

    }

}
function isFieldRequired(field) {

    if(!isBlank(field.validations)) {
        for(let validation of field.validations) {
            if(validation.validatorName === 'required') {
                return true;
            } else if(validation.validatorName === 'dropDownSelection') {
                return true;
            }
        }
    }

    if(isBlank(field.fieldValidators)) return false;

    for(let validator of field.fieldValidators) {
        if(validator.validatorName === 'required') {
            return true;
        } else if(validator.validatorName === 'dropDownSelection') {
            return true;
        }
    }

    return false;

}
function getEditableFields(fields, insertOptions) {

    let result = [];

    if(typeof insertOptions === 'undefined') insertOptions = true;

    for(let field of fields) {

        if(field.editability === 'ALWAYS') {
            if(field.type !== null) {

                let elemControl = null;
                let required    = field.required || false;
                let maxLength   = null;
                let fieldId     = ('fieldId' in field) ? field.fieldId : field.__self__.split('/')[8];

                switch(field.type.title) {

                    case 'Check Box': 
                        elemControl = $('<input>');
                        elemControl.attr('type', 'checkbox');
                        break;

                    case 'Date':
                        elemControl = $('<input>');
                        elemControl.attr('type', 'date');
                        break;

                    case 'Float': 
                    case 'Integer': 
                    case 'Single Line Text': 
                        elemControl = $('<input>');
                        break;

                    case 'Paragraph':
                        elemControl = $('<textarea>');
                        break;

                    case 'Radio Button': 
                    case 'Single Selection': 
                        elemControl = $('<select>');
                        elemControl.addClass('picklist');
                        if(insertOptions) {
                            $('<option></option>').appendTo(elemControl).attr('value', null);
                            getPickListOptions(elemControl, field.picklist, fieldId, 'select', '', []);
                        }
                        break;

                }

                if(field.hasOwnProperty('fieldValidators')) {
                    if(field.fieldValidators !== null) {
                        for(let validator of field.fieldValidators) {
                            if(validator.validatorName === 'required') {
                                required = true;
                            } else if(validator.validatorName === 'dropDownSelection') {
                                required = true;
                            } else if(validator.validatorName === 'maxlength') {
                                maxLength = validator.variables.maxlength;
                            }
                        }
                    }
                }

                result.push({
                    id          : fieldId,
                    title       : field.name,
                    link        : field.__self__,
                    type        : field.type.title,
                    typeId      : field.type.link.split('/')[4],
                    validators  : field.validators || '',
                    required    : required,
                    maxLength   : maxLength,
                    picklist    : field.picklist || '',
                    control     : elemControl
                });

            }
        }

    }

    return result;

}
function getPickListOptions(elemParent, link, fieldId, type, value, picklistsData) {

    for(let picklist of picklistsData) {
        if(picklist.link === link) {
            insertPickListOptions(elemParent, picklist.items, fieldId, type, value);
            return;
        }
    }

    $.get( '/plm/picklist', { link : link, limit : 25, offset : 0 }, function(response) {

        if(!response.error) {

            let isNew = true;

            for(let picklist of cachePicklists) {
                if(picklist.link === link) {
                    isNew = false;
                    continue;
                }
            }

            if(isNew) {
                cachePicklists.push({
                    link : link,
                    data : response.data
                });
            }

            insertPickListOptions(elemParent, response.data.items, fieldId, type, value);
        }
    });

}
function insertPickListOptions(elemParent, picklistItems, fieldId, type, value) {
       
    if(type === 'radio') {

        for(let option of picklistItems) {

            let index = $('.radio').length + 1;

            let elemRadio = $('<div></div>').appendTo(elemParent)
                .addClass('radio-option')
                .attr('name', fieldId + '-' + index);

            let elemInput = $('<input>').appendTo(elemRadio)
                .attr('type', 'radio')
                .attr('id', option.link)
                .attr('value', option.link)
                .attr('name', fieldId + '-' + index);

            $('<label></label>').appendTo(elemRadio)
                .addClass('radio-label')
                .attr('for', fieldId + '-' + index)
                .html(option.title);

            if(!isBlank(value)) {
                if(!value.hasOwnProperty('link')) {
                    if(value === option.title) elemInput.prop('checked', true);
                } else if(value.link === option.link) {
                    elemInput.prop('checked', true);
                }
            }
        }

    } else if(type === 'select') {

        for(let option of picklistItems) {

            let title = option.title;

            if(!isBlank(option.version)) title += ' ' + option.version;

            let elemOption = $('<option></option>').appendTo(elemParent)
                .attr('id', option.link)
                .attr('value', option.link)
                .attr('displayValue', title)
                .html(title);

            if(!isBlank(value)) {
                if(!value.hasOwnProperty('link')) {
                    if(value === option.title) elemOption.attr('selected', true);
                } else if(value.link === option.link) {
                    elemOption.attr('selected', true);
                }   
            }

        }
    


    }

}
function getFilteredPicklistOptions(elemClicked) {

    $('.filtered-picklist-options').html('').hide();

    let listName = elemClicked.attr('data-filter-list');
    let elemList = elemClicked.next();
    let filters  = [];

    elemClicked.addClass('filter-list-refresh');

    $('.filtered-picklist-input').each(function() {
        if(listName === $(this).attr('data-filter-list')) {
            let value = $(this).val();
            if(!isBlank(value)) {
                filters.push([ $(this).parent().attr('data-id'), $(this).val() ]);
            }
        }
    });
    
    $.get( '/plm/filtered-picklist', { 
        link    : elemClicked.parent().attr('data-link'), 
        filters : filters, 
        limit   : 100, 
        offset  : 0 
    }, function(response) {
        elemClicked.removeClass('filter-list-refresh');
        if(!response.error) {
            for(let item of response.data.items) {
                $('<div></div>').appendTo(elemList)
                    .html(item)
                    .click(function() {
                        $(this).parent().hide();
                        $(this).parent().prev().val($(this).html());
                    });
            }
            elemList.show();
        }
    });   

}


// TODO : REMOVE
function insertHiddenDetailsField(field, elemFields, fieldValue) {

    // insert fields that must not be shown but have predefined values to be set as defined by setting fieldValues

    let elemField = $('<div></div').appendTo(elemFields)
        .addClass('field')
        .addClass('content-item')
        .addClass('editable')
        .hide();

    let elemLabel = $('<div></div>').appendTo(elemField);

    let elemValue = $('<div></div>').appendTo(elemField)
        .addClass('field-value')
        .attr('data-id', fieldValue.fieldId)
        .attr('data-title', field.name)
        .attr('data-link', field.__self__)
        .attr('data-type-id', field.type.link.split('/')[4]);

    let elemInput = $('<input>').val(fieldValue.value);

    switch(field.type.title) {

        case 'Single Line Text':
            elemValue.addClass('single-line-text');
            break;

        case 'Single Selection':
            elemValue.addClass('single-picklist').addClass('picklist');
            elemInput = $('<select>');
            $('<option></option>').appendTo(elemInput).attr('value', fieldValue);
            break;

    }

    elemInput.appendTo(elemValue)

}
function insertDetailsDataDone(id, data) {}



// Insert Clone Dialog
function insertClone(link, params) {

    if(isBlank(link)) return;
    if(isBlank(params)) params = {};

    params.id           = 'clone-dialog';
    params.headerLabel  = 'Clone';
    params.bookmark     = false;
    params.cloneable    = false;
    params.showAsCloneDialog  = true;
    params.editable     = true;
    params.layout       = 'normal';
    params.openInPLM    = false;

    params.toggles = (isBlank(params.toggles)) ? true : params.toggles;
    
    insertDetails(link, params);

}
function submitClone(id, callback) {

    $('#' + id + '-processing').show();
    $('#' + id + '-footer').hide();

    let elemContent = $('#' + id + '-content');
        elemContent.hide();

    let params = { 
        link     : settings[id].link,
        sections : getSectionsPayload(elemContent)
    };

    $.post('/plm/clone', params, function(response) {
        console.log(response);
        $('#' + id + '-footer').show();
        let url = response.data.split('.autodeskplm360.net');
        callback(url);
    });

}


// Insert all image field images
function insertImages(link, params) {

    if(isBlank(link)) return;

    const id = getPanelSettings('insertImages', params, { link : link });
    
    genPanelElements(id);       
    insertImagesDone(id);
    
    settings[id].load();

}
function insertImagesDone(id) {}
function insertImagesData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let requests = [ 
        $.get('/plm/details' , { link : settings[id].link, timestamp : settings[id].timestamp })
    ];

    if((settings[id].bookmark) ) requests.push($.get('/plm/bookmarks', { link : settings[id].link }));

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        let sectionsIn   = settings[id].sectionsIn;
        let sectionsEx   = settings[id].sectionsEx;
        let fieldsIn     = settings[id].fieldsIn;
        let fieldsEx     = settings[id].fieldsEx;
        let elemContent  = $('#' + id + '-content');

        settings[id].descriptor = responses[0].data.title;

        setPanelBookmarkStatus(id, responses);

        for(let section of responses[0].data.sections) {

            if(sectionsIn.length === 0 || sectionsIn.includes(section.name)) {
                if(sectionsEx.length === 0 || !sectionsEx.includes(section.name)) {

                    for(let field of section.fields) {

                        let fieldId  = field.__self__.split('/')[10];

                        if(fieldsIn.length === 0 || fieldsIn.includes(fieldId)) {
                            if(fieldsEx.length === 0 || !fieldsEx.includes(fieldId)) {

                                if(field.type.link === '/api/v3/field-types/15') {
                                    if(!isBlank(field.value)) {
                                        let elemImage = $('<div></div>').appendTo(elemContent).addClass('content-item');
                                        appendImageFromCache(elemImage, settings[id], {
                                            icon        : 'icon-image',
                                            imageLink   : field.value.link,
                                            replace     : true
                                        });
                                    }
                                }

                            }
                        }
                    }
                }
            }
        }

        finishPanelContentUpdate(id);
        insertImagesDataDone(id, responses[0].data);

    });

}
function insertImagesDataDone(id, data) {}



// Insert attachments as tiles or table
function insertAttachments(link, params, data) {

    if(isBlank(link)) return;
    if(isBlank(data)) data = {};

    const id = getPanelSettings('insertAttachments', params, { link : link });
    
    genPanelElements(id);

    settings[id].permissions = data.permissions || [];
    settings[id].load        = function() { fileUploadDone(id); }

    $('#' + id + '-panel-contents').addClass('attachments-content');

    if(settings[id].editable) {

        let elemToolbar = genPanelToolbar(id, 'actions');

        if(!isMobile) {

            insertDropZone({
                id      : id + '-drop-zone',
                hidden  : true,
                parent  : elemToolbar,
                prepend : true,
                onDrop  : function(e) {

                    let files        = e.target.files || e.originalEvent.dataTransfer.files;
                    let sizeTotal    = 0;
                    let sizePending  = 0;
                    let filesTotal   = files.length;
                    let filesPending = files.length;
                    let requests     = [];

                    for(let file of files) sizeTotal += file.size;

                    sizePending = sizeTotal;

                    setDropZoneProgress(id, filesTotal, filesPending, sizeTotal, sizePending);

                    settings[id].pendingUploadsCount = files.length;

                    for(let file of files) {

                        let fileId   = '';
                        let folderId = '';

                        for(let attachment of settings[id].data) {
                            if(attachment.resourceName === file.name) {
                                fileId   = attachment.id;
                                folderId = attachment.folder;
                                break;
                            }
                        }

                        requests.push($.ajax({
                            url         : '/plm/upload-file',
                            method      : 'POST',
                            data        : file,
                            processData : false,
                            contentType : file.type || "application/octet-stream",
                            headers     : {
                                "x-file-name" : encodeURIComponent(file.name),
                                "x-file-size" : file.size,
                                "x-file-id"   : fileId,
                                "x-folder-id" : folderId,
                                "link"        : settings[id].link,
                            },
                            success: function(response) {
                                sizePending -= response.data.size
                                filesPending--;
                                setDropZoneProgress(id, filesTotal, filesPending, sizeTotal, sizePending);
                            }
                        }));

                    }

                    Promise.all(requests).then(function(responses) {
                        fileUploadDone(id);
                    }); 

                }
            });

        } else {

            let elemUpload = $('<div></div>').prependTo(elemToolbar)
                .addClass('button')
                .addClass('icon-upload')
                .addClass('disabled')
                .attr('id', id + '-upload')
                .attr('title', settings[id].uploadLabel)
                .html(settings[id].uploadLabel)
                .click(function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    clickAttachmentsUpload(id, $(this));
                });

            if(isBlank(settings[id].uploadLabel)) {
                elemUpload.addClass('icon');
            } else {
                elemUpload.addClass('with-icon');
            }

            let elemFrame  = $('#frame-upload');
            let elemForm   = $('#uploadForm');
            let elemSelect = $('#select-file');
                    
            if(elemFrame.length === 0) {
                $('<iframe>', {
                    id   : 'frame-upload',
                    name :  'frame-upload'
                }).appendTo('body').on('load', function() {
                    fileUploadDone(id);
                }).addClass('hidden');
            }            

            if(elemForm.length === 0) {
                elemForm = $('<form>', {
                    id      : 'uploadForm',
                    method  : 'post',
                    encType : 'multipart/form-data',
                    target  : 'frame-upload'
                }).appendTo('body');
            }            

            if(elemSelect.length === 0) {
                elemSelect = $('<input>', {
                    id  : 'select-file',
                    type : 'file',
                    name : 'newFiles'
                }).appendTo(elemForm)
                .addClass('hidden')
                .addClass('button')
                .addClass('main')
                .change(function() {
                    selectFileForUpload(id);
                });
            }
        }
        
        if(settings[id].uploadScreenshot) {

            let elemSaveScreenshot = $('<div></div>').prependTo(elemToolbar)
                .addClass('button')
                .addClass('icon-screenshot')
                .attr('id', id + '-screenshot')
                .attr('title', settings[id].uploadScreenshotLabel)
                
                .click(function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    clickScreenshotUpload(id, $(this));
                });

            if(isBlank(settings[id].uploadScreenshotLabel)) {
                elemSaveScreenshot.addClass('icon');
            } else {
                if(settings[id].hideButtonLabels) {
                    elemSaveScreenshot.addClass('icon');
                } else {
                    elemSaveScreenshot.addClass('with-icon').html(settings[id].uploadScreenshotLabel)
                }
            }

            if($('#' + id + '-screenshot-canvas').length === 0) {
                $('<canvas></canvas>').appendTo($('body'))
                    .attr('id', id + '-screenshot-canvas')
                    .css('display', 'none');
            }              

        }

    }

    if(settings[id].download) {
        if($('#frame-download').length === 0) {
            $('<frame>').appendTo($('body'))
                .attr('id', 'frame-download')
                .attr('name', 'frame-download')
                .css('display', 'none');
        }  
    }

    insertAttachmentsData(id, false);  

}
function insertAttachmentsData(id, update) {

    let params = {
        link      : settings[id].link,
        timestamp : settings[id].timestamp
    }

    let elemContent  = $('#' + id + '-content');      
    let elemDropZone = $('#' + id + '-drop-zone');
    let elemUpload   = $('#' + id + '-upload');
    let elemSelect   = $('#' + id + '-filter-type');
    let isTable      = elemContent.hasClass('table');

    if(elemSelect.length > 0) {
        elemSelect.children().remove();
        elemSelect.hide();
        $('<option></option>').appendTo(elemSelect)
            .attr('value', 'all')
            .html('All Types');

    }

    if(!update) elemContent.html(''); 
    if(!update && !isTable) settings[id].tileFields = [];
    if(elemUpload.length > 0) elemUpload.addClass('disabled');

    let requests = [ $.get('/plm/attachments', params) ];

    if(settings[id].permissions.length === 0) requests.push($.get('/plm/permissions',         { link : settings[id].link }));
    if(settings[id].includeRelatedFiles     ) requests.push($.get('/plm/related-attachments', { link : settings[id].link })); 
    if(settings[id].bookmark                ) requests.push($.get('/plm/bookmarks',           { link : settings[id].link })); 
    if(settings[id].includeVaultFiles       ) requests.push($.get('/plm/details',             { link : settings[id].link })); 
    else if(settings[id].headerLabel == 'descriptor') requests.push($.get('/plm/details',     { link : settings[id].link })); 

    elemContent.hide();
    $('#' + id + '-no-data').hide();
    $('#' + id + '-processing').show();

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        setPanelBookmarkStatus(id, responses);

        settings[id].data = responses[0].data;

        let attachments = responses[0].data;
        let currentIDs  = [];
        let folders     = [];
        let listTypes   = [];
        let listRelated = false;

        if(settings[id].permissions.length === 0)    settings[id].permissions = getResponseFromResponses(responses, '/plm/permissions').data;
        if(settings[id].headerLabel == 'descriptor') settings[id].descriptor  = getResponseFromResponses(responses, '/plm/details').data.title;

        elemContent.find('.attachment').each(function() {

            let remove    = true;
            let currentId = Number($(this).attr('data-file-id'));

            $(this).removeClass('highlight');

            for(let attachment of attachments) {
                if(attachment.id === currentId) {
                    remove = false;
                    continue;
                }
            }

            if(remove) $(this).remove(); else currentIDs.push(currentId);

        });

        if((settings[id].includeRelatedFiles)) {
            for(let related of responses[2].data) attachments.push(related);
        }

        for(let attachment of attachments) {

            let extension = attachment.type.extension.split('.').pop();

            if((settings[id].extensionsIn.length === 0) || ( settings[id].extensionsIn.includes(extension))) {
                if((settings[id].extensionsEx.length === 0) || (!settings[id].extensionsEx.includes(extension))) { 

                    let attFolder   = attachment.folder;
                    let folderId    = '';
                    let type        = attachment.type.fileType;

                    if(!listTypes.includes(type)) listTypes.push(type);

                    if(currentIDs.indexOf(attachment.id) > -1) continue;

                    if(attFolder !== null) {
                        let isNewFolder = true;
                        folderId = attFolder.id;
                        for (let folder of folders) {
                            if(folder.name === attFolder.name) {
                                isNewFolder = false;
                            }
                        }
                        if(isNewFolder) folders.push(attFolder);
                    }

                    sortArray(folders, 'name');

                    let date = new Date(attachment.created.timeStamp);
                    
                    if(attachment.hasOwnProperty('relatedTabs')) {
                        if(!listRelated) {
                            $('<div></div>').appendTo(elemContent)
                                .addClass('attachments-separator')
                                .html('Related Files');
                        }
                        listRelated = true;
                    }

                    let elemAttachment = $('<div></div>').appendTo(elemContent)
                        .addClass('content-item')
                        .addClass('attachment')
                        .addClass('tile')
                        .attr('data-file-id', attachment.id)
                        .attr('data-folder-id', folderId)
                        .attr('data-url', attachment.url)
                        .attr('data-file-link', attachment.selfLink)
                        .attr('data-extension', attachment.type.extension)
                        .attr('data-filter-type', type);

                    if(update) {
                        elemAttachment.addClass('highlight');
                        elemAttachment.prependTo(elemContent);
                    } else {
                        elemAttachment.appendTo(elemContent);
                    }

                    getFileGrahpic(attachment).appendTo(elemAttachment);

                    let elemAttachmentDetails = $('<div></div>').appendTo(elemAttachment)
                        .addClass('attachment-details')
                        .addClass('tile-details');

                    let elemAttachmentName = $('<div></div>').appendTo(elemAttachmentDetails)
                        .addClass('attachment-name')
                        .addClass('tile-title');

                    if(!settings[id].splitFileName) {

                        elemAttachmentName.addClass('nowrap');
                        elemAttachmentName.html(attachment.name);

                    } else {

                        let filename   = attachment.name.split('.');
                        let filePrefix = '';

                        for(let i = 0; i < filename.length - 1; i++) filePrefix += filename[i];

                        $('<div></div>').appendTo(elemAttachmentName)
                            .addClass('attachment-name-prefix')
                            .addClass('nowrap')
                            .html(filePrefix);

                        $('<div></div>').appendTo(elemAttachmentName)
                            .addClass('attachment-name-suffix')
                            .html('.' + filename[filename.length - 1]);

                    }

                    let elemAttachmentSummary = $('<div></div>').appendTo(elemAttachmentDetails)
                        .addClass('attachment-summary')
                        .addClass('tile-data')

                    if(settings[id].fileVersion) {
                        $('<div></div>').appendTo(elemAttachmentSummary)
                            .addClass('attachment-version')
                            .addClass('nowrap')
                            .html('V' + attachment.version);
                    }

                    if(settings[id].fileSize) {
                        let fileSize = (attachment.size / 1024 / 1024).toFixed(2);
                        $('<div></div>').appendTo(elemAttachmentSummary)
                            .addClass('attachment-size')
                            .addClass('nowrap')
                            .html(fileSize + ' MB');      
                    }

                    $('<div></div>').appendTo(elemAttachmentSummary)
                        .addClass('attachment-date')
                        .addClass('nowrap')
                        .html(date.toLocaleString());

                    $('<div></div>').appendTo(elemAttachmentSummary)
                        .addClass('attachment-user')
                        .addClass('nowrap')
                        .html('<i class="icon icon-user filled"></i>' + attachment.created.user.title);

                    if(!isTable) {

                        let sections = (attachment.hasOwnProperty('relatedTabs')) ? 'Related Files' : '';
                        let fileSize = Number(attachment.size);

                        if(sections !== '') elemAttachment.attr('data-section', sections);

                        setPanelTileViewValues(id, elemAttachment, [
                            { fieldId : 'name'     , title : 'Name'      , value : attachment.name },
                            { fieldId : 'type'     , title : 'Type'      , value : type },
                            { fieldId : 'extension', title : 'Extension' , value : extension },
                            { fieldId : 'folder'   , title : 'Folder'    , value : (attFolder === null) ? '' : attFolder.name },
                            { fieldId : 'version'  , title : 'Version'   , value : settings[id].fileVersion ? 'V' + attachment.version : '', sort : settings[id].fileVersion ? Number(attachment.version) : undefined },
                            { fieldId : 'size'     , title : 'Size'      , value : settings[id].fileSize ? (fileSize / 1024 / 1024).toFixed(2) + ' MB' : '', sort : settings[id].fileSize ? fileSize : undefined },
                            { fieldId : 'created'  , title : 'Created'   , value : date.toLocaleDateString(), sort : date.getTime() },
                            { fieldId : 'user'     , title : 'Created by', value : attachment.created.user.title },
                            { fieldId : 'source'   , title : 'Source'    , value : (sections === '') ? 'Files' : sections }
                        ]);

                    }

                    if(isTable) {
                        elemAttachmentName.appendTo(elemAttachment);
                        elemAttachmentSummary.children().each(function() {
                            $(this).appendTo(elemAttachment);
                        });
                        elemAttachmentDetails.remove();
                        elemAttachmentSummary.remove();
                    }

                    if(settings[id].download) {
                        if(hasPermission(settings[id].permissions, 'view_attachments')) {
                            elemAttachment.click(function() {
                                clickAttachment($(this));      
                                if(!isBlank(settings[id].onItemClick)) settings[id].onItemClick($(this));                          
                            }).dblclick(function() {
                                if(!isBlank(settings[id].onItemDblClick)) settings[id].onItemDblClick($(this));                          
                            });
                        }
                    }

                }
            }

        }

        if(settings[id].folders) {

            for(let folder of folders) {

                let elemFolder = $('<div></div>').appendTo(elemContent)
                    .addClass('folder')
                    .attr('data-folder-id', folder.id);
                    
                let elemFolderHeader = $('<div></div>').appendTo(elemFolder)
                    .addClass('folder-header')
                    .click(function(e) {
                        e.preventDefault();
                        e.stopPropagation();
                        clickFolderToggle($(this), e);
                    })

                $('<div></div>').appendTo(elemFolderHeader)
                    .addClass('folder-toggle')
                    .addClass('icon');
                    // .addClass('icon-collapse')

                $('<div></div>').appendTo(elemFolderHeader)
                    .addClass('folder-icon')
                    .addClass('icon')
                    .addClass('icon-folder');

                $('<div></div>').appendTo(elemFolderHeader)
                    .addClass('folder-name')
                    .html(folder.name);

                let elemFolderAttachments = $('<div></div>').appendTo(elemFolder)
                    .addClass('folder-attachments');

                elemContent.children('.attachment').each(function() {
                    if($(this).attr('data-folder-id') === folder.id.toString()) {
                        $(this).appendTo(elemFolderAttachments);
                    }
                });

            }

            elemContent.children('.attachment').each(function() {
                $(this).appendTo(elemContent);
            });

        }

        if(hasPermission(settings[id].permissions, 'add_attachments')) {
            if(  elemUpload.length > 0)   elemUpload.removeClass('disabled');
            if(elemDropZone.length > 0) elemDropZone.removeClass('hidden');
        }

        insertVaultFiles(id, responses, listTypes, function() {

            let mode = (elemContent.hasClass('table')) ? 'block' : 'flex';

            if(isTable) {
                let elemTable = $('<div></div').appendTo(elemContent)
                .addClass('attachments-table');
                $('.attachment').appendTo(elemTable);
            }

            if(elemContent.find('.attachment').length === 0) $('#' + id + '-no-data').css('display', 'flex');
            else $('#' + id + '-no-data').hide();

            elemContent.css('display', mode);
            $('#' + id + '-processing').hide();

            listTypes.sort();

            setPanelFilterOptions(id, 'type', listTypes);
            finishPanelContentUpdate(id);
            insertAttachmentsDone(id, responses[0], update);

        });


    });

}
function insertVaultFiles(id, responses, listTypes, callback) {

    let itemData = null;

    if(!settings[id].includeVaultFiles) callback(); else {

        if(isBlank(vaultId)) callback(); else {

            for(let response of responses) if(response.url.indexOf('/details') === 0) itemData = response.data;

            if(itemData === null) callback(); else {

                if(itemData.length === 0) callback(); else {

                    let number      = getSectionFieldValue(itemData.sections, common.workspaces.items.fieldIdNumber, '');
                    let elemContent = $('#' + id + '-content');  


                    // if(!isBlank(pdmId)) {

                        // $.get('/vault/item-files', {
                        //     itemId : pdmId
                        // }, function(response) {
                        //     console.log(response);
                        //     // for(let result of response.data.results) insertVaultFile(id, elemContent, result, listTypes);
                        //     // callback();
                        // });
                            
                    // } else if(!isBlank(number)) {

                        $.get('/vault/search-items', {
                            query : number,
                            limit : 1
                        }, function(response) {
                            if(response.data.results.length > 0) {
                                $.get('/vault/item-files', {
                                    link : response.data.results[0].url
                                }, function(response) {
                                    if(response.data.results.length > 0) {
                                        $('<div></div>').appendTo(elemContent)
                                            .addClass('attachments-separator')
                                            .html('Vault Files');
                                    }
                                    for(let result of response.data.results) insertVaultFile(id, elemContent, result, listTypes);
                                    callback();
                                });
                            } else callback();
                        });

                    // } else callback();

                }
            }
        }
    }

}
function insertVaultFile(id, elemContent, attachment, listTypes) {

    let suffix   = attachment.file.name.split('.').pop();
    let fileType = suffix.toUpperCase() + ' File';

    switch(suffix) {

        case 'docx' : fileType = 'Microsoft Word'; break;
        case 'xlsx' : fileType = 'Microsoft Excel'; break;
        case 'pptx' : fileType = 'Microsoft PowerPoint'; break;
        case 'png'  : fileType = 'PNG image'; break;

    }

    if((settings[id].extensionsIn.length === 0) || ( settings[id].extensionsIn.includes(suffix))) {
        if((settings[id].extensionsEx.length === 0) || (!settings[id].extensionsEx.includes(suffix))) { 

            if(!listTypes.includes(fileType)) listTypes.push(fileType);

            let elemAttachment = $('<div></div>').appendTo(elemContent)
                .addClass('content-item')
                .addClass('attachment')
                .addClass('tile')
                .attr('data-file-link', attachment.file.url)
                .attr('data-filter-type', fileType)
                .attr('data-section', 'Vault Files');

            if(!elemContent.hasClass('table')) {

                let vaultSize = Number(attachment.file.size);
                let vaultDate = new Date(attachment.file.lastModifiedDate);

                setPanelTileViewValues(id, elemAttachment, [
                    { fieldId : 'name'     , title : 'Name'      , value : attachment.file.name },
                    { fieldId : 'type'     , title : 'Type'      , value : fileType },
                    { fieldId : 'extension', title : 'Extension' , value : suffix },
                    { fieldId : 'version'  , title : 'Version'   , value : settings[id].fileVersion ? 'V' + attachment.file.version : '', sort : settings[id].fileVersion ? Number(attachment.file.version) : undefined },
                    { fieldId : 'size'     , title : 'Size'      , value : settings[id].fileSize ? (vaultSize / 1024 / 1024).toFixed(2) + ' MB' : '', sort : settings[id].fileSize ? vaultSize : undefined },
                    { fieldId : 'created'  , title : 'Created'   , value : vaultDate.toLocaleDateString(), sort : vaultDate.getTime() },
                    { fieldId : 'user'     , title : 'Created by', value : attachment.file.createUserName },
                    { fieldId : 'source'   , title : 'Source'    , value : 'Vault Files' }
                ]);

            }

            let icon = 'icon-attachment';

                 if(attachment.itemAssociationType === 'Primary' ) icon = 'icon-counter-1';
            else if(attachment.itemAssociationType === 'Tertiary') icon = 'icon-counter-2';

            $('<div></div>').appendTo(elemAttachment)
                .addClass('attachment-graphic')
                .addClass('tile-image')
                .append('<span class="icon ' + icon + '"></span>');

            let elemAttachmentDetails = $('<div></div>').appendTo(elemAttachment)
                .addClass('attachment-details')
                .addClass('tile-details');

            $('<div></div>').appendTo(elemAttachmentDetails)
                .addClass('attachment-name')
                .addClass('tile-title')
                .addClass('nowrap')
                .html(attachment.file.name);

            let elemAttachmentSummary = $('<div></div>').appendTo(elemAttachmentDetails)
                .addClass('attachment-summary')
                .addClass('tile-data')

            if(settings[id].fileVersion) {
                $('<div></div>').appendTo(elemAttachmentSummary)
                    .addClass('attachment-version')
                    .addClass('nowrap')
                    .html('V' + attachment.file.version);
            }

            if(settings[id].fileSize) {
                let fileSize = (attachment.file.size / 1024 / 1024).toFixed(2);
                $('<div></div>').appendTo(elemAttachmentSummary)
                    .addClass('attachment-size')
                    .addClass('nowrap')
                    .html(fileSize + ' MB');      
            }

            let date = new Date(attachment.file.lastModifiedDate);

            $('<div></div>').appendTo(elemAttachmentSummary)
                .addClass('attachment-date')
                .addClass('nowrap')
                .html(date.toLocaleString());

            $('<div></div>').appendTo(elemAttachmentSummary)
                .addClass('attachment-user')
                .addClass('nowrap')
                .html('<i class="icon icon-user filled"></i>' + attachment.file.createUserName);

            if(settings[id].download) {
                elemAttachment.click(function(e) {
                    clickVaultFile(e, $(this));
                });
            }
        }
    }

}
function clickVaultFile(e, elemAttachment) {

    e.preventDefault();
    e.stopPropagation();

    let params = {
        link : elemAttachment.attr('data-file-link')
    }

    $.get( '/vault/download', params, function(response) {
        document.getElementById('frame-download').src = response.data.link;
    })

}
function insertAttachmentsDone(id, data, update) {}
function getFileGrahpic(attachment) {

    let elemGrahpic = $("<div class='attachment-graphic tile-image'></div>");

    switch (attachment.type.extension) {
    
        case '.jpg':
        case '.jpeg':
        case '.JPG':
        case '.png':
        case '.PNG':
        case '.tiff':
        case '.png':
            let thumbnail = attachment.thumbnails.small;
            if(isBlank(thumbnail)) {
                let svg = getFileSVG(attachment.type.extension);
                elemGrahpic.append('<img ng-src="' + svg + '" src="' + svg + '">');
            } else elemGrahpic.append('<img src="' + attachment.thumbnails.small + '">');
            break;
            
        default:
            let svg = getFileSVG(attachment.type.extension);
            elemGrahpic.append('<img ng-src="' + svg + '" src="' + svg + '">');
            break;
    
    }

    return elemGrahpic;
}
function getFileSVG(extension) {

    let svg;

    switch (extension) {
  
        case '.doc':
        case '.docx':
            svg = "data:image/svg+xml;base64,PHN2ZyB2ZXJzaW9uPSIxLjEiIGlkPSJhc3NldHMiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHg9IjBweCIgeT0iMHB4IiB3aWR0aD0iMTRweCIgaGVpZ2h0PSIxNnB4IiB2aWV3Ym94PSIwIDAgMTQgMTYiIGVuYWJsZS1iYWNrZ3JvdW5kPSJuZXcgMCAwIDE0IDE2IiB4bWw6c3BhY2U9InByZXNlcnZlIj48Zz48cG9seWdvbiBmaWxsPSIjMTI3M0M1IiBwb2ludHM9IjksMCA5LDUgMTQsNSAJIi8+PHBhdGggZmlsbD0iIzEyNzNDNSIgZD0iTTgsMEgwdjE2aDE0VjZIOFYweiBNMTAsMTNIMnYtMWg4VjEzeiBNMTIsMTFIMnYtMWgxMFYxMXogTTEyLDh2MUgyVjhIMTJ6Ii8+PC9nPjwvc3ZnPg==";
            break;
        
        case '.xls':
        case '.xlsx':
            svg = "data:image/svg+xml;base64,PHN2ZyB2ZXJzaW9uPSIxLjEiIGlkPSJhc3NldHMiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHg9IjBweCIgeT0iMHB4IiB3aWR0aD0iMTZweCIgaGVpZ2h0PSIxM3B4IiB2aWV3Ym94PSIwIDAgMTYgMTMiIGVuYWJsZS1iYWNrZ3JvdW5kPSJuZXcgMCAwIDE2IDEzIiB4bWw6c3BhY2U9InByZXNlcnZlIj48cGF0aCBmaWxsPSIjODZCQjQwIiBkPSJNMCwwdjEzaDE2VjBIMHogTTksMTJINHYtMmg1VjEyeiBNOSw5SDRWN2g1Vjl6IE05LDZINFY0aDVWNnogTTksM0g0VjFoNVYzeiBNMTUsMTJoLTV2LTJoNVYxMnogTTE1LDloLTVWNw0KCWg1Vjl6IE0xNSw2aC01VjRoNVY2eiBNMTUsM2gtNVYxaDVWM3oiLz48L3N2Zz4=";
            break;
     
        case '.pdf':
            svg = "data:image/svg+xml;base64,PHN2ZyB2ZXJzaW9uPSIxLjEiIGlkPSJhc3NldHMiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHg9IjBweCIgeT0iMHB4IiB3aWR0aD0iMTRweCIgaGVpZ2h0PSIxNnB4IiB2aWV3Ym94PSIwIDAgMTQgMTYiIGVuYWJsZS1iYWNrZ3JvdW5kPSJuZXcgMCAwIDE0IDE2IiB4bWw6c3BhY2U9InByZXNlcnZlIj48Zz48cG9seWdvbiBmaWxsPSIjRUI0RDREIiBwb2ludHM9IjksMCA5LDUgMTQsNSAJIi8+PHBhdGggZmlsbD0iI0VCNEQ0RCIgZD0iTTgsNlYwSDB2MTZoMTRWNkg4eiBNMiw1aDR2NEgyVjV6IE0xMCwxM0gydi0xaDhWMTN6IE0xMiwxMUgydi0xaDEwVjExeiBNMTIsOUg3VjhoNVY5eiIvPjwvZz48L3N2Zz4=";
            break;
            
        case 'jpg':
        case 'jpeg':
        case 'JPG':
        case 'png':
        case 'PNG':
        case 'tiff':
            svg = "data:image/svg+xml;base64,PHN2ZyB2ZXJzaW9uPSIxLjEiIGlkPSJhc3NldHMiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHg9IjBweCIgeT0iMHB4IiB3aWR0aD0iMTVweCIgaGVpZ2h0PSIxNXB4IiB2aWV3Ym94PSIwIDAgMTUgMTUiIGVuYWJsZS1iYWNrZ3JvdW5kPSJuZXcgMCAwIDE1IDE1IiB4bWw6c3BhY2U9InByZXNlcnZlIj48cGF0aCBmaWxsPSIjN0I4RkE2IiBkPSJNMSwxaDEzdjExSDFWMXogTTAsMHYxNWgxNVYwSDB6IE0xMCw0LjVDMTAsNS4zLDEwLjcsNiwxMS41LDZDMTIuMyw2LDEzLDUuMywxMyw0LjVDMTMsMy43LDEyLjMsMywxMS41LDMNCglDMTAuNywzLDEwLDMuNywxMCw0LjV6IE0yLDExaDEwTDYsNUwyLDlWMTF6Ii8+PC9zdmc+";
            break;

        case '.dwf':
        case '.dwfx':
            svg = 'data:image/svg+xml;base64,PHN2ZyB2ZXJzaW9uPSIxLjEiIGlkPSJhc3NldHMiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHg9IjBweCIgeT0iMHB4IiB3aWR0aD0iMTZweCIgaGVpZ2h0PSIxNnB4IiB2aWV3Qm94PSIwIDAgMTYgMTYiIGVuYWJsZS1iYWNrZ3JvdW5kPSJuZXcgMCAwIDE2IDE2IiB4bWw6c3BhY2U9InByZXNlcnZlIj48Zz48ZyBpZD0iZmlsZUljb25CR18xXyI+PHBhdGggaWQ9ImZvbGRlZENvcm5lcl8xXyIgZmlsbD0iIzEyNzNDNSIgZD0iTTExLDBsNSw1aC01VjB6Ii8+PHBhdGggaWQ9ImJhY2tncm91bmRfMV8iIGZpbGw9IiMwQzUwODkiIGQ9Ik0wLDB2MTZoMTZWNWgtNVYwSDB6Ii8+PHBhdGggaWQ9IndoaXRlXzFfIiBmaWxsPSIjRkZGRkZGIiBkPSJNMSwxdjhoMTRWNWgtNFYxSDF6Ii8+PHBhdGggaWQ9InNoYWRvd18xXyIgb3BhY2l0eT0iMC4yIiBmaWxsPSIjMUIzRjYzIiBlbmFibGUtYmFja2dyb3VuZD0ibmV3ICAgICIgZD0iTTE2LDEwbC01LTVoNVYxMHoiLz48L2c+PGc+PHBhdGggZmlsbD0iI0ZGRkZGRiIgZD0iTTcuNSwxNWwxLTNsMSwzaDEuMmwxLjMtNWgtMWwtMSwzLjVMOSwxMEg4bC0xLDMuNEw2LDEwSDVsMS4zLDVINy41eiIvPjxwYXRoIGZpbGw9IiNGRkZGRkYiIGQ9Ik0xLDE1aDJjMC40LDAsMiwwLDItMi41QzUsMTAsMy40LDEwLDMsMTBIMVYxNUwxLDE1eiBNMywxMWMwLjMsMCwxLDAsMSwxLjVDNCwxNCwzLjIsMTQsMywxNA0KCQkJYy0wLjIsMC0xLDAtMSwwdi0zQzIsMTEsMi43LDExLDMsMTF6Ii8+PHBhdGggZmlsbD0iI0ZGRkZGRiIgZD0iTTEzLDE1di0yaDJ2LTFoLTJ2LTFoMnYtMWgtM3Y1SDEzTDEzLDE1eiIvPjwvZz48Zz48Y2lyY2xlIGZpbGw9IiMwNTlERDIiIGN4PSI4IiBjeT0iNSIgcj0iMyIvPjxjaXJjbGUgZmlsbD0iIzM3QjlFNSIgY3g9IjkiIGN5PSI0IiByPSIyIi8+PC9nPjwvZz48L3N2Zz4=';
            break;

        case '.nwd':
            svg = 'data:image/svg+xml;base64,PHN2ZyB2ZXJzaW9uPSIxLjEiIGlkPSJhc3NldHMiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHg9IjBweCIgeT0iMHB4IiB3aWR0aD0iNzhweCIgaGVpZ2h0PSI5NHB4IiB2aWV3Qm94PSIwIDAgNzggOTQiIGVuYWJsZS1iYWNrZ3JvdW5kPSJuZXcgMCAwIDc4IDk0IiB4bWw6c3BhY2U9InByZXNlcnZlIj48Zz48cGF0aCBmaWxsPSIjNzRBMTM3IiBkPSJNMCwwdjk0aDc4VjIwSDU4VjBIMHoiLz48cGF0aCBmaWxsPSIjRkZGRkZGIiBkPSJNNCw1aDU0djE1aDE2djUwSDRWNXoiLz48cGF0aCBmaWxsPSIjODZCQjQwIiBkPSJNNTgsMGwyMCwyMEg1OFYweiIvPjxwYXRoIG9wYWNpdHk9IjAuMiIgZmlsbD0iIzFCM0Y2MyIgZW5hYmxlLWJhY2tncm91bmQ9Im5ldyAgICAiIGQ9Ik01OCwyMGgyMHYyMEw1OCwyMHoiLz48L2c+PGc+PHBvbHlnb24gZmlsbD0iIzc3QUIzMiIgcG9pbnRzPSIzMiwxMyAyMCwxNCAyOS41LDIzLjggMzQsMjAuMyAJIi8+PHBvbHlnb24gZmlsbD0iIzY3OTYyNyIgcG9pbnRzPSIzMiwxMyAzMiwyMy41IDQwLjcsMjggCSIvPjxwb2x5Z29uIGZpbGw9IiMzQjVDMTAiIHBvaW50cz0iNTUsMTMgNDAuNSwyNi4zIDU1LDMzLjUgCSIvPjxwb2x5Z29uIGZpbGw9IiM1Qjg3MjIiIHBvaW50cz0iMzkuOCw0My44IDQ4LjgsMzYgNTUsNTEgNDAuMyw0Ni4zIAkiLz48cG9seWdvbiBmaWxsPSIjNjE4RjIyIiBwb2ludHM9IjM3LDQ4IDQ0LDYyIDU1LDUxLjMgNDAsNDMgCSIvPjxwb2x5Z29uIGZpbGw9IiM3N0FCMzIiIHBvaW50cz0iMzMsNTEuNSAzNyw0OCAzNC41LDM5IDMwLjUsMzkuOCAJIi8+PHBvbHlnb24gZmlsbD0iIzYxOEYyMiIgcG9pbnRzPSIyMCw2MyAzMyw2MyAzMyw1MC44IDI2LjMsNTQuMyAJIi8+PHBvbHlnb24gZmlsbD0iIzU4N0IyQSIgcG9pbnRzPSI1NSw1MSA0NCw2MiA1NSw2MyAJIi8+PHBvbHlnb24gZmlsbD0iIzNCNUMxMCIgcG9pbnRzPSI1NSwzMy41IDQ3LjgsMzguMyA1NSw1MSAJIi8+PHBvbHlnb24gZmlsbD0iIzRBNkUxQSIgcG9pbnRzPSIyMCwxNCA1NSwzMy41IDM3LDQ4IDMyLjUsNDAuNSAzMyw1MS41IDIwLDYzIAkiLz48L2c+PC9zdmc+';
            break;

        case '.rvt':
            svg = 'data:image/svg+xml;base64,PHN2ZyB2ZXJzaW9uPSIxLjEiIGlkPSJhc3NldHMiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHg9IjBweCIgeT0iMHB4IiB3aWR0aD0iMTZweCIgaGVpZ2h0PSIxNnB4IiB2aWV3Qm94PSIwIDAgMTYgMTYiIGVuYWJsZS1iYWNrZ3JvdW5kPSJuZXcgMCAwIDE2IDE2IiB4bWw6c3BhY2U9InByZXNlcnZlIj48Zz48ZyBpZD0iZmlsZUljb25CR181NV8iPjxwYXRoIGlkPSJmb2xkZWRDb3JuZXJfMTUxXyIgZmlsbD0iIzEyNzNDNSIgZD0iTTExLDBsNSw1aC01VjB6Ii8+PHBhdGggaWQ9ImJhY2tncm91bmRfMTUxXyIgZmlsbD0iIzBDNTA4OSIgZD0iTTAsMHYxNmgxNlY1aC01VjBIMHoiLz48cGF0aCBpZD0id2hpdGVfMTAxXyIgZmlsbD0iI0ZGRkZGRiIgZD0iTTEsMXY4aDE0VjVoLTRWMUgxeiIvPjxwYXRoIGlkPSJzaGFkb3dfMTI2XyIgb3BhY2l0eT0iMC4yIiBmaWxsPSIjMUIzRjYzIiBlbmFibGUtYmFja2dyb3VuZD0ibmV3ICAgICIgZD0iTTE2LDEwbC01LTVoNVYxMHoiLz48L2c+PGc+PHBhdGggZmlsbD0iI0ZGRkZGRiIgZD0iTTMsMTFoMWMwLjMsMCwwLjUsMC4yLDAuNSwwLjVTNC4zLDEyLDQsMTJIM1YxMXogTTIsMTB2NWgxdi0yaDAuN0w1LDE1aDFsLTEuNC0yLjENCgkJCWMwLjUtMC4yLDAuOS0wLjgsMC45LTEuNEM1LjUsMTAuNyw0LjgsMTAsNCwxMEgyeiIvPjxwYXRoIGZpbGw9IiNGRkZGRkYiIGQ9Ik0xMywxMWgxLjN2LTFoLTMuN3YxSDEydjRoMVYxMXoiLz48cGF0aCBmaWxsPSIjRkZGRkZGIiBkPSJNOSwxNWwyLTVoLTFsLTEuNSw0TDcsMTBINmwyLDVIOXoiLz48L2c+PC9nPjwvc3ZnPg==';
            break;

        case '.zip':
            svg = 'data:image/svg+xml;base64,PHN2ZyB2ZXJzaW9uPSIxLjEiIGlkPSJhc3NldHMiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHg9IjBweCIgeT0iMHB4IiB3aWR0aD0iMTRweCIgaGVpZ2h0PSIxNnB4IiB2aWV3Qm94PSIwIDAgMTQgMTYiIGVuYWJsZS1iYWNrZ3JvdW5kPSJuZXcgMCAwIDE0IDE2IiB4bWw6c3BhY2U9InByZXNlcnZlIj48Zz48cGF0aCBmaWxsPSIjN0I4RkE2IiBkPSJNMCwwdjE2aDE0VjVoLTR2M0g4djFoMXYxSDh2MWgxdjFIOHYxaDF2MUg4djFINXYtMWgxdi0xSDV2LTFoMXYtMUg1di0xaDFWOUg1VjhINFYwSDB6Ii8+PHBhdGggZmlsbD0iIzdCOEZBNiIgZD0iTTEwLDB2NGg0TDEwLDB6Ii8+PHBhdGggZmlsbD0iIzdCOEZBNiIgZD0iTTYsNGgydjJINlY0eiBNNSwwdjdoNFYwSDV6Ii8+PC9nPjwvc3ZnPg==';
            break;

        default: 
            svg = 'data:image/svg+xml;base64,PHN2ZyB2ZXJzaW9uPSIxLjEiIGlkPSJhc3NldHMiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHg9IjBweCIgeT0iMHB4IiB3aWR0aD0iMTZweCIgaGVpZ2h0PSIxNnB4IiB2aWV3Qm94PSIwIDAgMTQgMTYiIGVuYWJsZS1iYWNrZ3JvdW5kPSJuZXcgMCAwIDE0IDE2IiB4bWw6c3BhY2U9InByZXNlcnZlIj48Zz48cG9seWdvbiBmaWxsPSIjN0I4RkE2IiBwb2ludHM9IjksMCA5LDUgMTQsNSAJIi8+PHBhdGggZmlsbD0iIzdCOEZBNiIgZD0iTTgsMEgwdjE2aDE0VjZIOFYweiIvPjwvZz48L3N2Zz4=';
            break;
            
    }
    
    return svg;
    
}
function clickAttachment(elemClicked) {

    let elemItem       = elemClicked.closest('.item');
    let elemAttachment = elemClicked.closest('.attachment');
    let fileExtension  = elemAttachment.attr('data-extension');

    // let elemPreview = $('<div></div>').appendTo('body')
    //     .attr('id', 'preview')
    //     .addClass('screen')
    //     .addClass('surface-level-2');

    // let elemPreviewHeader = $('<div></div>').appendTo(elemPreview)
    //     .attr('id', 'preview-header')    
    //     .addClass('preview-header');

    // $('<div></div>').appendTo(elemPreviewHeader)
    //     .attr('id', 'preview-title')    
    //     .addClass('preview-title')
    //     .html('test');

    // let elemPreviewToolbar = $('<div></div>').appendTo(elemPreviewHeader)
    //     .attr('id', 'preview-toolbar')
    //     .addClass('preview-toolbar');
        
    //     $('<div></div>').appendTo(elemPreviewToolbar)
    //     .addClass('button')
    //     .addClass('icon')
    //     .addClass('icon-close')
    //     .click(function() {
    //         let elemScreen = $(this).closest('.screen');
    //         elemScreen.hide();
    //     });
        
        
    // let elemPreviewFrame = $('<div></div>').appendTo(elemPreview)
    //         .attr('id', 'preview-frame')
    //         .addClass('preview-frame');


    let params = {
        'wsId'      : elemItem.attr('data-wsid'),
        'dmsId'     : elemItem.attr('data-dmsid'),
        'fileId'    : elemAttachment.attr('data-file-id'),
        'fileLink'  : elemAttachment.attr('data-file-link')
    }

    $.getJSON( '/plm/download', params, function(response) {

        // console.log(response);

        // let fileUrl = response.data.fileUrl;
// 
        // fileUrl += '&content_disposition=application/pdf';

        // console.log(fileUrl);

        // $('<object>').appendTo(elemPreviewFrame)
            // .show()
            // .attr('type','application/pdf')
            // .attr('data', fileUrl);
            // .attr('data', response.data.fileUrl);
        // $('<iframe></iframe>').appendTo(elemPreviewFrame)
        //     .show()
        //     .attr('src', response.data.fileUrl);


        document.getElementById('frame-download').src = response.data.fileUrl;

        // switch(fileExtension) {

        //     case '.pdf':
                
        //         let elemFramePreview = $('#frame-preview');
        //         if(elemFramePreview.length > 0) {
        //             elemFramePreview.show();
        //             elemFramePreview.attr('data', response.data.fileUrl)
        //         } else {
        //             document.getElementById('frame-download').src = response.data.fileUrl;
        //         }

        //         break;

        //     default:
        //         document.getElementById('frame-download').src = response.data.fileUrl;
        //         break;
                
        // }

    });

}
function clickFolderToggle(elemClicked, e) {

    let elemFolder = elemClicked.closest('.folder');
        elemFolder.toggleClass('collapsed');

    let elemFolderAttachments = elemFolder.find('.folder-attachments');
    elemFolderAttachments.toggle();

}
function clickAttachmentsUpload(id, elemClicked) {

    if(elemClicked.hasClass('disabled')) return;

    let link = settings[id].link;

    let urlUpload = '/plm/upload/';
        urlUpload += link.split('/')[4] + '/';
        urlUpload += link.split('/')[6];

    $('#uploadForm').attr('action', urlUpload);   
    $('#select-file').val('');
    $('#select-file').click();

}
function selectFileForUpload(id) {

    if($('#select-file').val() === '') return;

    $('#' + id + '-content').hide();
    $('#' + id + '-processing').show();
    $('#' + id + '-no-data').hide();
    
    $('#uploadForm').submit();

}
function fileUploadDone(id) {

    settings[id].timestamp = new Date().getTime();
    insertAttachmentsData(id, true);

}
function clickScreenshotUpload(id, elemClicked) {

    if(!isViewerStarted()) return;

    $('#overlay').show();

    let idCanvas = id + '-screenshot-canvas';

    viewerCaptureScreenshot('viewer', idCanvas, function() {

        let elemScreenshot = $('#' + idCanvas);

        let params = { 
            link      : settings[id].link,
            image     : {
                fieldId : 'markup',
                value   : elemScreenshot[0].toDataURL('image/jpg')
            }
        };

        $.post({
            url         : '/plm/upload-screenshot', 
            contentType : 'application/json',
            data        : JSON.stringify(params)
        }, function() {
            insertAttachmentsData(id, true);
            $('#overlay').hide();
        });

    });

}



// Insert Grid table
function insertGrid(link, params, data) {

    if(isBlank(link)) return;
    if(isBlank(data)) data = {};

    const id = getPanelSettings('insertGrid', params, { link : link });

    initGridLayout(id, params);

    genPanelElements(id);

    if(isBlank(settings[id].groupBy)) settings[id].toggles = false;

    settings[id].rows        = data.rows               || [];
    settings[id].permissions = data.permissions        || [];
    settings[id].gridColumns = data.gridColumns        || [];
    settings[id].attributes  = settings[id].attributes || [];

    genPanelToggleButtons    (id, 
        function() { if(settings[id].grouping) expandAllPanelGroups(id);   else   expandAllTableGroups(id); }, 
        function() { if(settings[id].grouping) collapseAllPanelGroups(id); else collapseAllTableGroups(id); }
    );  

    if(settings[id].editable) {

        genPanelAutoSaveToggle(id);

        let elemToolbar = genPanelToolbar(id, 'actions');

        if(settings[id].uploadImportFile) {

            insertDropZone({
                id       : id + '-drop-zone',
                label    : 'Click or drop file here to upload data',
                multiple : false,
                parent   : elemToolbar,
                onDrop   : async function(e) {
                    let files     = e.target.files || e.originalEvent.dataTransfer.files;
                    const content = await files[0].text();
                    mergetGridData(id, content);
                }
            });

        }

        $('<div></div>').prependTo(elemToolbar)
            .addClass('button')
            .addClass('default')
            .attr('id', id + '-action-save') 
            .attr('title', 'Save all changes to PLM')
            .html(settings[id].saveButtonLabel)
            .addClass('hidden')
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                saveGridData(id);
            });

        if(!settings[id].hideButtonCreate) {

            let elemButtonAdd = $('<div></div>').prependTo(elemToolbar)
                .addClass('button')
                .addClass('icon-list-add')
                .attr('id', id + '-action-add')
                .attr('title', 'Insert new row')
                .addClass('hidden')
                .click(function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    let elemNew = insertGridRow(id, null);
                    applyPanelGrouping(id);
                    $('#' + id + '-no-data').hide();
                    $('#' + id + '-content').show();
                    resetSelectAllCheckBox(id);
                    focusGridRow(id, elemNew);
                });

            if(settings[id].hideButtonLabels) elemButtonAdd.addClass('icon'); else elemButtonAdd.addClass('with-icon').html('Insert Row');

        }

        if(!settings[id].hideButtonClone) {

            let elemButtonClone = $('<div></div>').prependTo(elemToolbar)
                .addClass('button')
                .addClass('icon-clone')
                .addClass('panel-action-clone')
                .addClass('grid-action-clone')
                .attr('title', 'Clones the selected rows')
                .attr('id', id + '-action-clone')
                .addClass('hidden')
                .addClass('multi-select-action')
                .click(function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    cloneGridRows(id);
                    applyPanelGrouping(id);
                    resetSelectAllCheckBox(id);
                });

            if(settings[id].hideButtonLabels) elemButtonClone.addClass('icon'); else elemButtonClone.addClass('with-icon').html('Clone Selected');                

        }

        if(!settings[id].hideButtonDisconnect) {

            let elemDisconnect = genPanelDisconnectButton(id, function() { deleteGridRows(id); });
                elemDisconnect.attr('title', 'Removes the selected rows from the view with the next Save operation');
                elemDisconnect.prependTo(elemToolbar);

            if(settings[id].hideButtonLabels) elemDisconnect.removeClass('with-icon').addClass('icon').html('');
            
        }


    }

    insertGridDone(id);
    settings[id].load();

}
function insertGridDone(id) {}
function insertGridData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let params = {
        link      : settings[id].link,
        timestamp : settings[id].timestamp,
    }

    let requests = [];

    if(settings[id].isReload) settings[id].rows = [];

    if(settings[id].rows.length        === 0) requests.push($.get('/plm/grid'        , params));
    if(settings[id].permissions.length === 0) requests.push($.get('/plm/permissions' , params));
    if(settings[id].gridColumns.length === 0) requests.push($.get('/plm/grid-columns', { 
        link           : settings[id].link, 
        timestamp      : settings[id].timestamp,
        useCache       : settings[id].useCache,
        getValidations : settings[id].editable
    }));

    if(settings[id].bookmark) requests.push($.get('/plm/bookmarks', { link : settings[id].link })); 
    if(settings[id].headerLabel == 'descriptor') requests.push($.get('/plm/details', { link : settings[id].link })); 

    Promise.all(requests).then(function(responses) {

        if(responses.length > 0) {
            if(stopPanelContentUpdate(responses[0], settings[id])) return;
        }

        let rows        = (settings[id].rows.length        > 0) ? settings[id].rows        : getResponseFromResponses(responses, '/plm/grid', settings[id].link).data;
        let permissions = (settings[id].permissions.length > 0) ? settings[id].permissions : getResponseFromResponses(responses, '/plm/permissions', settings[id].link).data;
        let columns     = (settings[id].gridColumns.length > 0) ? settings[id].gridColumns : getResponseFromResponses(responses, '/plm/grid-columns', settings[id].link).data.fields;

        settings[id].rows        = rows;
        settings[id].permissions = permissions;
        settings[id].gridColumns  = columns;
        settings[id].columns     = [];
        settings[id].picklists   = [];

        if(settings[id].headerLabel == 'descriptor') settings[id].descriptor = responses[responses.length - 1].data.title;

        setPanelBookmarkStatus(id, responses);

        if(!hasPermission(permissions, 'edit_grid')) settings[id].editable = false;

        let elemContent    = $('#' + id + '-content');
        let elemTable      = $('<table></table>').appendTo(elemContent).addClass('grid').attr('id', id + '-table');
        let elemTHead      = $('<thead></thead>').addClass('fixed').attr('id', id + '-thead');
        let elemTBody      = $('<tbody></tbody>').appendTo(elemTable).attr('id', id + '-tbody').attr('id', id + '-tbody');
        let elemTHRow      = $('<tr></tr>').appendTo(elemTHead).addClass('fixed');

        getFieldsPicklistsData(id, columns, function(picklistsData) {

            for(let field of columns) {
                field.id       = field.__self__.split('/').pop();
                field.preserve = false;
                if(!includePanelTableColumn(field.id, field.name, settings[id], settings[id].columns.length)) {
                    field.preserve = true;
                } else if(field.visibility === 'NEVER') {
                    field.preserve   = true;
                    field.visibility = 'ALWAYS';
                }
                if(settings[id].fieldsLocked.length > 0) {
                    if(settings[id].fieldsLocked.includes(field.id)) {
                        field.readonly = true;
                    }
                }
                settings[id].columns.push(field);
            }

            // Headers are always attached as the rotated layout needs them as field labels
            elemTHead.prependTo(elemTable);
            if(!settings[id].tableHeaders) elemTable.addClass('grid-no-headers');

            settings[id].gridKeyColumn = '';

            for(let column of settings[id].columns) {
                if(!column.preserve) { settings[id].gridKeyColumn = column.id; break; }
            }

            if(!isBlank(settings[id].sortBy)) {
                for(let row of rows) {
                    row.sort = getFieldValueFromResponseData(settings[id].sortBy, row.rowData) || '';
                }
                if(settings[id].sortType.toLowerCase() === 'integer') {
                    for(let row of rows) row.sort = Number(row.sort);
                }
                sortArray(rows, 'sort', settings[id].sortType, settings[id].sortDirection);
            }

            if(!isBlank(settings[id].sortOrder)) {
                for(let sort of settings[id].sortOrder) {
                    for(let row of rows) {
                        row.sort = getFieldValueFromResponseData(sort.sortBy, row.rowData) || '';
                    }
                    if(sort.sortType.toLowerCase() === 'integer') {
                        for(let row of rows) row.sort = Number(row.sort);
                    }
                    sortArray(rows, 'sort', sort.sortType, sort.sortDirection);
                }
            }

            if(rows.length > 0 ) {
                if(!isBlank(settings[id].groupBy)) {
                    for(let row of rows) {
                        row.group = getGridRowValue(row, settings[id].groupBy, '', 'title');
                    }
                    sortArray(rows, 'group', 'string', 'ascending');
                }
            }

            // if(settings[id].editable || settings[id].multiSelect) {
            if(settings[id].multiSelect) {

                let elemHeadCell = $('<th></th>').appendTo(elemTHRow);
                
                if(settings[id].multiSelect) {

                    elemHeadCell.addClass('content-item-check-box');

                    $('<div></div>').appendTo(elemHeadCell)
                        .attr('id', id + '-select-all')
                        .addClass('content-select-all')
                        .addClass('icon')
                        .addClass('icon-check-box')
                        .click(function(e) {
                            clickSelectAllCheckbox(e, $(this));
                        });

                }

            }

            for(let column of settings[id].columns) {
                let elemCell = $('<th></th>').appendTo(elemTHRow).html(column.name);
                setFieldDataAndClasses(elemCell, column, settings[id].editable);
                if(column.id === settings[id].gridKeyColumn) elemCell.addClass('grid-key');
                if(column.preserve) elemCell.addClass('hidden');
                if(column.required) elemCell.addClass('required');
            }

            let groupName = null;
            
            settings[id].groupSpan = settings[id].columns.length;

            if(settings[id].editable && settings[id].multiSelect) settings[id].groupSpan++;

            for(let row of rows) {

                if(!isBlank(settings[id].groupBy)) {
                    if(groupName !== row.group) insertGridGroup(id, row.group);
                    groupName = row.group;
                }

                insertGridRow(id, row, picklistsData);

            }

            insertAllPicklistData(settings[id], picklistsData, elemTBody);

            insertGridNavigation(id, elemContent);
            applyDisplayMode(id);

            if(settings[id].editable) {
                if(hasPermission(permissions, 'edit_grid'       )) { $('#' + id + '-action-save'  ).removeClass('hidden'); } else { $('#' + id + '-action-save'  ).remove(); }
                if(hasPermission(permissions, 'add_to_grid'     )) { $('#' + id + '-action-add'   ).removeClass('hidden'); } else { $('#' + id + '-action-add'   ).remove(); }
                if(hasPermission(permissions, 'add_to_grid'     )) { $('#' + id + '-action-clone' ).removeClass('hidden'); } else { $('#' + id + '-action-clone' ).remove(); }
                if(hasPermission(permissions, 'delete_from_grid')) { $('#' + id + '-action-remove').removeClass('hidden'); } else { $('#' + id + '-action-remove').remove(); }
            }

            finishPanelContentUpdate(id, null, null, {
                rows    : rows,
                columns : columns
            });
            insertGridDataDone(id, rows, columns);

        });

    });

}
function insertGridDataDone(id, rows, columns) {}
// Grid table display modes (setting 'tableDisplayMode', only applies to layout 'table')
//  table   : one row per record, one column per field (default)
//  rotated : one column per record, one row per field, field names and key field stay fixed
//  single  : one record at a time as form, with navigation
// All layouts present the same table rows and cells, so editing, cloning, deleting and saving work identically
// const gridLayouts = [
//     { id : 'table'  , label : 'Table'        },
//     { id : 'rotated', label : 'Rotated table'},
//     { id : 'single' , label : 'Single record'}
// ];
function getLocalStorageKey(id) {

    return getPanelViewStorageKey(id) + ':grid-layout';

}
function initGridLayout(id, params) {

    // Admin default is defined with the setting 'tableDisplayMode', the legacy setting 'rotate' is still honored
    let layout = settings[id].tableDisplayMode;

    if(settings[id].rotate && (isBlank(params) || isBlank(params.tableDisplayMode))) layout = 'rotated';

    if(!tableDisplayModes.some(function(entry) { return entry.id === layout; })) layout = 'table';

    // Users can overrule the default using the display mode selector
    if(settings[id].tableDisplayModeSelector) {
        try {
            let stored = localStorage.getItem(getLocalStorageKey(id));
            if(tableDisplayModes.some(function(entry) { return entry.id === stored; })) layout = stored;
        } catch(err) {}
    }

    settings[id].tableDisplayMode = layout;

}
function applyGridLayout(id) {

    let layout     = settings[id].tableDisplayMode;
    let elemPanel  = $('#' + id);
    let elemTable  = $('#' + id + '-table');
    let rowsFields = elemTable.children('thead').find('th:not(.hidden):not(.content-item-check-box)').length;

    for(let entry of tableDisplayModes) {
        elemPanel.removeClass('grid-layout-' + entry.id);
        elemTable.removeClass(entry.id);
    }

    elemPanel.addClass('grid-layout-' + layout);
    elemTable.toggleClass('fixed-header', layout === 'table');
    if(layout !== 'table') elemTable.addClass(layout);

    // Number of shared field rows the cells of one record flow through in rotated display mode (checkbox shares the first one)
    elemTable.css('--grid-rows', rowsFields);

    $('#' + id + '-layout').val(layout);

    updateGridNavigation(id);

}
function insertGridNavigation(id, elemContent) {

    let elemNav = $('<div></div>').prependTo(elemContent)
        .attr('id', id + '-single-nav')
        .addClass('grid-single-nav');

    const addButton = function(name, icon, title) {
        return $('<div></div>').appendTo(elemNav)
            .addClass('button')
            .addClass('icon')
            .addClass(icon)
            .addClass('grid-nav-' + name)
            .attr('title', title)
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                if($(this).hasClass('disabled')) return;
                navigateGrid(id, name);
            });
    }

    addButton('first', 'icon-first', 'First record');
    addButton('prev' , 'icon-prev' , 'Previous record');

    $('<select></select>').appendTo(elemNav)
        .addClass('button')
        .addClass('grid-nav-select')
        .attr('id', id + '-nav-select')
        .attr('title', 'Select record')
        .click(function(e) { e.stopPropagation(); })
        .change(function() { navigateGrid(id, Number($(this).val())); });

    addButton('next', 'icon-next', 'Next record');
    addButton('last', 'icon-first', 'Last record');

    $('<div></div>').appendTo(elemNav).addClass('grid-nav-count').attr('id', id + '-nav-count');

}
function getGridRecords(id) {

    return $('#' + id + '-tbody').children('tr.content-item').not('.hidden');

}
function getGridRecordLabel(elemRow, index) {

    let label    = '';
    let elemCell = elemRow.children('.grid-key').first();

    if(elemCell.length > 0) {

        let elemSelect = elemCell.find('select').first();
        let elemInput  = elemCell.find('input, textarea').first();

             if(elemSelect.length > 0) label = elemSelect.find('option:selected').text();
        else if(elemInput.length  > 0) label = elemInput.val();
        else                           label = elemCell.text();

    }

    label = (label || '').trim();

    if(label === '') label = elemRow.hasClass('new') ? 'New row' : '(empty)';

    return (index + 1) + '. ' + label;

}
function updateGridNavigation(id) {

    if(settings[id].tableDisplayMode !== 'single') return;

    let elemTBody  = $('#' + id + '-tbody');
    let elemRows   = getGridRecords(id);
    let count      = elemRows.length;
    let index      = isBlank(settings[id].gridCurrent) ? -1 : elemRows.index(settings[id].gridCurrent);

    // Current record got removed, stay at the same position
    if(index < 0) index = Math.min(settings[id].gridIndex || 0, count - 1);
    if(index < 0) index = 0;

    let elemCurrent = elemRows.eq(index);

    settings[id].gridIndex   = index;
    settings[id].gridCurrent = (count > 0) ? elemCurrent[0] : null;

    elemTBody.children('.grid-current').not(elemCurrent).removeClass('grid-current');
    elemCurrent.addClass('grid-current');

    // The visible record is the selected one, so row actions (clone, delete) apply to it
    elemTBody.children('.selected').not('.checked').not(elemCurrent).removeClass('selected');
    if(count > 0 && !elemCurrent.hasClass('selected')) elemCurrent.addClass('selected');

    togglePanelToolbarActions(id);

    let elemSelect = $('#' + id + '-nav-select').empty();

    elemRows.each(function(i) {
        $('<option></option>').appendTo(elemSelect).attr('value', i).html(getGridRecordLabel($(this), i));
    });

    elemSelect.val(index).prop('disabled', count === 0);

    $('#' + id + '-nav-count').html((count === 0) ? '0 / 0' : (index + 1) + ' / ' + count);

    let elemNav = $('#' + id + '-single-nav');

    elemNav.find('.grid-nav-first, .grid-nav-prev').toggleClass('disabled', index <= 0);
    elemNav.find('.grid-nav-next, .grid-nav-last' ).toggleClass('disabled', index >= count - 1);

}
function navigateGrid(id, target) {

    let elemRows = getGridRecords(id);
    let count    = elemRows.length;

    if(count === 0) return;

    let index = settings[id].gridIndex || 0;

    switch(target) {
        case 'first' : index = 0;         break;
        case 'prev'  : index--;           break;
        case 'next'  : index++;           break;
        case 'last'  : index = count - 1; break;
        default      : index = target;    break;
    }

    index = Math.max(0, Math.min(count - 1, index));

    settings[id].gridIndex   = index;
    settings[id].gridCurrent = elemRows.eq(index)[0];

    updateGridNavigation(id);

    if(!isBlank(settings[id].onClickItem)) settings[id].onClickItem(elemRows.eq(index));

}
function focusGridRow(id, elemRow) {

    // Brings a (new) row into view, depending on the active layout
    switch(settings[id].tableDisplayMode) {

        case 'single':
            settings[id].gridCurrent = elemRow[0];
            updateGridNavigation(id);
            break;

        case 'rotated':
            elemRow.children().not('.hidden').last()[0]?.scrollIntoView({ block : 'nearest', inline : 'end' });
            break;

    }

}
function insertGridGroup(id, title) {

    let elemTBody = $('#' + id + '-tbody');
    let groupTitle = isBlank(title) ? 'n/a' : title;

    let elemGroup = $('<tr></tr>').appendTo(elemTBody)
        .addClass('table-group')
        .attr('data-title', groupTitle);

    let elemGroupTitle = $('<td></td>').appendTo(elemGroup)
        .addClass('table-group-title')
        .attr('colspan', settings[id].groupSpan)
        .html(groupTitle)
        .click(function() {
            $(this).toggleClass('collapsed');
            if($(this).hasClass('collapsed')) {
                $(this).parent().nextUntil('.table-group').addClass('hidden');
            } else {
                $(this).parent().nextUntil('.table-group').removeClass('hidden');
            }
        });

    if(settings[id].collapseContents) elemGroupTitle.addClass('collapsed');

}
function insertGridRow(id, row, picklistsData, groupName) {

    if(isBlank(picklistsData)) pickListsData = settings[id].picklists;

    let elemTBody = $('#' + id + '-tbody');

    let elemRow = $('<tr></tr>').appendTo(elemTBody)
        .addClass('content-item')
        .attr('data-link', '');

    if(!isBlank(groupName)) {
        elemTBody.children('.table-group').each(function() {
            let elemGroup = $(this);
            if(elemGroup.attr('data-title') === groupName) {
                let elemLast = elemGroup.nextUntil('.table-group').last();
                if(elemLast.length > 0) elemRow.insertAfter(elemLast);
            }
        });
    }

    if(isBlank(row)) {
        elemRow.addClass('new');
    } else {
        for(let field of row.rowData) {
            if(field.title === 'Row Id') {
                elemRow.attr('data-link', field.__self__);
            }
        }
    }

    if(settings[id].collapseContents) {
        if(!isBlank(settings[id].groupBy)) {
            elemRow.hide();
        }
    }

    if(settings[id].multiSelect) {

        $('<td></td>').appendTo(elemRow)
            .html('<div class="icon icon-check-box"></div>')
            .addClass('content-item-check-box');

    }

    for(let field of settings[id].columns) {

        let elemCell = $('<td></td>').appendTo(elemRow);

        if(field.preserve) elemCell.addClass('hidden');
            
        if(isBlank(row)) insertField(settings[id], elemCell, field, null, picklistsData, [], []);
        else insertField(settings[id], elemCell, field, row.rowData, picklistsData, [], []);

        if(field.id === settings[id].gridKeyColumn) elemCell.addClass('grid-key');
        if(field.required) elemCell.addClass('grid-required');
        
        // if(field.editability === 'NEVER') {
            let value  = '';
            if(!isBlank(row)) value = getFieldValueFromResponseData(field.id, row.rowData) || '';
            if(typeof value === 'object') {
                elemCell.attr('data-display', value.title);
                elemCell.attr('data-value', value.link);
                
            } else elemCell.attr('data-value', value);
        // }
        
        for(let attribute of settings[id].attributes) {
            if(attribute.fieldId == field.id) {
                elemRow.attr(attribute.name, getGridRowValue(row, field.id, '', 'title'));
            }
        }

    } 

    setGridRowEvents(id, elemRow);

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

    return elemRow;

}
function setGridRowEvents(id, elemRow) {

    elemRow.click(function(e) {
        // In single display mode the visible record is always the selected one
        if(settings[id].tableDisplayMode === 'single' && $(this).hasClass('selected')) return;
        clickContentItem(e, $(this));
    }).dblclick(function(e) {
        e.preventDefault();
        e.stopPropagation();
        if(!isBlank(settings[id].onDblClickItem)) settings[id].onDblClickItem($(this));
    });

    let elemCheckbox = elemRow.children('td.content-item-check-box');

    if(elemCheckbox.length > 0) {
        elemCheckbox.click(function(e) {
            clickContentItemCheckbox(e, $(this));
        });
    }

    elemRow.find('.field-editable').each(function() {
    
        let elemInput = $(this).children().first();

        elemInput.click   (function(e) { $(this).select(); });
        elemInput.dblclick(function(e) { e.stopPropagation(); });
        elemInput.change  (function(e) { changedGridValue($(this)); });

    });

}
function changedGridValue(elemInput) {

    let elemTop    = elemInput.closest('.panel-top');
    let elemParent = elemInput.parent();
    let id         = elemTop.attr('id');

    if(elemParent.is('td')) {

        let index   = elemInput.parent().index();
        let value   = elemInput.val();

        elemInput.parent().addClass('changed');
        elemInput.closest('tr').addClass('changed');

        $('#' + id + '-save').show();

        elemTop.find('.content-item.checked').each(function() {
            $(this).addClass('changed');
            $(this).children().eq(index).addClass('changed');
            $(this).children().eq(index).children().first().val(value);
        });

        updatePanelCalculations(id);
        updateGridNavigation(id);

    }

    autoSaveGridData(id);

}
function cloneGridRows(id) {

    let elemTBody = $('#' + id + '-tbody');

    let elemLast = null;

    elemTBody.find('tr.selected').each(function() {
    
        let elemNew = $(this).clone().appendTo(elemTBody);
        elemLast    = elemNew;
        
        elemNew.removeClass('selected')
            .removeClass('checked')
            .removeClass('changed')
            .attr('data-link', '')
            .removeAttr('data-group-seq')
            .removeAttr('data-group-path')
            .addClass('new');

        elemNew.find('.changed').removeClass('changed');
        elemNew.removeClass('grid-current');

        setGridRowEvents(id, elemNew);

    });

    if(elemLast !== null) focusGridRow(id, elemLast);

    autoSaveGridData(id);

}
function deleteGridRows(id) {

    let elemTBody = $('#' + id + '-tbody');
    let elemPanel = $('#' + id);

    elemTBody.find('tr.selected').each(function() {
        
        $(this).addClass('hidden')
            .removeClass('new')
            .removeClass('changed')
            .removeClass('selected');

    });

    elemPanel.find('.multi-select-action').hide();

    cleanupEmptyGridGroups(id);
    applyPanelGrouping(id);
    updateGridNavigation(id);
    autoSaveGridData(id);

}
function saveGridData(id) {

    if(!settings[id].autoSave) appendOverlay(false);

    let requests  = [];
    let elemTBody = $('#' + id + '-tbody');
    let rowsNew   = [];
    let index     = 0;

    elemTBody.children('.hidden').each(function() {

        let elemRow = $(this);
        let link    = elemRow.attr('data-link');

        if(link !== '') requests.push($.post('/plm/remove-grid-row', { link : link }));
        
        elemRow.remove();

    });

    elemTBody.children('.new').each(function() {

        let elemRow = $(this);
        let params  = {
            link  : settings[id].link, 
            data  : [],
            index : index++
        } 

        elemRow.removeClass('changed').attr('data-new-row-' + index);
        elemRow.children('td.field-editable').each(function() {
            let fieldData =  getFieldValue($(this));
            params.data.push(fieldData);
        });

        rowsNew.push(elemRow);
        requests.push($.post('/plm/add-grid-row', params));

    });

    elemTBody.children('.changed').each(function() {

        let elemRow = $(this);
        let rowId   = elemRow.attr('data-link').split('/').pop();

        if(!elemRow.hasClass('new')) {

            let params = {
                link  : settings[id].link, 
                rowId : rowId, 
                data  : [] 
            }            

            elemRow.children('td.field-editable').each(function() {
                let fieldData =  getFieldValue($(this));
                params.data.push(fieldData);
            });
            elemRow.children('td.field-readonly').each(function() {
                let elemCell = $(this);
                params.data.push({
                    fieldId : elemCell.attr('data-id'),
                    type    : elemCell.attr('data-type'),
                    value   : elemCell.attr('data-value')
                });
            });

            requests.push($.post('/plm/update-grid-row', params));

        }

    });

    Promise.all(requests).then(function(responses) {

        for(let response of responses) {

            if(response.error) {
                showErrorMessage('Error when saving', response.data.message);
            } else {
                if(response.url.indexOf('/add-grid-row') === 0) {
                    let index = Number(response.params.index);
                    rowsNew[index].attr('data-link', response.data.split('.autodeskplm360.net')[1]);
                    rowsNew[index].removeClass('new');
                }
            }

        }

        elemTBody.find('.changed').removeClass('changed');
        cleanupEmptyGridGroups(id);
        $('#overlay').hide();
        updatePanelCalculations(id);
        updateGridNavigation(id);

        if(elemTBody.children().length === 0) {
            $('#' + id + '-content').hide();
            $('#' + id + '-select-all').addClass('icon-check-box').removeClass('icon-check-box-checked');
            $('#' + id + '-no-data').show();
        }

        if(!isBlank(settings[id].afterSave)) settings[id].afterSave(id);
        
    });

}
function autoSaveGridData(id) {

    if(settings[id].autoSave) saveGridData(id);

}
function cleanupEmptyGridGroups(id) {

    let elemTBody = $('#' + id + '-tbody');

    elemTBody.children('.table-group').each(function() {
        
        let elemGroup = $(this);
        let list      = elemGroup.nextUntil('.table-group');
        let isEmpty   = (list.length === 0);

        if(!isEmpty) {
            isEmpty = true;
            list.each(function() {
                if(!$(this).hasClass('hidden')) isEmpty = false;
            });
        }

        if(isEmpty) elemGroup.remove();

    });

}
function gridFilterRows(id, filters) {

    let result = [];

    if(isBlank(filters)) return result;

    let elemTBody = $('#' + id + '-tbody');
        elemTBody.children('.hidden').removeClass('hidden');

    elemTBody.children().each(function() {

        let elemRow = $(this);
        let visible = true;

        for(let filter of filters) {

            let value = elemRow.attr(filter.attribute) || '';

            if(value != filter.value) {
                visible = false;
                break;
            }

        }

        if(!visible) elemRow.addClass('hidden'); else result.push(elemRow);

    });

    return result;

}
function gridSelectRows(id, filtersSelect, filtersHighlight) {

    if(isBlank(filtersHighlight)) filtersHighlight = [];

    let elemTBody = $('#' + id + '-tbody');
        elemTBody.find('.selected'   ).removeClass('selected'   );
        elemTBody.find('.highlighted').removeClass('highlighted');

    elemTBody.children('.content-item').each(function() {

        let elemRow  = $(this);
        let selected = true;

        for(let filterSelect of filtersSelect) {

            let value = elemRow.attr(filterSelect.attribute) || '';

            if(value != filterSelect.value) {
                selected = false;
                break;
            }

        }

        if(selected) {

            elemRow.addClass('selected'); 

            if(filtersHighlight.length > 0) {

                let highlighted = true;

                for(let filterHighlight of filtersHighlight) {

                    let value = elemRow.attr(filterHighlight.attribute) || '';

                    if(value != filterHighlight.value) {
                        highlighted = false;
                        break;
                    }

                }            
                
                if(highlighted) elemRow.addClass('highlighted'); 

            }

        }

    });

}
function gridResetSelection(id, unhideAll) {

    if(isBlank(unhideAll)) unhideAll = false;

    $('#' + id).find('.selected').removeClass('selected');
    $('#' + id).find('.highlighted').removeClass('highlighted');

    if(unhideAll) $('#' + id + '-tbody').children('.hidden').removeClass('hidden');

}
function mergetGridData(id, content) {

    let elemTBody        = $('#' + id + '-tbody');
    let gridKeyColumns   = settings[id].mergeGridKeyColumns || ['TITLE'];
    let fileKeyColumns   = settings[id].mergeFileKeyColumns || [0];
    let mergeFileColumns = settings[id].mergeFileColumns    || [ 'TITLE', 'DESCRIPTION' ];
    let mergeDelete      = settings[id].mergeDelete         || false;
    let fileContent      = content.split('\n');
    let dataFile         = [];


    for(let fileRow of fileContent) {

        let dataRow = fileRow.split(',');
        let key     = '';
        let data    = [];
        let index   = 0;

        for(let fileKeyColumn of fileKeyColumns) {
            if(fileKeyColumn > 0) dataKey += '.';
            key += dataRow[fileKeyColumn];
        }

        for(let column of mergeFileColumns) {
            data.push({ id : column, value : dataRow[index++]})
        };        

        dataFile.push({ hasMatch : false, key : key, data : data});

    }

    elemTBody.children('.content-item').each(function() {

        let elemRow  = $(this);
        let hasMatch = false;
        let key      = getGridRowMergeKey(id, elemRow);

        for(let fileRow of dataFile) {

            if(fileRow.key == key) {

                fileRow.hasMatch = true;
                hasMatch         = true;

                for(let field of fileRow.data) {
                    let elemMatch = elemRow.children('.field-id-' + field.id);
                    if(elemMatch.length > 0) {
                        let gridField = getFieldValue(elemMatch);
                        console.log(gridField);
                        if(gridField.value !== field.value) {

                            setFieldValue(elemMatch, field.value, field.value);
                            elemMatch.addClass('changed');
                            elemRow.addClass('changed');
                        }
                    }
                }

            }

        }

        if(!hasMatch) {
            if(mergeDelete) {
                elemRow.addClass('save-action-delete');
            }
        }

    });

    for(let fileRow of dataFile) {
        if(!fileRow.hasMatch) {
            let elemNew = insertGridRow(id, { rowData : fileRow.data });
            elemNew.addClass('new');
        }
    }

    updateGridNavigation(id);

}
function getGridRowMergeKey(id, elemRow) {

    let result  = '';
    let isFirst = true;
    let columns = settings[id].mergeGridKeyColumns || ['TITLE'];

    for(let column of columns) {

        if(!isFirst) result += '.';

        let elemCell  = elemRow.children('.field-id-' + column);
        let fieldData = getFieldValue(elemCell);

        result += fieldData.value || '';

    }

    return result;

}



// Insert Grid Row Details
function insertGridRowDetails(link, params, data) {

    if(isBlank(link)) return;
    if(isBlank(data)) data   = {};

    const id = getPanelSettings('insertGridRowDetails', params, { link : link });
    
    genPanelElements(id);

    settings[id].linkGrid    = link.split('/views/13/rows')[0];
    settings[id].rows        = data.rows               || [];
    settings[id].permissions = data.permissions        || [];
    settings[id].gridColumns = data.gridColumns        || [];
    settings[id].attributes  = settings[id].attributes || [];

    const elemContent = $('#' + id + '-content');

    if(settings[id].narrowPanel) elemContent.addClass('narrow');

    insertGridRowDetailsDone(id);

    settings[id].load();

}
function insertGridRowDetailsDone(id) {}
function insertGridRowDetailsData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let requestor = 'item.js | insertGridRowDetailsData()';

    let params = { 
        link        : settings[id].linkGrid, 
        timestamp   : settings[id].timestamp,
        requestor   : requestor
    }

    let requests = [];

    if(settings[id].rows.length        === 0) requests.push($.get('/plm/grid'        , params));
    if(settings[id].permissions.length === 0) requests.push($.get('/plm/permissions' , params));
    if(settings[id].gridColumns.length === 0) requests.push($.get('/plm/grid-columns', { 
        link           : settings[id].linkGrid, 
        timestamp      : settings[id].timestamp,
        useCache       : settings[id].useCache,
        getValidations : settings[id].editable
    }));    

    if(settings[id].headerLabel == 'descriptor') requests.push($.get('/plm/details', { link : settings[id].linkGrid })); 

    Promise.all(requests).then(function(responses) {

        if(responses.length > 0) {
            if(stopPanelContentUpdate(responses[0], settings[id])) return;
        }

        let rows        = (settings[id].rows.length        > 0) ? settings[id].rows        : getResponseFromResponses(responses, '/plm/grid'        , settings[id].linkGrid).data;
        let permissions = (settings[id].permissions.length > 0) ? settings[id].permissions : getResponseFromResponses(responses, '/plm/permissions' , settings[id].linkGrid).data;
        let columns     = (settings[id].gridColumns.length > 0) ? settings[id].gridColumns : getResponseFromResponses(responses, '/plm/grid-columns', settings[id].linkGrid).data.fields;

        settings[id].rows        = rows;
        settings[id].permissions = permissions;
        settings[id].gridColumns  = columns;
        settings[id].columns     = [];
        settings[id].picklists   = [];

        if(settings[id].headerLabel == 'descriptor') settings[id].descriptor = getResponseFromResponses(responses, '/plm/details', settings[id].linkGrid).data.title;

        getFieldsPicklistsData(id, columns, function(picklistsData) {

            for(let field of columns) {
                field.preserve = false;
                if(!includePanelTableColumn(field.id, field.name, settings[id], settings[id].columns.length)) {
                    field.preserve = true;
                } else if(field.visibility === 'NEVER') {
                    field.preserve   = true;
                    field.visibility = 'ALWAYS';
                } else {
                    field.visible = true;
                }
                settings[id].columns.push(field);
            }
            
            let elemContent = $('#' + id + '-content');
            let elemFields  = $('<div></div>').appendTo(elemContent).addClass('section-fields');
            let rowData     = null;

            for(let row of settings[id].rows) {
                if(row.rowData[0].__self__ === settings[id].link) {
                    rowData = row.rowData;
                }
            }

            if(rowData !== null) {
                for(let column of settings[id].columns) {
                    insertDetailsField(column, rowData, elemFields, settings[id], false, false, false, picklistsData);
                }
            }
            
            finishPanelContentUpdate(id);
            insertGridRowDetailsDataDone(id);

        });

    });

}
function insertGridRowDetailsDataDone(id) {}



// Insert BOM tree with selected controls
function insertBOM(link , params, data) {

    if(isBlank(link)) return;
    if(isBlank(data)) data = {};

    const id = getPanelSettings('insertBOM', params, { link : link });
    
    genPanelElements(id);    

    $('#' + id).addClass('tree');
    
    if(settings[id].fieldsIn.length > 0) settings[id].hideTreeColumns = false;
    if(settings[id].fieldsEx.length > 0) settings[id].hideTreeColumns = false;
    if(settings[id].bomViewSelector    ) settings[id].hideTreeColumns = false;
    
    if(isTablet) settings[id].downloadFiles = false;

    // settings[id].hideChildren = params.hideChildren || [];
    // settings[id].hideItems    = params.hideItems    || [];

    settings[id].additionalRequests = params.additionalRequests || [];
    settings[id].isComponent        = params.isComponent        || false;

    settings[id].details     = data.details     || null;
    settings[id].sections    = data.sections    || [];
    settings[id].viewColumns = data.viewColumns || [];
    settings[id].picklists   = data.picklists   || [];
    settings[id].workspaces  = data.workspaces  || [];
    settings[id].workspaceId = link.split('/')[4];

    if(settings[id].hideTreeColumns) $('#' + id).addClass('tree-columns-hidden');

    settings[id].load = function() { changeBOMView(id); }

    if(settings[id].editStructure) {

        let elemToolbar = genPanelToolbar(id, 'actions');

        $('<div></div>').appendTo(elemToolbar)
            .addClass('button')
            .addClass('with-icon')
            .addClass('icon-create')
            .addClass('panel-action')
            .attr('id', id + '-action-add')
            .attr('title', 'Adds new item / row')
            .html(settings[id].addButtonLabel)
            .click(function() {
                if($(this).hasClass('disabled')) return;
                let elemParent = $('#' + id + '-tbody');
                let elemNewRow = genTreeRow(id, null, null, true);
                elemNewRow.appendTo(elemParent);
                treeUpdateNumbersAndLevels(id);
                treeScrollToBottom(id);
            });

        settings[id].dragable = true;
        settings[id].dropable = true;
        settings[id].editable = true;

        settings[id].saveActions = {
            create : {
                label       : 'Creating New Items',
                className   : 'pending-create',
                selector    : '',
                maxRequests : 2,
            },
            edit : {
                label       : 'Updating Existing Items',
                className   : 'pending-edit',
                selector    : '',
                maxRequests : 2,
            },
            remove : {
                label       : 'Removing Items',
                className   : 'pending-remove',
                selector    : '',
                maxRequests : 5,
            },
            link : {
                label       : 'Creating / Updating Links',
                className   : 'link',
                selector    : '',
                maxRequests : 5,
            }
        }

    }

    if(settings[id].editable) {

        genPanelActionButton(id, 'save', settings[id].saveButtonLabel, 'Save Changes', function() { 

            appendOverlay(false);
            treeSaveChanges(id, function() {
                $('#overlay').hide();
            });

        }).addClass('default').addClass('hidden');

    }

    if(settings[id].goThere) {

        $('<div></div>').appendTo(genPanelToolbar(id, 'controls'))
            .addClass('button')
            .addClass('icon')
            .addClass('icon-go-there')
            .addClass('xs')
            .addClass('single-select-action')
            .attr('title', 'Open this view for the selected item')
            .click(function() {
                clickBOMGoThere($(this));
            });

    }

    if(settings[id].downloadFiles) {

        let elemToolbar = genPanelToolbar(id, 'controls');

        $('<div></div>').prependTo(elemToolbar)
            .addClass('disabled')
            .addClass('button')
            .addClass('icon')
            .addClass('icon-download')
            .attr('title', 'Toggle panel enabling file downloads')
            .attr('id', id + '-download-files') 
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                if($(this).hasClass('disabled')) return;
                treeToggleDownloadPanelAndColumn(id);
            });

    }    

    genPanelToggleButtons(id, 
        function() {   expandAllNodes(id); }, 
        function() { collapseAllNodes(id); }
    );    

    if(!settings[id].isComponent) {

        if(isBlank(params.bomViewId)) {

            $('<select></select>').appendTo(genPanelToolbar(id, 'controls'))
                .addClass('bom-view-selector')
                .addClass('button')
                .attr('id', id + '-view-selector')
                .hide()
                .change(function() {
                    changeBOMView(id);
                });    

            getBOMViews(id);

        } else {
            
            settings[id].load = function() { openBOMView(id); }
            settings[id].viewId = params.bomViewId;
            settings[id].load();

        }

    } else {

        settings[id].load = function() { openBOMView(id); }
        settings[id].load();
        
    }

    insertBOMDone(id);

}
function insertBOMDone(id) {}
function getBOMViews(id) {

    let elemSelect = $('#' + id + '-view-selector');

    $.get('/plm/bom-views-and-fields', { link : settings[id].link, useCache : settings[id].useCache }, function(response) {

        settings[id].bomViews = [];

        sortArray(response.data, 'name');

        let bomViewMissing = !isBlank(settings[id].bomViewName);

        for(let bomView of response.data) {

            $('<option></option>').appendTo(elemSelect)
                .html(bomView.name)
                .attr('value', bomView.id);

            let view = {
                id      : bomView.id,
                name    : bomView.name,
                columns : [],
                urns    : {
                    partNumber  : '',
                    quantity    : '',
                    endItem     : '',
                    selectItems : ''
                }
            }

            let columnsCount = 1;

            for(let field of bomView.fields) {

                field.included = false;
                field.sortFieldsIncluded = bomView.fields.length + 1;

                if(includePanelTableColumn(field.fieldId, field.displayName, settings[id], columnsCount++)) {
                    if(field.displayName !== 'Descriptor') {
                        if(!settings[id].hideTreeColumns) {

                            field.included           = true;
                            field.sortFieldsIncluded = field.displayOrder;

                            if(settings[id].fieldsIn.length > 0) {
                                let fieldIndex = settings[id].fieldsIn.indexOf(field.displayName);
                                if(fieldIndex >= 0) {
                                    field.sortFieldsIncluded = fieldIndex + 1;
                                } else {
                                    field.sortFieldsIncluded = settings[id].fieldsIn.length + 1 + Number(field.displayOrder);
                                }
                            } 
                        }
                    } else { 
                        field.sortFieldsIncluded = 0; 
                    }
                }      

                if(field.included) view.columns.push(field);

            }

            sortArray(view.columns, 'sortFieldsIncluded', 'integer');
            settings[id].bomViews.push(view);

            const selectView = (isBlank(settings[id].bomViewName)) ? (settings[id].bomViews.length === 0) : (bomView.name === settings[id].bomViewName);

            // if(!isBlank(settings[id].bomViewName)) {
                // if(bomView.name === settings[id].bomViewName) {
                if(selectView) {
                    elemSelect.val(bomView.id);
                    settings[id].viewId = bomView.id;
                    settings[id].viewFields = bomView.fields;
                    settings[id].viewColumns = view.columns.slice();
                    bomViewMissing = false;
                }
                // }
            // } 

        }
        
        if(bomViewMissing) console.error('BOM view "' + settings[id].bomViewName + '" could not be found in workspace ' + settings[id].link.split('/')[4] + ' for panel "' + id + '". Using BOM View "' + settings[id].bomViewName + '" instead.');

        if(settings[id].bomViewSelector) elemSelect.show(); else elemSelect.hide();

        getBOMViewsDone(id);
        settings[id].load();

    });

}
function getBOMViewsDone(id) {}
function changeBOMView(id) {

    settings[id].viewId = $('#' +  id + '-view-selector').val();
    settings[id].picklists = [];

    openBOMView(id);

} 
function openBOMView(id) {

    settings[id].timestamp = startPanelContentUpdate(id);
    settings[id].indexEdge = 0;

    let elemBOM = $('#' + id);

    let params = {
        link            : settings[id].link,
        depth           : settings[id].depth,
        revisionBias    : settings[id].revisionBias,
        isComponent     : settings[id].isComponent,
        viewId          : settings[id].viewId,
        getBOMPartsList : true,
        useCache        : settings[id].useCache,
        sharedCache     : settings[id].sharedCache,
        requestor       : 'item.js | openBOMView()',
        timestamp       : settings[id].timestamp
    }

    let requests = [ $.get('/plm/bom', params) ];

    if(settings[id].details        === null) requests.push($.get('/plm/details'   , { link : params.link }));
    if(settings[id].workspaces.length === 0) requests.push($.get('/plm/workspaces', { useCache : settings[id].useCache }));
    if(settings[id].downloadFiles          ) requests.push($.get('/storage/folders', { path : 'downloads'     }));

    if(settings[id].editable) {
    
        if(settings[id].sections.length === 0) { requests.push($.get( '/plm/sections', { link : settings[id].link, useCache : settings[id].useCache })); }

        if(settings[id].picklists.length === 0) {
            for(let bomView of settings[id].bomViews) {
                if(bomView.id == settings[id].viewId) {
                    for(let field of bomView.columns) {
                        if(field.hasOwnProperty('lookups')) {
                            if(!settings[id].picklists.includes(field.lookups)) {
                                settings[id].picklists.push(field.lookups);
                                requests.push($.get( '/plm/picklist', { link : field.lookups, limit : 20, offset : 0 }));
                            }
                        }
                    }
                    break;
                }
            }
        }

    }

    let indexAdditional = requests.length;

    for(let request of settings[id].additionalRequests) requests.push(request);

    Promise.all(requests).then(function(responses) {

        printResponsesErrorMessagesToConsole(responses);

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        if(settings[id].useCache) {
            if(responses[0].fromCache) {
                insertCacheStatusIndicator();
                updateCacheStatusIndicator(id, '/plm/bom', params, responses[0].data, responses[0].timestamp);
            }
        }

        if(settings[id].details        === null) settings[id].details    = getResponseFromResponses(responses, '/plm/details'   ).data;
        if(settings[id].workspaces.length === 0) settings[id].workspaces = getResponseFromResponses(responses, '/plm/workspaces').data;
        if(settings[id].sections.length   === 0) settings[id].sections   = getResponseFromResponses(responses, '/plm/sections'  ).data;

        settings[id].descriptor      = settings[id].details.title;
        settings[id].version         = settings[id].details.version;
        settings[id].downloadFolders = getResponseFromResponses(responses, '/plm/storage/folders').folders;

        if(settings[id].details.hasOwnProperty('version')) {
            settings[id].descriptor = settings[id].details.title + ' ' + settings[id].details.version;
        }

        if(settings[id].picklists.length === 0) {
            for(let response of responses) {
                if(response.url.indexOf('/picklist?') === 0) {
                    settings[id].picklists.push(response)
                }
            }
        }      

        if(settings[id].hasOwnProperty('bomViews')) {
            for(let view of settings[id].bomViews) {
                if( settings[id].viewId == view.id) {
                    settings[id].columns              = view.columns;
                    settings[id].fieldURNPartNumber   = view.urns.partNumber;
                    settings[id].fieldURNLastModified = view.urns.lastModified;
                    settings[id].fieldURNQuantity     = view.urns.quantity;
                    settings[id].fieldURNSelectItems  = view.urns.selectItems;
                    break;
                }
            }
        }

        if(settings[id].columns.length === 0) {
            let columnsCount = 1;
            if(settings[id].hasOwnProperty('viewColumns')) {
                for(let field of settings[id].viewColumns) {
                    if(field.nane !== 'Descriptor') {
                        if(includePanelTableColumn(field.fieldId, field.displayName, settings[id], columnsCount++)) {
                            if(!settings[id].hideDetails) {
                                field.included = true;
                                field.sortFieldsIncluded = field.displayOrder;
                                if(settings[id].fieldsIn.length > 0) {
                                    let fieldIndex = settings[id].fieldsIn.indexOf(field.displayName);
                                    if(fieldIndex >= 0) {
                                        field.sortFieldsIncluded = fieldIndex + 1
                                    } else {
                                        field.sortFieldsIncluded = settings[id].fieldsIn.length + 1 + field.displayOrder;
                                    }
                                } 
                            }      
                        }
                    } else field.sortFieldsIncluded = 0;
                    settings[id].columns.push(field);
                }
                sortArray(settings[id].columns, 'sortFieldsIncluded', 'integer');
            }
        }       
        
        if(!isBlank(settings[id].selectItems.values)) {
            settings[id].selectItems.values = settings[id].selectItems.values.map(function(item) { 
                return item.toLowerCase(); 
            }); 
        }

        let elemContent = $('#' + id + '-content');
        let elemTable = $('<table></table>').appendTo(elemContent)
            .attr('id', id + '-table')
            .addClass('bom-table')
            .addClass('tree-table')
            .addClass('fixed-header');

        if(settings[id].treeSortByPartNumber) sortArray(responses[0].data.bomPartsList, 'path', 'string', 'ascending');

        setRevsionPropertyByField(id, responses[0].data.bomPartsList);

        genBOMHeaders(id, elemTable);    
        //TODO : alignment of genBOMRows and genTreeRows : genBOMRows replaced by genTreeRows
        genTreeRows(id, genTreeTBody(id, elemTable), responses[0].data.bomPartsList);
        genRefDesColumn(id, $('#' + id + '-thead'));
        genTreePath(id);
        enableTreeToggles(id);

        // insertNextBOMLevel(id, elemTBody, responses[0].data, responses[0].data.root, 1, '', selectedItems);

        if(settings[id].collapseContents) collapseAllNodes(id);

        if(!elemBOM.hasClass('no-bom-counters')) { $('#' + id + '-bom-counters').show(); }

        let dataAdditional  = [];      

        while (indexAdditional < responses.length) dataAdditional.push(responses[indexAdditional++]);

        let selectedItems = getSelectedItems(id, responses[0].data.bomPartsList);

        // if(selectedItems.length > 0) selectedItems = extendBOMPartsList(settings[id], selectedItems);

        let elemDownload = $('#' + id + '-download-files');

        if(elemDownload.length > 0) elemDownload.removeClass('disabled');

        $('#' + id + '-action-save'  ).show().removeClass('hidden').removeClass('disabled');

        settings[id].bomPartsList = responses[0].data.bomPartsList;

        openBOMViewDone(id, responses[0].data, selectedItems, dataAdditional, responses[0].data.bomPartsList);
        finishPanelContentUpdate(id, null, null, { bomPartsList : responses[0].data.bomPartsList, dataAdditional : dataAdditional });

    });

}
function openBOMViewDone(id, bom, selectedItems, dataAdditional, bomPartsList) {}
function setRevsionPropertyByField(id, bomPartsList) {

    if(bomPartsList.length < 1) return;

    if(settings[id].revisionFieldId == null) return;

    const index = bomPartsList[0].fields.findIndex(item => item.fieldId === settings[id].revisionFieldId);

    if(index < 0) return;

    for(let part of bomPartsList) {
        part.revision = part.fields[index].value;
    }

}
function genBOMHeaders(id, elemTable) {

    if(settings[id].hideTreeHeader) return null;

    let elemTHead = $('<thead></thead>').appendTo(elemTable).attr('id', id + '-thead').addClass('tree-thead').addClass('bom-thead');
    let elemTHRow = $('<tr></tr>').appendTo(elemTHead).attr('id', id + '-thead-row');

    if(settings[id].multiSelect) {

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

    $('<th></th>').appendTo(elemTHRow).html('').addClass('tree-color');
    let elemFirst = $('<th></th>').appendTo(elemTHRow).addClass('tree-first-col');

    // data attributes let panel controls like charts identify the columns
    if(!settings[id].hideDescriptor) elemFirst.html('Item').attr('data-id', 'descriptor').attr('data-title', 'Item').attr('data-type', 'string');

    if(settings[id].treeShowRestricted) $('<th></th>').appendTo(elemTHRow).html('').addClass('bom-column-locks');

    let index = 0;

    for(let column of settings[id].columns) {
        if(column.included) {
            if(!settings[id].hideDescriptor || (index > 0)) {
                $('<th></th>').appendTo(elemTHRow)
                    .html(column.displayName)
                    .attr('data-id', column.fieldId)
                    .attr('data-title', column.displayName)
                    .attr('data-type', getPanelColumnDataType(column))
                    .addClass('bom-column-' + column.fieldId.toLowerCase())
                    .addClass('tree-column-' + column.fieldId.toLowerCase());
            } else {
                elemFirst.html(column.displayName)
                    .attr('data-id', column.fieldId)
                    .attr('data-title', column.displayName)
                    .attr('data-type', getPanelColumnDataType(column))
                    .addClass('bom-column-' + column.fieldId.toLowerCase())
                    .addClass('tree-column-' + column.fieldId.toLowerCase());
            }
            index++;
        }
    }

    return elemTHead;

}
//TODO : alignment of genBOMRows and genTreeRows : genBOMRows and genBOMRowCells were removed here, see genTreeRows, genTreeRow and genTreeRowCells in utils.js
function getSelectedItems(id, bomPartsList) {

    if(isBlank(settings[id].selectItems)) return [];
    if(isBlank(settings[id].selectItems.values)) return [];

    let result            = [];
    let listSelectedItems = [];
    let fieldId           = settings[id].selectItems.fieldId;

    for(let index in settings[id].selectItems.values) settings[id].selectItems.values[index] = settings[id].selectItems.values[index].toLowerCase();

    for(let bomPart of bomPartsList) {

        let value = bomPart.details[fieldId];

        if(!isBlank(value)) {

            value = value.toLowerCase();

            if(settings[id].selectItems.values.includes(value)) {

                let selectedItem = JSON.parse(JSON.stringify(bomPart));
                const listIndex  = listSelectedItems.indexOf(bomPart.root);

                if(listIndex < 0) {
                    listSelectedItems.push(bomPart.root)
                    result.push(selectedItem);
                } else {
                    result[listIndex].totalQuantity += Number(selectedItem.totalQuantity);
                }
            }
        }

    }

    return result;

}
// function insertNextBOMLevel(id, elemTable, bom, parent, parentQuantity, numberPath, selectedItems) {

//     let result    = { hasChildren : false, hasRestricted : false};
//     let firstLeaf = true;

//     for(let i = settings[id].indexEdge; i < bom.edges.length; i++) {

//         let edge = bom.edges[i];

//         if(edge.parent === parent) {

//             if(i === settings[id].indexEdge + 1) settings[id].indexEdge = i;

//             let node = {}
                        
//             for(let bomNode of bom.nodes) {
//                 if(bomNode.item.urn === edge.child) {
//                     node = bomNode;
//                     break;
//                 }
//             }
            
//             node.quantity = getBOMEdgeValue(edge, settings[id].fieldURNQuantity, null, 0);
            
//             if((typeof node.restricted === 'undefined') || (node.restricted === false)) {

//                 node.restricted    = false;
//                 node.totalQuantity = node.quantity * parentQuantity;

//                 for(let field of node.fields) {

//                     if('context' in field) {
//                         node.restricted = true;
//                     }

//                     let fieldValue = (typeof field.value === 'object') ? field.value.title : field.value;

//                     switch(field.metaData.urn) {

//                         case settings[id].fieldURNPartNumber:
//                             node.partNumber = fieldValue;
//                             break;

//                         case settings[id].fieldURNEndItem:
//                             node.endItem = fieldValue;
//                             break;

//                         case settings[id].fieldURNSelectItems:
//                             node.selectItems = fieldValue;
//                             edge.selectItems = fieldValue;
//                             break;

//                     }

//                 }

//                 if(!isBlank(settings[id].fieldURNSelectItems)) {
//                     for(let fieldEdge of edge.fields) {
//                         if(fieldEdge.metaData.urn === settings[id].fieldURNSelectItems) {
//                             edge.selectItems = (typeof fieldEdge.value === 'object') ? fieldEdge.value.title : fieldEdge.value;
//                             node.selectItems = edge.selectItems;
//                         }
//                     }
//                 }

//             } else node.totalQuantity += node.quantity * parentQuantity;

//             if(node.restricted) {

//                 result.hasRestricted = true;

//             } else {

//                 result.hasChildren  = true;
//                 let urnEdgeChild    = edge.child;
//                 let isEndItem       = false;
//                 let workspace       = '';
//                 let workspaceLink   = node.item.link.split('/items/')[0];

//                 for(let ws of settings[id].workspaces.items) if(ws.link === workspaceLink) { workspace = ws.title; break; }

//                 if((settings[id].workspacesIn.length === 0) || ( settings[id].workspacesIn.includes(workspace))) {
//                     if((settings[id].workspacesEx.length === 0) || (!settings[id].workspacesEx.includes(workspace))) {

//                         let elemRow = $('<tr></tr>').appendTo(elemTable)
//                             .attr('data-number',         edge.itemNumber)
//                             .attr('data-number-path',    numberPath + edge.itemNumber)
//                             .attr('data-part-number',    node.partNumber)
//                             .attr('data-dmsId',          node.item.link.split('/')[6])
//                             .attr('data-link',           node.item.link)
//                             .attr('data-root-link',      node.rootItem.link)
//                             .attr('data-title',          node.item.title)
//                             .attr('data-edgeId',         edge.edgeId)
//                             .attr('data-level',          edge.depth)
//                             .attr('data-quantity',       node.quantity)
//                             .attr('data-total-quantity', node.totalQuantity)
//                             .attr('data-urn',            edge.child)
//                             .attr('data-edge-Link',      edge.edgeLink)
//                             .addClass('level-' + edge.depth)
//                             .addClass('bom-item')
//                             .addClass('tree-item')
//                             .addClass('content-item')
//                             .click(function (e) {
//                                 clickContentItem(e, $(this));
//                             }).dblclick(function(e) {
//                                 e.preventDefault();
//                                 e.stopPropagation();
//                                 if(!isBlank(settings[id].onDblClickItem)) settings[id].onDblClickItem($(this));
//                                 else if(settings[id].openOnDblClick) openItemByLink($(this).attr('data-link'));
//                             });

//                         if(settings[id].editable && settings[id].multiSelect) {

//                             $('<td></td>').appendTo(elemRow)
//                                 .html('<div class="icon icon-check-box xxs"></div>')
//                                 .addClass('content-item-check-box')
//                                 .click(function(e) {
//                                     clickContentItemCheckbox(e, $(this));
//                                 });
                    
//                         }                            

//                         let elemColor = $('<td></td>').appendTo(elemRow).addClass('tree-color');
//                         let elemFirst = $('<td></td>').appendTo(elemRow).addClass('tree-first-col');

//                         if(!settings[id].hideDescriptor) {
//                             $('<span></span>').appendTo(elemFirst)
//                                 .addClass('bom-descriptor')
//                                 .html(node.item.title);
//                         }

//                         let elemCellLocks = $('<td></td>')
//                             .addClass('tree-icon')
//                             .addClass('bom-column-locks');

//                         elemRow.find('.field-editable').each(function() {
                        
//                             let elemInput = $(this).children().first();

//                             // elemInput.click   (function(e) { $(this).select(); });
//                             elemInput.dblclick(function(e) { e.stopPropagation(); });
//                             elemInput.change  (function(e) { console.log('1'); updatePanelCalculations(id); });

//                         });

//                         genBOMRowCellsOld(id, elemRow, elemFirst, bom, edge);



//                         // let index = 0;

//                         // for(let column of settings[id].columns) {

//                         //     if(column.included) {


//                         //         genTreeCell();

//                         //         let value    = '';
//                         //         let elemCell = $('<td></td>');

//                         //         console.log(column);
                                
//                         //         if(!settings[id].hideDescriptor || (index > 0)) {
//                         //             elemCell.appendTo(elemRow);
//                         //         } else {
//                         //             elemCell = $('<span></span>').appendTo(elemFirst).addClass('bom-descriptor');
//                         //         }

//                         //         if(settings[id].editable) {

//                         //             insertField(settings[id], elemCell, column, bom.nodes, [], false, false);

//                         //         } else {

//                         //             if(column.fieldTab === 'STANDARD_BOM') value = getBOMEdgeValue(edge, column.__self__.urn, null, '');
//                         //             else value = getBOMCellValue(edge.child, column.__self__.urn, bom.nodes, 'title');

//                         //             elemCell.html(value)
//                         //                 .addClass('bom-column-'  + column.fieldId.toLowerCase())
//                         //                 .addClass('tree-column-' + column.fieldId.toLowerCase());

//                         //         }

//                         //         index++;

//                         //     }

//                         // }

//                         if(!isBlank(settings[id].selectItems.values)) {
//                             if(!isBlank(edge.selectItems)) {
//                                 if(settings[id].selectItems.values.indexOf(edge.selectItems.toLowerCase()) > -1) {

//                                     let selectItem = true;

//                                     if(settings[id].selectUnique) {
//                                         for(let selectedItem of selectedItems) {
//                                             if(selectedItem.node.item.link === node.item.link) {
//                                                 selectItem = false;
//                                                 break;
//                                             }
//                                         }
//                                     }

//                                     if(selectItem) {
//                                         selectedItems.push({
//                                             'node' : node,
//                                             'edge' : edge
//                                         })
//                                     }

//                                 }
//                             }

//                         }

//                         if(!isBlank(settings[id].fieldURNEndItem)) {
//                             isEndItem = (settings[id].endItemValue.toString().toLowerCase() === node.endItem.toString().toLowerCase());
//                         }

//                         let itemBOM = (isEndItem) ? { hasChildren : false, hasRestricted : false } : insertNextBOMLevel(id, elemTable, bom, urnEdgeChild, node.quantity * parentQuantity, numberPath + edge.itemNumber + '.', selectedItems);

//                         if(!itemBOM.hasChildren) {

//                             elemRow.addClass('leaf');
//                             if(firstLeaf) elemRow.addClass('first-leaf');
//                             firstLeaf = false;

//                         } else {

//                             $('<span></span>').prependTo(elemFirst)
//                                 .addClass('tree-nav')
//                                 .addClass('icon')

//                             elemRow.addClass('node');

//                         }

//                         if(itemBOM.hasRestricted) {
//                             if(settings[id].treeShowRestricted) {
//                                 $('<span></span>').appendTo(elemCellLocks)
//                                     .addClass('bom-restricted')
//                                     .addClass('icon')
//                                     .addClass('icon-lock')
//                                     .addClass('filled')
//                                     .attr('title', 'You do not have access to all items in this BOM');
//                             }
//                         }
//                     }
//                 }
//             }
//         }
//     }

//     return result;

// }
// function genBOMRowCellsOld(id, elemRow, elemFirst, bom, edge) {

//     let index = 0;

//     for(let column of settings[id].columns) {

//         if(column.included) {

//             let value      = '';
//             let elemCell   = $('<td></td>');
//             let isEditable = false;

//             if(column.hasOwnProperty('editability')) {
//                 if(column.editability === 'ALWAYS') {
//                     isEditable = true;
//                 }
//             }

//             if(!settings[id].hideDescriptor || (index > 0)) {
//                     elemCell.appendTo(elemRow);
//             } else {
//                 elemCell = $('<span></span>').appendTo(elemFirst).addClass('bom-descriptor');
//             }

//             if(settings[id].editable && isEditable) {

//                 column.id = column.fieldId;
//                 let data = [{ id : column.fieldId, value : getBOMCellValue(edge.child, column.__self__.urn, bom.nodes, 'title')}];
//                 insertField(settings[id], elemCell, column, data, settings[id].picklistData, false, false);

//             } else {

//                 if(column.fieldTab === 'STANDARD_BOM') value = getBOMEdgeValue(edge, column.__self__.urn, null, '');
//                 else value = getBOMCellValue(edge.child, column.__self__.urn, bom.nodes, 'title');

//                 elemCell.html(value)
//                     .addClass('bom-column-'  + column.fieldId.toLowerCase())
//                     .addClass('tree-column-' + column.fieldId.toLowerCase());

//             }

//             index++;

//         }

//     }

// }
function clickBOMGoThere(elemClicked) {

    let elemBOM   = elemClicked.closest('.bom');
    let elemItem  = elemBOM.find('.bom-item.selected').first();

    if(elemItem.length > 0) {
        
        let link        = elemItem.attr('data-link').split('/');
        let location    = document.location.href.split('?');
        let params      = (location.length > 1) ? location[1].split('&') : [];
        let url         = location[0] + '?';
        let appendDMSID = true;
        let appendWSID  = true;

        for(param of params) {
            if(param.toLowerCase().indexOf('dmsid=') === 0) {
                url += '&dmsId=' + link[6];
                appendDMSID = false;
            } else if(param.toLowerCase().indexOf('wsid=') === 0) {
                url += '&wsId=' + link[4];
                appendWSID = false;
            } else url += '&' + param;
        }

        if(appendWSID) url += '&wsId=' + link[4];
        if(appendDMSID) url += '&dmsId=' + link[6];

        document.location.href = url;

    } 

}
function getBOMItemByEdgeId(id, edgeId) {

    let elemTop = $('#' + id);
    let result  = null;

    elemTop.find('tr.content-item').each(function() {
        let bomEdgeId = $(this).attr('data-edgeid');
        if(!isBlank(bomEdgeId)) {
            if(bomEdgeId == edgeId) {
                result = $(this);
                return false;
            }
        }
    });

    return result;

}
function bomDisplayItem(elemItem) {

    let level = Number(elemItem.attr('data-level'));
    let panel = elemItem.closest('.panel-top');
    let id    = panel.attr('id');

    expandBOMParents(level - 1, elemItem);
    
    let elemBOM = elemItem.closest('.panel-content');
    let top     = elemItem.position().top - (elemBOM.innerHeight() / 2);
    
    elemBOM.animate({ scrollTop: top }, 500);

    if(settings[id].treePath) treeUpdatePath(elemItem);

}
function bomDisplayItemByPartNumber(number, select, deselect) {

    if(isBlank(number  )) return;
    if(isBlank(select  )) select   = true;
    if(isBlank(deselect)) deselect = true;

    let proceed = true;

    let result = {
        elements : [],
        links    : []
    }

    $('.bom-item').each(function() {
        if(number === $(this).attr('data-part-number')) {
            result.links.push($(this).attr('data-link'));
            result.elements.push($(this));
            if(select) $(this).addClass('selected');
            if(proceed) bomDisplayItem($(this));
            proceed = false;
        } else {
            if(deselect) $(this).removeClass('selected');
        }
    });

    return result;

}
function bomDisplayItemByPath(path, select, deselect) {

    if(isBlank(select  )) select   = true;
    if(isBlank(deselect)) deselect = true;

    let split    = path.split('|');
    let result   = {
        elements : [],
        links    : []
    }

    if(deselect) $('.bom-item').removeClass('selected');

    $('.bom-item.level-1').each(function() {

        let partNumber = $(this).attr('data-part-number');

        if(partNumber === split[1]) {
            getBOMPathElements(split, 1, result, $(this), select, deselect);
        }

    });    

    return result;

}
function getBOMPathElements(path, index, result, elemItem, select, deselect) {

    result.elements.push(elemItem);
    result.links.push(elemItem.attr('data-link'));

    if(index === (path.length - 1)) {

        if(select) elemItem.addClass('selected');
        bomDisplayItem(elemItem);

    } else {
        
        let children = treeGetItemChildren(elemItem, true);

        for(let child of children) {

            let partNumber = child.attr('data-part-number');

            if(partNumber === path[index + 1]) {
                getBOMPathElements(path, index + 1, result, child, select, deselect);
            }

        }
    }

}
function expandBOMParents(level, elem) {

    elem.prevAll('.bom-item.node').each(function() {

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



// Insert selected BOM items in flat list
function insertBOMPartsList(link, params) {

    if(isBlank(link)) return;

    const id = getPanelSettings('insertBOMPartsList', params, { link : link });
    
    settings[id].bomPartsList = [];

    genPanelElements(id);   
    
    $('<select></select>').appendTo(genPanelToolbar(id, 'controls'))
        .addClass('bom-view-selector')
        .addClass('button')
        .attr('id', id + '-view-selector')
        .change(function() {
            settings[id].load();
        });  

    insertBOMPartsListDone(id);
    getBOMViews(id);

}
function insertBOMPartsListDone(id) {}
function insertBOMPartsListData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);
    settings[id].viewId    = $('#' +  id + '-view-selector').val();

    let params = {
        link            : settings[id].link,
        depth           : settings[id].depth,
        revisionBias    : settings[id].revisionBias,
        viewId          : settings[id].viewId,
        timestamp       : settings[id].timestamp,
        getBOMPartsList : true
    }

    $.get('/plm/bom', params, function(response) {

        if(stopPanelContentUpdate(response, settings[id])) return;

        if(settings[id].hasOwnProperty('bomViews')) {
            for(let view of settings[id].bomViews) {
                if( settings[id].viewId == view.id) {
                    settings[id].columns = view.columns;
                    break;
                }
            }
        }

        // settings[id].columns.push({
        //     fieldId : 'PARENT',
        //     displayName : 'Location'
        // })

        // let parts = getBOMPartsList(settings[id], response.data);
        let parts  = response.data.bomPartsList;
        let items  = [];
        let parent = '';

        // for(let part of parts) {

        //          if(part.level === 1) parent = part.details.TITLE || '';
        //     else if(part.level === 2) part.details.PARENT = parent;
        
        
        // }

        for(let part of parts) {

            if((!settings[id].hideParentNodes) || (!part.hasChildren)) {

                settings[id].bomPartsList.push(part);

                let contentItem = genPanelContentItem(settings[id], {
                    link  : part.link,
                    title : part.title
                });

                for(let field of part.fields) {

                    if(field.fieldId === common.workspaces.items.fieldIdNumber) contentItem.partNumber = field.value;
                    if(field.fieldId === settings[id].tileImageFieldId) contentItem.imageId    = field.value;
                    if(field.fieldId === settings[id].tileTitle       ) contentItem.title      = field.value;
                    if(field.fieldId === settings[id].tileSubtitle    ) contentItem.subtitle   = field.value;
                    if(field.fieldId === settings[id].groupBy         ) contentItem.group      = field.value;
                    if(field.fieldId === 'DESCRIPTOR'                 ) contentItem.descriptor = field.value;
                    if(field.fieldId === 'WF_CURRENT_STATE'           ) contentItem.status     = field.value;
                
                    for(let tileDetail of contentItem.details) {
                        if(field.fieldId === tileDetail.fieldId) {
                            tileDetail.value = field.fieldData.value;
                        }
                    }
                    for(let column of settings[id].columns) {

                        if(field.fieldId === column.fieldId) {
                        
                            let value = field.value;
                        
                            contentItem.data.push({
                                fieldId : column.fieldId,
                                value   : value
                            });

                        }

                    }

               

                }

                            // contentItem.data.push({
                            //     fieldId : 'PARENT',
                            //     value   : part.details.PARENT
                            // });                     

                items.push(contentItem);
            }

        }

        //settings[id].bomPartsList = parts;

        insertBOMPartsListDataDone(id, response);
        finishPanelContentUpdate(id, items);

    });

}
function insertBOMPartsListDataDone(id, response) {}



// Insert Flat BOM with selected controls
function insertFlatBOM(link , params) {

    if(isBlank(link)) return;

    const id = getPanelSettings('insertFlatBOM', params, { link : link });
    
    genPanelElements(id);      

    let elemToolbar = genPanelToolbar(id, 'controls');

    $('<select></select>').appendTo(elemToolbar)
        .addClass('flat-bom-view-selector')
        .addClass('button')
        .attr('id', id + '-view-selector')
        .hide()
        .change(function() {
            insertFlatBOMData(id);
        });

    if(settings[id].editable) {

        let elemToolbar = genPanelToolbar(id, 'controls');

        $('<div></div>').prependTo(elemToolbar)
            .addClass('button')
            .addClass('default')
            .attr('id', id + '-save')
            .html('Save')
            .hide()
            .click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                savePanelTableChanges(id);
            });

    }

    insertFlatBOMDone(id);        
    getBOMViews(id);

}
function insertFlatBOMDone(id) {}
function insertFlatBOMData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);
    settings[id].viewId    = $('#' +  id + '-view-selector').val();

    let params = {
        link          : settings[id].link,
        depth         : settings[id].depth,
        revisionBias  : settings[id].revisionBias,
        viewId        : settings[id].viewId,
        timestamp     : settings[id].timestamp
    }

    for(let view of settings[id].bomViews) {
        if(params.viewId == view.id) {
            settings[id].columns             = view.columns;
            settings[id].fieldURNPartNumber  = view.urns.partNumber;
            settings[id].fieldURNQuantity    = view.urns.quantity;
            settings[id].fieldURNEndItem     = view.urns.endItem;
            settings[id].fieldURNSelectItems = view.urns.selectItems;
            break;
        }
    }

    sortArray(settings[id].columns, 'displayOrder', 'integer');

    let requests = [
        $.get('/plm/bom-flat', params),
        $.get('/plm/workspaces', { useCache : true})
    ];

    for(let field of settings[id].columns) {
        // if(field.fieldId === common.workspaces.items.fieldIdNumber) fieldURNPartNumber = field.__self__.urn;
        if(settings[id].editable) {
            if(field.visibility !== 'NEVER') {
                if(field.editability !== 'NEVER') {
                    if(field.type.title === 'Single Selection') {
                        field.picklist = field.lookups;
                        let add = true
                        for(let picklist of cachePicklists) {
                            if(picklist.link === field.lookups) {
                                add = false;
                                continue;
                            }
                        }
                        if(add) requests.push($.get( '/plm/picklist', { 'link' : field.lookups, 'limit' : 100, 'offset' : 0 }));
                    }
                }
            }
        }
    }

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        let columns = [];
        let items   = [];
        let bom     = responses[0].data;

        for(let view of settings[id].bomViews) {
            if(settings[id].viewId == view.id) {
                columns = view.columns;
                break;
            }
        }
    
        for(let column of columns) {
            if(includePanelTableColumn(column.fieldId, column.displayName, settings[id], settings[id].columns.length)) {
                settings[id].columns.push(column);
            }
        }

        for(let item of bom) {

            let workspace     = '';
            let workspaceLink = item.item.link.split('/items/')[0];

            for(let ws of responses[1].data.items) {
                if(ws.link === workspaceLink) { workspace = ws.title; break; }
            }

            if((settings[id].workspacesIn.length === 0) || ( settings[id].workspacesIn.includes(workspace))) {
                if((settings[id].workspacesEx.length === 0) || (!settings[id].workspacesEx.includes(workspace))) {

                    let contentItem = genPanelContentItem(settings[id], {
                        link       : item.item.link,
                        title      : item.item.title,
                        quantity   : item.totalQuantity,
                        partNumber : getFlatBOMNodeValue(item, settings[id].fieldURNPartNumber)
                    });

                    for(let column of settings[id].columns) {

                        let value = '';

                        for(let field of item.occurrences[0].fields) {
                            if(field.metaData.link === column.__self__.link) {
                                value = field.value;
                                break;
                            }
                        }

                        contentItem.data.push({
                            fieldId : column.fieldId,
                            value   : value
                        });

                    }

                    // for(let field of item.data) {
                    //     if(field.fieldId === common.workspaces.items.fieldIdNumber) {
                    //         contentItem.partNumber = field.value;
                    //         break;
                    //     }

                    // }

                    items.push(contentItem);

                }
            }

        }

        finishPanelContentUpdate(id, items);
        insertFlatBOMDataDone(id, responses);

    });

}
function insertFlatBOMDataDone(id, data) {}



// Insert Where Used immediate parents
// function insertParents(link, id, icon, enableExpand) {

//     if(isBlank(link         )) return;
//     if(isBlank(id           ))           id = 'parents';
//     if(isBlank(icon         ))         icon = 'account_tree';
//     if(isBlank(enableExpand )) enableExpand = false;

//     let timestamp = new Date().getTime();

//     let elemList = $('#' + id + '-list');
//         elemList.attr('data-timestamp', timestamp);
//         elemList.html('');

//     let elemProcessing = $('#' + id + '-processing')
//         elemProcessing.show();

//     let params = {
//         'link'      : link,
//         'depth'     : 1,
//         'timestamp' : timestamp
//     }

//     $.get('/plm/where-used', params, function(response) {

//         if(response.params.timestamp === $('#' + id + '-list').attr('data-timestamp')) {
//             if(response.params.link === link) {
        
//                 elemProcessing.hide();

//                 for(let edge of response.data.edges) {

//                     let urnParent = edge.child;
//                     let quantity  =  0;

//                     for(let node of response.data.nodes) {

//                         console.log(urnParent);
//                         console.log(node.item.urn);

//                         if(urnParent === node.item.urn){ 

//                             console.log('hier');

//                             for(field of node.fields) {
//                                 if(field.title === 'QUANTITY') quantity = field.value;
//                             }

//                             let elemTile = genTile(node.item.link, '', '', icon, node.item.title, 'Quantity: ' + quantity);
//                                 elemTile.appendTo(elemList);
//                                 elemTile.addClass('parent');
//                                 elemTile.click(function(e) {
//                                     e.preventDefault();
//                                     e.stopPropagation();
//                                     clickParentItem($(this));
//                                 });

//                             if(enableExpand) {

//                                 let elemToggle = $('<div></div>');
//                                     elemToggle.addClass('icon');
//                                     elemToggle.addClass('icon-expand');
//                                     elemToggle.addClass('tile-toggle');
//                                     elemToggle.prependTo(elemTile);
//                                     elemToggle.click(function(e) {
//                                         e.preventDefault();
//                                         e.stopPropagation();
//                                         clickParentItemToggle(id, $(this));
//                                     });
                                    
//                             }

//                         }
//                     }
//                 }

//                 if(response.data.totalCount === 0) {
//                     $('<div>No parents found</div>').appendTo(elemList)
//                         .css('margin', 'auto');
//                 }

//                 insertParentsDone(id);

//             }     
//         }

//     });
    
// }
// function insertParentsDone(id) {}
// function clickParentItem(elemClicked) { openItemByLink(elemClicked.attr('data-link')); }
// function clickParentItemToggle(id, elemClicked) { 

//     let elemParent = elemClicked.closest('.tile');
//         elemParent.toggleClass('expanded');

//     if(elemParent.hasClass('expanded')) {

//         if(elemParent.nextUntil('.parent').length === 0) {
        
//         let linkParent  = elemParent.attr('data-link');
//         let idBOM       = 'bom-' + linkParent.split('/')[6];
//         let elemBOM     = $('<div></div>');
        
//         elemBOM.attr('id', idBOM);
//         elemBOM.addClass('child');
//         elemBOM.insertAfter(elemParent);
        
//         insertBOM(linkParent, {
//             'id'        : idBOM,
//             'title'     : '',
//             'toggles'   : true,
//             'search'    : true
//         });

//         } else {
//             elemParent.nextUntil('.parent').show();
//         }

//     } else {
        
//         elemParent.nextUntil('.parent').hide();

//     }

// }


// Insert BOM Cache Roots
function insertBOMCacheRoots(link, params) {

    if(isBlank(link)) return;

    const id = getPanelSettings('insertBOMCacheRoots', params, { link : link });
    
    genPanelElements(id);     
    insertBOMCacheRootsDone(id);

    settings[id].load();

}
function insertBOMCacheRootsData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let params = {
        link      : settings[id].link,
        timestamp : settings[id].timestamp
    }

    let requests = [
        $.get('/bom-cache/where-used', params),
        $.get('/plm/workspaces', { useCache : true } )
    ]

    Promise.all(requests).then(function(responses) {

        console.log(responses);

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        let items           = [];
        let listWorkspaces  = [];
        let listLifecycles  = [];
        let columns         = [
            { displayName : 'Item',      fieldId : 'item'      },
            { displayName : 'Lifecycle', fieldId : 'lifecycle' },
            { displayName : 'Quantity',  fieldId : 'quantity'  },
            { displayName : 'Hierarchy', fieldId : 'hierarchy' }
        ]


        for(let column of columns) {
            if(includePanelTableColumn(column.fieldId, column.displayName, settings[id], settings[id].columns.length)) {
                settings[id].columns.push(column);
            }
        }

        for(let item of responses[0].data) {

            let workspace     = '';
            let linkWorkspace = item.link.split('/items/')[0];

            for(let ws of responses[1].data.items) {
                if(linkWorkspace === ws.link) {
                    workspace = ws.title;
                    break;
                }
            }

            if((settings[id].workspacesIn.length === 0) || ( settings[id].workspacesIn.includes(workspace))) {
                if((settings[id].workspacesEx.length === 0) || (!settings[id].workspacesEx.includes(workspace))) {

                    let lifecycle   = '';
                    // let quantity    = '';

                    // for(let field of node.fields) {
                    //             if(field.title === 'QUANTITY' ) quantity  = field.value;
                    //     else if(field.title === 'LIFECYCLE') lifecycle = field.value;
                    // }

                    // let path = [];

                    if(!listWorkspaces.includes(workspace)) listWorkspaces.push(workspace);
                    if(!listLifecycles.includes(lifecycle)) listLifecycles.push(lifecycle);
                    
                    // getRootChildren(path, responses[0].data.edges, responses[0].data.nodes, node.item.urn, 1);

                    let contentItem = genPanelContentItem(settings[id], {
                        link        : item.link,
                        title       : item.title,
                        subtitle    : workspace,
                    });

                    // contentItem.path = path;

                    contentItem.data = [
                        { fieldId : 'item'       , value : item.title },
                        // { fieldId : 'lifecycle'  , value : lifecycle       },
                        // { fieldId : 'quantity'   , value : quantity        },
                        { fieldId : 'hierarchy'  , value : ''              }
                    ];
        
                    contentItem.filters = [
                        { key : 'lifecycle', value : lifecycle },
                        { key : 'workspace', value : workspace }
                    ];                                

                    items.push(contentItem);

                }
            }

        }

        sortArray(listLifecycles, 0);
        sortArray(listWorkspaces, 0);
        setPanelFilterOptions(id, 'lifecycle', listLifecycles);
        setPanelFilterOptions(id, 'workspace', listWorkspaces);
        finishPanelContentUpdate(id, items);
        insertRootParentsDataDone(id, responses[0].data);
           
    });
    
}
function getRootChildren(path, edges, nodes, parent, level) {

    for(let edge of edges) {

        if(parent === edge.child) {

            for(let node of nodes) {
                if(parent === node.item.urn) {
                    path.push({
                        level : level,
                        link : node.item.link,
                        title : node.item.title
                    });
                }
            }

            getRootChildren(path, edges, nodes, edge.parent, level + 1);

        }

    }

}
function insertBOMCacheRootsDone(id) {}
function insertBOMCacheRootsDataDone(id, data) {}



// Insert Where Used root items
function insertRootParents(link, params) {

    if(isBlank(link)) return;

    const id = getPanelSettings('insertRootParents', params, { link : link });
    
    genPanelElements(id);     
    insertRootParentsDone(id);

    settings[id].load();

}
function insertRootParentsData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let params = {
        link        : settings[id].link,
        depth       : settings[id].depth,
        timestamp   : settings[id].timestamp
    }

    let requests = [
        $.get('/plm/where-used', params),
        $.get('/plm/workspaces', { useCache : true } )
    ]

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        let items           = [];
        let listWorkspaces  = [];
        let listLifecycles  = [];
        let columns         = [
            { displayName : 'Item',      fieldId : 'item'      },
            { displayName : 'Lifecycle', fieldId : 'lifecycle' },
            { displayName : 'Quantity',  fieldId : 'quantity'  },
            { displayName : 'Hierarchy', fieldId : 'hierarchy' }
        ]


        for(let column of columns) {
            if(includePanelTableColumn(column.fieldId, column.displayName, settings[id], settings[id].columns.length)) {
                settings[id].columns.push(column);
            }
        }

        for(let edge of responses[0].data.edges) {

            if(!edge.hasOwnProperty('edgeLink')) {

                for(let node of responses[0].data.nodes) {

                    if(edge.child === node.item.urn) {

                        let workspace   = '';
                        let linkWorkspace = node.item.link.split('/items/')[0];

                        for(let ws of responses[1].data.items) {
                            if(linkWorkspace === ws.link) {
                                workspace = ws.title;
                                break;
                            }
                        }

                        if((settings[id].workspacesIn.length === 0) || ( settings[id].workspacesIn.includes(workspace))) {
                            if((settings[id].workspacesEx.length === 0) || (!settings[id].workspacesEx.includes(workspace))) {

                                let lifecycle   = '';
                                let quantity    = '';

                                for(let field of node.fields) {
                                         if(field.title === 'QUANTITY' ) quantity  = field.value;
                                    else if(field.title === 'LIFECYCLE') lifecycle = field.value;
                                }

                                let path = [];

                                if(!listWorkspaces.includes(workspace)) listWorkspaces.push(workspace);
                                if(!listLifecycles.includes(lifecycle)) listLifecycles.push(lifecycle);
                                
                                getRootChildren(path, responses[0].data.edges, responses[0].data.nodes, node.item.urn, 1);

                                let contentItem = genPanelContentItem(settings[id], {
                                    link        : node.item.link,
                                    title       : node.item.title,
                                    subtitle    : workspace,
                                });

                                contentItem.path = path;

                                contentItem.data = [
                                    { fieldId : 'item'       , value : node.item.title },
                                    { fieldId : 'lifecycle'  , value : lifecycle       },
                                    { fieldId : 'quantity'   , value : quantity        },
                                    { fieldId : 'hierarchy'  , value : ''              }
                                ];
                    
                                contentItem.filters = [
                                    { key : 'lifecycle', value : lifecycle },
                                    { key : 'workspace', value : workspace }
                                ];                                

                                items.push(contentItem);

                            }
                        }

                    }
                }
            }
        }

        if(settings[id].layout.toLowerCase() === 'table') {
            genTable(id, items);
            $('#' + id + '-tbody').children().each(function() {
                
                let elemCell = $(this).children().last();
                let link     = $(this).attr('data-link');
            
                for(let item of items) {

                    if(item.link === link) {

                        for(let step of item.path) {

                            let elemParent     = $('<div></div>').appendTo(elemCell)
                                .addClass('roots-parent')
                                .addClass('content-item')
                                .attr('data-link', item.link)
                                .attr('data-part-number', item.title.split(' - ')[0])
                                .attr('data-title', item.title);

                            let elemParentPath = $('<div></div>').appendTo(elemParent).addClass('roots-parent-path');

                            for(let i = step.level - 1; i > 0; i--) { elemParentPath.append('<div class="path-icon icon icon-east"></div>'); }

                            $('<div></div>').appendTo(elemParentPath)
                                .addClass('path-child')
                                .html(step.title);

                        }

                        break;

                    }

                }

            });
        } else {
            genTiles(id, items); 
        }

        setPanelFilterOptions(id, 'lifecycle', listLifecycles);
        setPanelFilterOptions(id, 'workspace', listWorkspaces);
        finishPanelContentUpdate(id);
        insertRootParentsDataDone(id, responses[0].data);
           
    });
    
}
function getRootChildren(path, edges, nodes, parent, level) {

    for(let edge of edges) {

        if(parent === edge.child) {

            for(let node of nodes) {
                if(parent === node.item.urn) {
                    path.push({
                        level : level,
                        link : node.item.link,
                        title : node.item.title
                    });
                }
            }

            getRootChildren(path, edges, nodes, edge.parent, level + 1);

        }

    }

}
function insertRootParentsDone(id) {}
function insertRootParentsDataDone(id, data) {}



// Insert Where Used direct parents
function insertParents(link, params) {

    if(isBlank(link)) return;

    const id = getPanelSettings('insertParents', params, { link : link });
    
    genPanelElements(id);     

    settings[id].tileToggle               = settings[id].displayParentsBOM;
    settings[id].afterParentBOMCompletion = params.afterParentBOMCompletion || function(id) {};

    insertParentsDone(id);    
    settings[id].load();

}
function insertParentsData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let params = {
        link        : settings[id].link,
        limit       : 1,
        timestamp   : settings[id].timestamp
    }

    let requests = [
        $.get('/plm/where-used', params),
        $.get('/plm/workspaces'   , { useCache : true } )
    ]

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        let items           = [];
        let listWorkspaces  = [];
        let listLifecycles  = [];
        let columns         = [
            { displayName : 'Item',      fieldId : 'item'      },
            { displayName : 'Lifecycle', fieldId : 'lifecycle' },
            { displayName : 'Workspace', fieldId : 'workspace' }
        ]

        for(let column of columns) {
            if(includePanelTableColumn(column.fieldId, column.displayName, settings[id], settings[id].columns.length)) {
                settings[id].columns.push(column);
            }
        }

        for(let parent of responses[0].data.edges) {

            for(let node of responses[0].data.nodes) {

                if(parent.child === node.item.urn){ 

                    let workspace     = '';
                    let lifecycle     = '';
                    let linkWorkspace = node.item.link.split('/items/')[0];

                    for(let ws of responses[1].data.items) {
                        if(linkWorkspace === ws.link) {
                            workspace = ws.title;
                            break;
                        }
                    }

                    if((settings[id].workspacesIn.length === 0) || ( settings[id].workspacesIn.includes(workspace))) {
                        if((settings[id].workspacesEx.length === 0) || (!settings[id].workspacesEx.includes(workspace))) {

                            for(let field of node.fields) {
                                if(field.title === 'LIFECYCLE') lifecycle = field.value;
                            }

                            if(!listWorkspaces.includes(workspace)) listWorkspaces.push(workspace);
                            if(!listLifecycles.includes(lifecycle)) listLifecycles.push(lifecycle);

                            let contentItem = genPanelContentItem(settings[id], {
                                link        : node.item.link,
                                title       : node.item.title,
                                subtitle    : lifecycle,
                            });

                            contentItem.data = [
                                { fieldId : 'item'       , value : node.item.title },
                                { fieldId : 'lifecycle'  , value : lifecycle },
                                { fieldId : 'workspace'  , value : workspace }
                            ];

                            contentItem.filters = [
                                { key : 'lifecycle', value : lifecycle },
                                { key : 'workspace', value : workspace }
                            ];

                            items.push(contentItem);

                        }
                    }
                }
            }
                
        }

        if(settings[id].layout.toLowerCase() === 'table') {
            genTable(id, items);
        } else {
            genTiles(id, items);   
            addTilesListChevrons(id, function(elemClicked) { insertParentBOM(id, elemClicked); });
        }

        sortArray(listLifecycles, 0);
        sortArray(listWorkspaces, 0);

        setPanelFilterOptions(id, 'lifecycle', listLifecycles);
        setPanelFilterOptions(id, 'workspace', listWorkspaces);
        finishPanelContentUpdate(id);
        insertParentsDataDone(id, responses[0].data);
        
    });

}
function insertParentBOM(id, elemClicked) {

    let elemParent = elemClicked.closest('.content-item');
    let linkParent = elemParent.attr('data-link');

    if(elemClicked.hasClass('icon-collapse')) {

        let idBOM = 'parent-bom-' + linkParent.split('/')[6];
        
        $('<div></div>').insertAfter(elemParent)
            .attr('id', idBOM)    
            .addClass('parent-bom');
                
        insertBOM(linkParent, {
            id               : idBOM,
            hideHeader       : true,
            title            : '',
            collapseContents : true,
            afterCompletion  : function() { settings[id].afterParentBOMCompletion(idBOM); }
        });

    } else {

        elemParent.nextUntil('.content-item').remove();

    }

}
function insertParentsDone(id)  {}
function insertParentsDataDone(id, data)  {}




// Insert BOM children which are new or have been changed
function insertBOMChanges(link, params) {

    if(isBlank(link)) return;

    const id = getPanelSettings('insertBOMChanges', params, { link : link });
    
    genPanelElements(id);       
    insertBOMChangesDone(id);

    settings[id].load();

}
function insertBOMChangesData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let params = {
        link        : settings[id].link,
        limit       : settings[id].limit,
        relatedWSID : settings[id].wsIdChangesProcess,
        timestamp   : settings[id].timestamp
    }

    let requests = [
        $.get('/plm/related-items', params),
        $.get('/plm/workspaces'   , { useCache : true } )
    ]

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        let items           = [];
        let listWorkspaces  = [];
        let listLifecycles  = [];
        let columns         = [
            { displayName : 'Item',      fieldId : 'item'      },
            { displayName : 'Lifecycle', fieldId : 'lifecycle' },
        ]

        for(let column of columns) {
            if(includePanelTableColumn(column.fieldId, column.displayName, settings[id], settings[id].columns.length)) {
                settings[id].columns.push(column);
            }
        }

        for(let changedItem of responses[0].data) {

            let workspace     = '';
            let linkWorkspace = changedItem.link.split('/items/')[0];

            for(let ws of responses[1].data.items) {
                if(linkWorkspace === ws.link) {
                    workspace = ws.title;
                    break;
                }
            }

            

            if((settings[id].workspacesIn.length === 0) || ( settings[id].workspacesIn.includes(workspace))) {
                if((settings[id].workspacesEx.length === 0) || (!settings[id].workspacesEx.includes(workspace))) {

                    if(!listWorkspaces.includes(workspace)) listWorkspaces.push(workspace);
                    if(!listLifecycles.includes(changedItem.lifecycle)) listLifecycles.push(changedItem.lifecycle);

                    let contentItem = genPanelContentItem(settings[id], {
                        link        : changedItem.link,
                        title       : changedItem.title,
                        subtitle    : changedItem.lifecycle,
                    });

                    contentItem.data = [
                        { fieldId : 'item'       , value : changedItem.title },
                        { fieldId : 'lifecycle'  , value : changedItem.lifecycle }
                    ];

                    contentItem.filters = [
                        { key : 'lifecycle', value : changedItem.lifecycle },
                        { key : 'workspace', value : workspace }
                    ];

                    items.push(contentItem)

                }
            }
                
        }

        sortArray(listLifecycles, 0);
        sortArray(listWorkspaces, 0);

        setPanelFilterOptions(id, 'lifecycle', listLifecycles);
        setPanelFilterOptions(id, 'workspace', listWorkspaces);
        finishPanelContentUpdate(id, items);
        insertBOMChangesDataDone(id, responses[0].data);
        
    });

}
function insertBOMChangesDone(id) {}
function insertBOMChangesDataDone(id, data)  {}



// Insert APS Viewer
function insertViewer(link, params) {

    if(isBlank(link)) return;

    //  Set defaults for optional parameters
    // --------------------------------------
    let id          = 'viewer';
    let fileId      = '';         // Select a specific file to be rendered by providing its unique ID
    let filename    = '';         // Select a specific file to be rendered by providing its filename (matches the Title column in the attachments tab) 

    if( isBlank(params)         )   params = {};
    if(!isBlank(params.id)      )       id = params.id;
    if(!isBlank(params.fileId)  )   fileId = params.fileId;
    if(!isBlank(params.filename)) filename = params.filename;

    settings[id]                   = {};
    settings[id].link              = link;
    settings[id].timeStamp         = new Date().getTime();
    settings[id].suffixPrimaryFile = common.viewer.suffixPrimaryFile  || ['.iam.dwf', '.iam.dwfx', '.ipt.dwf', '.ipt.dwfx'];
    settings[id].extensionsIn      = common.viewer.extensionsIncluded || ['dwf', 'dwfx', 'nwd', 'iam', 'ipt', 'stp', 'step', 'sldprt', 'pdf'];
    settings[id].extensionsEx      = common.viewer.extensionsExcluded || [];
    settings[id].isComponent       = params.isComponent     || false;
    settings[id].restartViewer     = params.restartViewer   || false;
    settings[id].afterCompletion   = params.afterCompletion || function(id) {}
    settings[id].features          = params.features        || {
        contextMenu   : true,
        cube          : false,
        orbit         : false,
        firstPerson   : false,
        camera        : false,
        measure       : true,
        section       : true,
        explodedView  : true,
        modelBrowser  : true,
        properties    : true,
        settings      : false,
        fullscreen    : true,
        markup        : false,
        hide          : true,
        ghosting      : true,
        highlight     : true,
        single        : true,
        fitToView     : true,
        reset         : true,
        views         : false,
        selectFile    : true
    };

    if(!isBlank(params.suffixPrimaryFile) ) settings[id].suffixPrimaryFile  = params.suffixPrimaryFile;
    if(!isBlank(params.extensionsIn)      ) settings[id].extensionsIn       = params.extensionsIn;
    if(!isBlank(params.extensionsEx)      ) settings[id].extensionsEx       = params.extensionsEx;
    if(!isBlank(params.backgroundColor)   ) settings[id].backgroundColor    = params.backgroundColor;
    if(!isBlank(params.antiAliasing)      ) settings[id].antiAliasing       = params.antiAliasing;
    if(!isBlank(params.ambientShadows)    ) settings[id].ambientShadows     = params.ambientShadows;
    if(!isBlank(params.groundReflection)  ) settings[id].groundReflection   = params.groundReflection;
    if(!isBlank(params.groundShadow)      ) settings[id].groundShadow       = params.groundShadow;
    if(!isBlank(params.lightPreset)       ) settings[id].lightPreset        = params.lightPreset;
    if(!isBlank(params.cacheInstances)    ) settings[id].cacheInstances     = params.cacheInstances;
    if(!isBlank(params.cacheBoundingBoxes)) settings[id].cacheBoundingBoxes = params.cacheBoundingBoxes;

    settings[id].syncViewpoint = params.syncViewpoint || false;
    settings[id].syncExplosion = params.syncExplosion || false;

    let elemInstance = $('#' + id).children('.adsk-viewing-viewer');
    if(elemInstance.length > 0) elemInstance.hide();

    $('#' + id).attr('data-link', link);
    $('#' + id).addClass('hidden').addClass('viewer');
    $('#' + id + '-message').addClass('hidden');
    $('#' + id + '-conversion-error').addClass('hidden');

    let elemProcessing = $('#' + id + '-processing');

    if(elemProcessing.length === 0) appendViewerProcessing(id, false);

    elemProcessing.removeClass('hidden');

    $('#' + id + '-processing-message').html('Getting Viewables');

    $.post('/plm/get-viewables', { 

        link              : link, 
        isComponent       : settings[id].isComponent,
        fileId            : fileId, 
        filename          : filename, 
        suffixPrimaryFile : settings[id].suffixPrimaryFile, 
        extensionsIn      : settings[id].extensionsIn, 
        extensionsEx      : settings[id].extensionsEx, 
        timeStamp         : settings[id].timeStamp

    }, function(response) {

        if(settings[id].link      !== response.params.link     ) return;
        if(settings[id].timeStamp !=  response.params.timeStamp) return;
        
        if(response.data.length > 0) {
            
            $('#' + id).removeClass('hidden');
            $('body').removeClass('no-viewer');

            insertViewerDone(id, response.data);
            initViewer(id, link, response.data, settings[id]);

        } else {

            $('body').addClass('no-viewer');
            viewerShowErrorMessage(id, 'No viewable found'); return;

        }
        
    });

}
function insertViewerDone(id, viewables) {}



// Insert Viewer and Markups
function insertViewerMarkups(contentId, link, params, sections, fields) {

    let linkViewable   = (isBlank(params.fieldIdViewable)) ? link : getSectionFieldValue(sections, params.fieldIdViewable, '', 'link');
    let allImageFields = getAllImageFieldIDs(fields);
    let elemTop        = $('#' + contentId);

    if(isBlank(params.markupsImageFields)) params.markupsImageFields = [];

    if(params.markupsImageFields.length === 0) {
        if(!isBlank(params.markupsImageFieldsPrefix)) {
            params.markupsImageFields = allImageFields
        } else {
            for(let imageField of allImageFields) {
                if(imageField.indexOf(params.markupsImageFieldsPrefix) === 0) params.markupsImageFields.push(imageField);
            }
        }
    }

    let elemViewer = $('#' + contentId + '-viewer');

    if(elemViewer.length === 0) {

        $('<div></div>').appendTo(elemTop)
            .attr('id', contentId + '-viewer')
            .addClass('viewer');

    }
    
    params.id            = contentId + '-viewer';
    params.restartViewer = true;
    params.features      = { markup : true };

    insertViewer(linkViewable, params);
    
    let elemMarkups = $('<div></div>').appendTo(elemTop)
        .attr('id', contentId + '-markups')
        .addClass('item-markups');

    let elemMarkupsPanel = $('<div></div>').appendTo(elemMarkups)
        .attr('id', contentId + '-markups-panel')
        .addClass('item-markups-panel');
    
    $('<div></div>').appendTo(elemMarkupsPanel)
        .addClass('item-markups-panel-title')
        .html('Markups');

    $('<div></div>').appendTo(elemMarkupsPanel)
        .addClass('item-markups-panel-text')
        .html('Capture markups using the given controls within the viewer above. They will be saved in context of this process.');

    let elemMarkupsList = $('<div></div>').appendTo(elemMarkups)
        .attr('id', contentId + '-viewer-markups-list')
        .addClass('item-markups-list');

    for(let field of params.markupsImageFields) {

        $('<canvas></canvas>').appendTo(elemMarkupsList)
            .attr('id', field)
            .attr('data-fieldid', field)
            .addClass('markup')
            .addClass('placeholder')
            .click(function() {
                selectItemMarkup($(this));
            });

        let value = getSectionFieldValue(sections, field, '', 'link');

        if(value !== '') {

            $.get('/plm/image-cache', {
                imageLink : value,
                fieldId   : field
            }, function(response) {

                $('#' + response.params.fieldId).removeClass('placeholder');

                let canvas = document.getElementById(response.params.fieldId);
                    canvas.height = 80;

                let ctx  = canvas.getContext('2d');
                let img = new Image();
                    img.src = response.data.url;
                    img.onload = function() {
                        let imgWidth =  (img.naturalWidth / img.naturalHeight * 80);
                        canvas.width = imgWidth;
                        ctx.drawImage(img, 0, 0, (img.naturalWidth / img.naturalHeight * 80), canvas.height);
                    };
            
            });

        }

    }

    params.id = contentId;

}
function selectItemMarkup(elemClicked) {

    elemClicked.siblings().removeClass('selected');
    elemClicked.toggleClass('selected');

    let elemTop     = elemClicked.closest('.item-markup');
    let elemToolbar = elemTop.find('.viewer-markup-toolbar');
    let elemButton  = elemTop.find('.viewer-markup-button.enable-markup');

    if(elemClicked.hasClass('selected')) {
        if(elemToolbar.hasClass('hidden')) {
            elemButton.click();
        }
    } else if(!elemToolbar.hasClass('hidden')) {
        viewerLeaveMarkupMode();
    }

}



// Insert Managed Items tab
function insertManagedItems(link, params) {

    if(isBlank(link)) return;

    const id = getPanelSettings('insertManagedItems', params, { link : link });
    
    genPanelElements(id);       
    genPanelDisconnectButton(id, function() { removeManagedItems(id); } );
    insertManagedItemsDone(id);
    
    settings[id].load();

}
function insertManagedItemsData(id, linkNew) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let params = {
        link      : settings[id].link,
        timestamp : settings[id].timestamp
    }

    let requests = [
        $.get('/plm/manages', params),
        $.get('/plm/managed-fields', { link : settings[id].link, useCache : true }),
        $.get('/plm/workspaces', { useCache : true })
    ]

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        let items           = [];
        let listWorkspaces  = [];
        let listLifecycles  = [];
        let columns         = [
            { displayName : 'Item',         fieldId : 'item'        },
            { displayName : 'Lifecycle',    fieldId : 'lifecycle'   },
            { displayName : 'Effectivity',  fieldId : 'effectivity' },
            { displayName : 'From',         fieldId : 'from'        },
            { displayName : 'To',           fieldId : 'to'          }
        ]

        for(let column of responses[1].data) {
            if(column.visibility !== 'NEVER') columns.push({ displayName : column.name, fieldId : column.__self__ })
        }

        for(let column of columns) {
            if(includePanelTableColumn(column.fieldId, column.displayName, settings[id], settings[id].columns.length)) {
                settings[id].columns.push(column);
            }
        }                

        for(let item of responses[0].data) {

            let lifecycle       = isBlank(item.targetTransition) ? '-' : item.targetTransition.title;
            let effectivity     = ''
            let workspace       = '';
            let workspaceLink   = item.item.link.split('/items/')[0];

            for(let ws of responses[2].data.items) {
                if(ws.link === workspaceLink) { workspace = ws.title; break; }
            }

            if((settings[id].workspacesIn.length === 0) || ( settings[id].workspacesIn.includes(workspace))) {
                if((settings[id].workspacesEx.length === 0) || (!settings[id].workspacesEx.includes(workspace))) {
            
                    if(!isBlank(item.effectivityDate)) {
                        let split   = item.effectivityDate.split('-');
                        let date    = new Date(split[0], split[1], split[2]);
                        effectivity = date.toLocaleDateString();
                    }

                    if(!listLifecycles.includes(lifecycle)) listLifecycles.push(lifecycle);
                    if(!listWorkspaces.includes(workspace)) listWorkspaces.push(workspace);

                    let contentItem = genPanelContentItem(settings[id], {
                        link  : item.item.link, 
                        title : item.item.title,
                        subtitle    : 'Lifeycle Transition : ' + lifecycle
                    });

                    contentItem.data = [
                        { fieldId : 'item'       , value : item.item.title },
                        { fieldId : 'lifecycle'  , value : lifecycle },
                        { fieldId : 'effectivity', value : effectivity },
                        { fieldId : 'from'       , value : isBlank(item.fromRelease) ? '' : item.fromRelease },
                        { fieldId : 'to'         , value : isBlank(item.toRelease)   ? '' : item.toRelease }
                    ];

                    contentItem.filters = [
                        { key : 'lifecycle', value : lifecycle },
                        { key : 'workspace', value : workspace }
                    ];


                    // let newItem = {
                    //     link        : item.item.link,
                    //     image       : '',
                    //     title       : item.item.title,
                    //     subtitle    : 'Lifeycle Transition : ' + lifecycle,
                    //     details     : '',
                    //     partNumber  : item.item.title.split(' - ')[0],
                    //     data        : [
                    //         { fieldId : 'item'       , value : item.item.title },
                    //         { fieldId : 'lifecycle'  , value : lifecycle },
                    //         { fieldId : 'effectivity', value : effectivity },
                    //         { fieldId : 'from'       , value : isBlank(item.fromRelease) ? '' : item.fromRelease },
                    //         { fieldId : 'to'         , value : isBlank(item.toRelease)   ? '' : item.toRelease }
                    //     ],
                    //     filters : [{
                    //         key : 'lifecycle', value : lifecycle
                    //     }],
                    //     quantity    : ''
                    // };

                    for(let index = 5; index < settings[id].columns.length; index++) {
                        for(let field of item.linkedFields) {
                            if(field.__self__ === settings[id].columns[index].fieldId) {
                                contentItem.data.push({
                                    fieldId : field.__self__,
                                    value : field.value
                                })
                            }
                        }
                    }

                    items.push(contentItem);
            }}

        }

        // if(!isBlank(linkNew)) { 
        //     $('#' + id + '-content').find('.content-item').each(function() {
        //         if($(this).attr('data-link') === linkNew) $(this).click();
        //     });
        // }

        sortArray(listLifecycles, 0);
        sortArray(listWorkspaces, 0);

        setPanelFilterOptions(id, 'lifecycle', listLifecycles);
        setPanelFilterOptions(id, 'workspace', listWorkspaces);
        finishPanelContentUpdate(id, items);
        insertManagedItemsDataDone(id, responses[0].data, responses[1].data);

    });

}
function removeManagedItems(id) {

    let requests = [];

    $('#' + id + '-content').hide();
    $('#' + id + '-processing').show();

    $('#' + id + '-content').find('.content-item.selected').each(function() {
        requests.push($.get('/plm/remove-managed-item', { 
            link   : settings[id].link, 
            itemId : $(this).attr('data-link').split('/')[6]
        }));
    });

    Promise.all(requests).then(function(responses) {
        insertManagedItemsData(id);
    });

}
function insertManagedItemsDone(id) {}
function insertManagedItemsDataDone(id, items, fields) {}



// Insert related processes
function insertChangeProcesses(link, params, data) {

    if(isBlank(link)) return;
    if(isBlank(data)) data = {};    

    const id = getPanelSettings('insertChangeProcesses', params, { link : link });
    
    genPanelElements(id);         

    settings[id].permissions        = data.permissions        || [];
    settings[id].workspaces         = data.workspaces         || [];
    settings[id].relatedWorkspaces  = data.relatedWorkspaces  || [];
    settings[id].relatedPermissions = data.relatedPermissions || [];

    if(settings[id].editable) {

        let elemCreate = genPanelActionButton(id, 'create', settings[id].createButtonLabel, settings[id].createButtonTitle, function() {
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
                createContextItem       : settings[id].createContextItem,
                createContextItemField  : settings[id].createContextItemField,
                createContextItemFields : settings[id].createContextItemFields,
                createContextItems      : settings[id].createContextItems,
                createContextItemsField : settings[id].createContextItemsField,
                createFieldValues       : settings[id].createFieldValues,
                createViewerImageFields : settings[id].createViewerImageFields,
                createPerformTransition : settings[id].createPerformTransition,
                afterCreation           : function(createId, createLink, data, id) { console.log(id); afterChangeProcessCreation(createId, createLink, id); }
            });
        }).addClass('panel-action-create').addClass('default');

        if(settings[id].createButtonIcon !== '') elemCreate.addClass('with-icon').addClass(settings[id].createButtonIcon);

    }

    insertChangeProcessesDone(id);
    settings[id].load();

}
function insertChangeProcessesData(id, linkNew) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let requestor = 'item.js | insertChangeProcessesData()';

    let params = {
        link      : settings[id].link,
        timestamp : settings[id].timestamp,
        requestor : requestor
    }

    let requests = [ $.get('/plm/changes', params) ];

    if(settings[id].workspaces.length === 0) requests.push($.get('/plm/workspaces', { useCache : settings[id].useCache }));
    
    if(settings[id].editable) {
        if(settings[id].permissions.length       === 0) requests.push($.get('/plm/permissions'      , { requestor : requestor, link : settings[id].link         }));
        if(settings[id].relatedWorkspaces.length === 0) requests.push($.get('/plm/linked-workspaces', { requestor : requestor, link : settings[id].link, useCache : settings[id].useCache }));
        // addRequestIfNotInCache(id, requests, '/plm/linked-workspaces?limit=250', { link : settings[id].link });
        // requests.push($.get('/plm/linked-workspaces', { link : settings[id].link, useCache : true }));
    }

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        settings[id].columns = [];

        if(settings[id].workspaces.length        === 0) settings[id].workspaces        = getResponseFromResponses(responses, '/plm/workspaces'       ).data;
        if(settings[id].permissions.length       === 0) settings[id].permissions       = getResponseFromResponses(responses, '/plm/permissions'      ).data;
        if(settings[id].relatedWorkspaces.length === 0) settings[id].relatedWorkspaces = getResponseFromResponses(responses, '/plm/linked-workspaces').data;

        let items            = [];
        let listWorkspaces   = [];
        let listStates       = [];
        let columns          = [
            { displayName : 'Item',                 fieldId : 'item'      },
            { displayName : 'Workspace',            fieldId : 'workspace' },
            { displayName : 'Current State',        fieldId : 'current'   },
            { displayName : 'Last Action',          fieldId : 'action'    },
            { displayName : 'Date of Last Action',  fieldId : 'date'      },
            { displayName : 'Performed By',         fieldId : 'user'      },
            { displayName : 'Created On',           fieldId : 'created'   },
            { displayName : 'Created By',           fieldId : 'creator'   }
        ]

        for(let column of columns) {
            if(includePanelTableColumn(column.fieldId, column.displayName, settings[id], settings[id].columns.length)) {
                settings[id].columns.push(column);
            }
        }

        for(let process of responses[0].data) {
            
            process.sort = process['last-workflow-history'].created;

            let workspaceLink = process.item.link.split('/items/')[0];

            for(let workspace of settings[id].workspaces.items) {
                if(workspace.link === workspaceLink) {
                    process.workspace = workspace.title;
                    break;
                }
            };

        }

        sortArray(responses[0].data, 'sort', 'date', 'descending');

        for(let process of responses[0].data) {

            let state       = process['workflow-state'].title;
            let workspace   = process.workspace;
            let workspaceId = process.__self__.split('/')[4];

            if((settings[id].workspacesIn.length === 0) || ( settings[id].workspacesIn.includes(workspace)) || ( settings[id].workspacesIn.includes(workspaceId))) {
                if((settings[id].workspacesEx.length === 0) || ((!settings[id].workspacesEx.includes(workspace)) && !settings[id].workspacesEx.includes(workspaceId))) {

                    if(!listStates.includes(state)) listStates.push(state);
                    if(!listWorkspaces.includes(workspace)) listWorkspaces.push(workspace);

                    let dateAction   = process['last-workflow-history' ].created.split('T')[0].split('-');
                    let actionDate   = new Date(dateAction[0], dateAction[1], dateAction[2]);
                    let dateCreated  = process['first-workflow-history'].created.split('T')[0].split('-');
                    let creationDate = new Date(dateCreated[0], dateCreated[1], dateCreated[2]);

                    let contentItem = genPanelContentItem(settings[id], {
                        link        : process.item.link, 
                        title       : process.item.title,
                        subtitle    : 'Workspace : ' + workspace + ', current status: '+ process.item.currentState,
                    });

                    let userLast  = (isBlank(process['last-workflow-history'].actualUser)) ? process['last-workflow-history'].user.title : process['last-workflow-history'].actualUser.title;
                    let userFirst = (isBlank(process['first-workflow-history'].actualUser)) ? process['first-workflow-history'].user.title : process['first-workflow-history'].actualUser.title;
        
                    contentItem.data = [
                        { fieldId : 'item'      , value : process.item.title },
                        { fieldId : 'workspace' , value : workspace },
                        { fieldId : 'current'   , value : process['workflow-state'].title },
                        { fieldId : 'action'    , value : process['last-workflow-history'].workflowTransition.title },
                        { fieldId : 'date'      , value : actionDate.toLocaleDateString() },
                        { fieldId : 'user'      , value : userLast },
                        { fieldId : 'created'   , value : creationDate.toLocaleDateString() },
                        { fieldId : 'creator'   , value : userFirst }
                    ];
        
                    contentItem.filters = [
                        { key : 'status'   , value : state     },
                        { key : 'workspace', value : workspace }
                    ];

                    items.push(contentItem);

                }
            }
        }

        sortArray(listWorkspaces, 0);

        setPanelFilterOptions(id, 'status', listStates);
        setPanelFilterOptions(id, 'workspace', listWorkspaces);
        setPanelContentActions(id);
        finishPanelContentUpdate(id, items, linkNew);
        insertChangeProcessesDataDone(id, responses[0].data);

    });
    
}
function afterChangeProcessCreation(createId, createLink, id) {

    console.log(createId);
    console.log(createLink);
    console.log(id);
    console.log(settings);

    if(!settings[id].createConnectAffectedItem) return;

    let link = settings[id].link;

    $.post('/plm/add-managed-items', { link : createLink, items : [ link ] }, function() {
        insertChangeProcessesData(id, createLink);
    });

}
function insertChangeProcessesDone(id) {}
function insertChangeProcessesDataDone(id, data) {}



// Insert Project tab data
function insertProject(link, params, data) {

    if(isBlank(link)) return;
    if(isBlank(data)) data = {};    

    const id = getPanelSettings('insertProject', params, { link : link });
    
    genPanelElements(id);

    if(settings[id].stateColors.length === 0) {
        settings[id].stateColors = [
            { state : 'Due'    , color : '#dd2222' },
            { state : 'In Work', color : '#faa21b' },
            { state : 'Done'   , color : '#6a9728' },
            { state : 'Planned', color : '#0696d7' }
        ]
    }

    settings[id].permissions        = data.permissions        || [];
    settings[id].relatedWorkspaces  = data.relatedWorkspaces  || [];
    settings[id].relatedPermissions = data.relatedPermissions || [];    

    if(settings[id].editable) {

        genPanelCreateButton(id, function(createId, createLink, data, id) { afterProjectItemCreation(createId, createLink, data, id); });
        genPanelDisconnectButton(id, function() { disconnectProjectItems(id); });

    }

    insertProjectDone(id);
    
    settings[id].load();

}
function insertProjectDone(id) {}
function insertProjectData(id, linkNew) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let params = {
        link      : settings[id].link,
        timestamp : settings[id].timestamp
    }

    let requests = [
        $.get('/plm/project', params),
        $.get('/plm/workspaces?limit=250', { useCache : true })
    ]

    if(settings[id].editable) {
        requests.push($.get('/plm/permissions', params));
        requests.push($.get('/plm/related-workspaces', { wsId : settings[id].link.split('/')[4], view : '16', useCache : true }));
    }

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        settings[id].columns = [];

        if(settings[id].permissions.length       === 0) settings[id].permissions       = getResponseFromResponses(responses, '/plm/permissions'       ).data;
        if(settings[id].relatedWorkspaces.length === 0) settings[id].relatedWorkspaces = getResponseFromResponses(responses, '/plm/related-workspaces').data;

        let items           = [];
        let listWorkspaces  = [];
        let listStates      = [];
        let columns         = [
            { displayName : 'Item'      , fieldId : 'item'       },
            { displayName : 'Workspace' , fieldId : 'workspace'  },
            { displayName : 'Status'    , fieldId : 'status'     },
            { displayName : 'Start Date', fieldId : 'startDate'  },
            { displayName : 'End Date'  , fieldId : 'endDate'    },
            { displayName : 'Duration'  , fieldId : 'duration'   },
            { displayName : 'Progress'  , fieldId : 'progress'   },
        ]

        for(let column of columns) {
            if(includePanelTableColumn(column.fieldId, column.displayName, settings[id], settings[id].columns.length)) {
                settings[id].columns.push(column);
            }
        }

        for(let projectItem of responses[0].data.projectItems) {

            projectItem.sort = projectItem['endDate'];

            if(isBlank(projectItem.details)) {

                projectItem.workspace   = 'Manual Entry';
                projectItem.workspaceId = '-';
                projectItem.link        = settings[id].link;

            } else {

                let workspaceLink = projectItem.details.link.split('/items/')[0];

                for(let workspace of responses[1].data.items) {
                    if(workspace.link === workspaceLink) {
                        projectItem.workspace   = workspace.title;
                        projectItem.workspaceId = projectItem.details.link.split('/')[4];
                        projectItem.link        = projectItem.details.link.split('/views')[0];
                        break;
                    }
                };

            }

        }

        sortArray(responses[0].data.projectItems, 'sort', 'date', 'descending');

        for(let projectItem of responses[0].data.projectItems) {

            let state       = projectItem.status || '-';
            let workspace   = projectItem.workspace;

            if((settings[id].workspacesIn.length === 0) || ( settings[id].workspacesIn.includes(workspace)) || ( settings[id].workspacesIn.includes(projectItem.workspaceId))) {
                if((settings[id].workspacesEx.length === 0) || ((!settings[id].workspacesEx.includes(workspace)) && !settings[id].workspacesEx.includes(projectItem.workspaceId))) {

                    if(!listWorkspaces.includes(workspace)) listWorkspaces.push(workspace);

                    let contentItem = genPanelContentItem(settings[id], {
                        link        : projectItem.link, 
                        edge        : projectItem.__self__,
                        title       : projectItem.title,
                        subtitle    : workspace + ' | Status ' + state + ' | ' + projectItem.startDate + ' > ' + projectItem.endDate,
                    });

                    contentItem.data = [
                        { fieldId : 'item'     , value : projectItem.title     },
                        { fieldId : 'workspace', value : workspace             },
                        { fieldId : 'status'   , value : projectItem.status    },
                        { fieldId : 'startDate', value : projectItem.startDate },
                        { fieldId : 'endDate'  , value : projectItem.endDate   },
                        { fieldId : 'duration' , value : projectItem.duration  },
                        { fieldId : 'progress' , value : projectItem.progress  },
                    ];

                    contentItem.status = getProjectItemFlag(projectItem);

                    if(!listStates.includes(projectItem.status)) listStates.push(projectItem.status);
        
                    contentItem.filters = [
                        { key : 'status'   , value : projectItem.status },
                        { key : 'workspace', value : workspace          }
                    ];

                    items.push(contentItem);

                }
            }
        }

        sortArray(listStates, 0);
        sortArray(listWorkspaces, 0);

        setPanelFilterOptions(id, 'status', listStates);
        setPanelFilterOptions(id, 'workspace', listWorkspaces);
        setPanelContentActions(id);
        finishPanelContentUpdate(id, items, linkNew);
        insertProjectDataDone(id, responses[0].data);

    });
    
}
function insertProjectDataDone(id, data) {}
function getProjectItemFlag(projectItem) {

    if(projectItem.progress === 100) return 'Done';

    let refDate = projectItem.endDate.split('-');
    let timeEnd = new Date(refDate[0], refDate[1] - 1, refDate[2]).getTime();
    let timeNow = new Date().getTime();

    if(timeNow > timeEnd) return 'Due';
    else if(projectItem.progress > 0) return 'In Work';

    return 'Planned';

}
function afterProjectItemCreation(createId, createLink, data, id) {

    $.post('/plm/add-project-item', { link : settings[id].link, item : createLink }, function(response) {
        $('#overlay').hide();
        $('#' + createId).hide();
        settings[id].load();
    });

}
function disconnectProjectItems(id) {

    let elemPanel       = $('#' + id);
    let requests        = [];
    
    $('#' + id + '-processing').show();
    $('#' + id + '-content').hide();

    elemPanel.find('.content-item.selected').each(function() {
        requests.push($.post('/plm/remove-project-item', { link : $(this).attr('data-edge')}))
    });

    Promise.all(requests).then(function(responses) {
        settings[id].load();
    });

}



// Insert Relationships
function insertRelationships(link, params) {
    
    if(isBlank(link)) return;

    const id = getPanelSettings('insertRelationships', params, { link : link });
    
    genPanelElements(id);
    insertRelationshipsDone(id);

    settings[id].load();

}
function insertRelationshipsData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let params = {
        link        : settings[id].link,
        timestamp   : settings[id].timestamp
    }

    let requests = [ $.get('/plm/relationships', params) ];

    if(settings[id].headerLabel == 'descriptor') requests.push($.get('/plm/details', { link : settings[id].link } )); 

    Promise.all(requests).then(function(responses) {

        let response = responses[0];

        if(stopPanelContentUpdate(response, settings[id])) return;

        if(settings[id].headerLabel == 'descriptor') settings[id].descriptor  = getResponseFromResponses(responses, '/plm/details').data.title;

        settings[id].columns = [];

        let items           = [];
        let listWorkspaces  = [];
        let columns         = [
            { displayName : 'Item',             fieldId : 'item'        },
            { displayName : 'Workspace',        fieldId : 'workspace'   },
            { displayName : 'Current State',    fieldId : 'current'     },
            { displayName : 'Direction Type',   fieldId : 'direction'   },
            { displayName : 'Description',      fieldId : 'description' }
        ]

        for(let column of columns) {
            if(includePanelTableColumn(column.fieldId, column.displayName, settings[id], settings[id].columns.length)) {
                settings[id].columns.push(column);
            }
        }

        for(let relationship of response.data) {
            relationship.sort1 = relationship.workspace.title;
            relationship.sort2 = relationship.item.title;
        }

        sortArray(response.data, 'sort2');
        sortArray(response.data, 'sort1');

        for(let relationship of response.data) {

            let workspace = relationship.workspace.title;

            if((settings[id].workspacesIn.length === 0) || ( settings[id].workspacesIn.includes(workspace))) {
                if((settings[id].workspacesEx.length === 0) || (!settings[id].workspacesEx.includes(workspace))) {

                    if(!listWorkspaces.includes(workspace)) listWorkspaces.push(workspace);

                    let contentItem = genPanelContentItem(settings[id], {
                        link        : relationship.item.link, 
                        title       : relationship.item.title,
                        subtitle    : workspace
                    });
        
                    contentItem.data = [
                        { fieldId : 'item'       , value : relationship.item.title },
                        { fieldId : 'workspace'  , value : workspace },
                        { fieldId : 'current'    , value : (isBlank(relationship.state)) ? '' : relationship.state.title },
                        { fieldId : 'direction'  , value : relationship.direction.type },
                        { fieldId : 'description', value : relationship.description }
                    ];
        
                    contentItem.filters = [{
                        key : 'workspace', value : workspace
                    }];

                    items.push(contentItem);

                }
            }

        }

        sortArray(listWorkspaces, 0);
        setPanelFilterOptions(id, 'workspace', listWorkspaces);
        finishPanelContentUpdate(id, items);
        insertRelationshipsDataDone(id, response);


    })
    
}
function insertRelationshipsDone(id) {}
function insertRelationshipsDataDone(id, data) {}



// Insert Sourcing tab
function insertSourcing(link, params) {

    if(isBlank(link)) return;

    const id = getPanelSettings('insertSourcing', params, { link : link });
    
    genPanelElements(id);    
    insertSourcingDone(id);

    settings[id].load();

}
function insertSourcingData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let requests    = [
        $.get('/plm/quotes', {
            link      : settings[id].link,
            timestamp : settings[id].timestamp
        }),
    ];

    if((settings[id].bookmark)) requests.push($.get('/plm/bookmarks', { link : settings[id].link })); 

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        setPanelBookmarkStatus(id, responses);

        settings[id].columns = [];

        let items             = [];
        let listSuppliers     = [];
        let listManufacturers = [];
        let columns           = [
            { displayName : 'Supplier'                , fieldId : 'supplier'        },
            { displayName : 'Supplier Part Number'    , fieldId : 'supplier-pn'     },
            { displayName : 'Manufacturer'            , fieldId : 'manufacturer'    },
            { displayName : 'Manufacturer Part Number', fieldId : 'manufacturer-pn' },
            { displayName : 'Lead Time'               , fieldId : 'lead-time'       },
            { displayName : 'Unit Cost'               , fieldId : 'unit-cost'       }
        ]

        for(let column of columns) {
            if(includePanelTableColumn(column.fieldId, column.displayName, settings[id], settings[id].columns.length)) {
                settings[id].columns.push(column);
            }
        }

        for(let supplier of responses[0].data.suppliers) {
            supplier.sort = supplier.supplier.title;
        }

        sortArray(responses[0].data.suppliers, 'sort');

        for(let source of responses[0].data.suppliers) {

            let supplierName     = source.supplier.title;
            let manufacturerName = source.manufacturer;

            if(!listSuppliers.includes(supplierName)) listSuppliers.push(supplierName);
            if(!listManufacturers.includes(manufacturerName)) listManufacturers.push(manufacturerName);

            for(let quote of source.quotes.data) {

                let contentItem = genPanelContentItem(settings[id], {
                    title : source.supplierPartNumber + ' ' + supplierName + ' | ' + manufacturerName,
                    subtitle : quote.unitPrice
                });
    
                contentItem.data = [
                    { fieldId : 'supplier'       , value : supplierName },
                    { fieldId : 'supplier-pn'    , value : source.supplierPartNumber },
                    { fieldId : 'manufacturer'   , value : manufacturerName },
                    { fieldId : 'manufacturer-pn', value : source.manufacturerPartNumber },
                    { fieldId : 'lead-time'      , value : quote.leadTime },
                    { fieldId : 'unit-cost'      , value : quote.unitPrice }
                ];
    
                switch(settings[id].groupBy) {

                    case 'supplier':
                        contentItem.group = supplierName;
                        contentItem.title = source.supplierPartNumber + ' | ' + manufacturerName;
                        break;

                    case 'manufacturer':
                        contentItem.group = manufacturerName;
                        contentItem.title = source.supplierPartNumber + ' ' + supplierName;
                        break;

                }

                contentItem.filters = [
                    { key : 'supplier', value : supplierName },
                    { key : 'manufacturer', value : manufacturerName }
                ];

                items.push(contentItem);

            }

        }

        sortArray(listSuppliers, 0);
        sortArray(listManufacturers, 0);
        setPanelFilterOptions(id, 'supplier', listSuppliers);
        setPanelFilterOptions(id, 'manufacturer', listManufacturers);
        finishPanelContentUpdate(id, items);
        insertSourcingDataDone(id, responses[0]);        
 
    });

}
function insertSourcingDone(id) {}
function insertSourcingDataDone(id, rows, columns) {}



// Insert Workflow History
function insertWorkflowHistory(link, params) {

    if(isBlank(link)) return;

    const id = getPanelSettings('insertWorkflowHistory', params, { link : link });
    
    genPanelElements(id);    

    $('#' + id + '-content').addClass('workflow-history-content').removeClass('list');

    insertWorkflowHistoryDone(id);

    settings[id].load();

}
function insertWorkflowHistoryData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let params = {
        link      : settings[id].link,
        timestamp : settings[id].timestamp
    }

    let requests = [ 
        $.get('/plm/workflow-history', params),
        $.get('/plm/details',          params)
    ];

    if(settings[id].showNextTransitions) requests.push($.get('/plm/transitions', params));

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        let index         = 1;
        let transitionsIn = settings[id].transitionsIn;
        let transitionsEx = settings[id].transitionsEx;
        let currentStatus = responses[1].data.currentState.title;
        let elemContent   = $('#' + id + '-content');

        if(settings[id].showNextTransitions) {
            if(!settings[id].finalStates.includes(currentStatus)) {

                let elemNext = $('<div></div>').addClass('workflow-next');

                let elemNextTitle = $('<div></div>').appendTo(elemNext)
                    .html('Next Step')
                    .addClass('workflow-next-title');

                for(let nextTransition of responses[2].data) {

                    if(!transitionsEx.includes(nextTransition.name)) {
                    
                        $('<div></div>').appendTo(elemNext)
                            .addClass('with-icon')
                            .addClass('icon-arrow-right')
                            .addClass('workflow-next-action')
                            .html(nextTransition.name);

                    }

                }

                if(elemNext.children().length > 1) elemNext.appendTo(elemContent);
                if(elemNext.children().length > 2) elemNextTitle.html('Possible Next Steps');

            }
        }

        for(let action of responses[0].data.history) {
            
            let actionTitle = action.workflowTransition.title;

            if(transitionsIn.length === 0 || transitionsIn.includes(actionTitle)) {
                if(transitionsEx.length === 0 || !transitionsEx.includes(actionTitle)) {

                    let timeStamp = new Date(action.created);
                    let icon      = (index++ === responses[0].data.history.length) ? 'icon-start' : 'icon-check';

                    if((index === 2) && settings[id].finalStates.includes(currentStatus)) icon = 'icon-finish';
                    
                    let elemEvent = $('<div></div>').appendTo(elemContent)
                        .addClass('workflow-history-event')
                        .addClass('content-item')
                        .click(function() {
                            if(!isBlank(settings[id].onItemClick)) settings[id].onItemClick($(this));
                        }).dblclick(function() {
                            if(!isBlank(settings[id].onItemDblClick)) settings[id].onItemDblClick($(this));
                        });

                    let elemAction = $('<div></div>').appendTo(elemEvent)
                        .addClass('workflow-history-action');

                    $('<div></div>').appendTo(elemAction)
                        .addClass('workflow-history-action-icon')
                        .addClass('icon')
                        .addClass(icon)
                        .addClass('filled');

                    $('<div></div>').appendTo(elemAction)
                        .addClass('workflow-history-action-text')
                        .html(action.workflowTransition.title);
                        

                    $('<div></div>').appendTo(elemEvent)
                        .addClass('workflow-history-comment')
                        .html(action.comments);

                    $('<div></div>').appendTo(elemEvent)
                        .addClass('workflow-history-user')
                        .html(action.user.title);

                    $('<div></div>').appendTo(elemEvent)
                        .addClass('workflow-history-date')
                        .html(timeStamp.toLocaleDateString());

                }
            }
        }

        finishPanelContentUpdate(id);
        insertWorkflowHistoryDone(id, responses[0].data, responses[1].data);

    });

}
function insertWorkflowHistoryDone(id) {}
function insertWorkflowHistoryDataDone(id, history, item) {}



// Insert Workflow Action Dialog
function insertWorkflowTransitionDialog(link, descriptor, type, transition, callback) {

    appendOverlay(false);

    if(isBlank(type)) type = 'Item';

    let elemDialog        = $('#dialog-workflow-action');
    let elemDialogContent = $('#dialog-workflow-action-content');

    console.log(transition);

    if(elemDialog.length === 0) {

        elemDialog = $('<div></div>').appendTo($('body'))
            .addClass('dialog')
            .attr('id', 'dialog-workflow-action');

        $('<div></div>').appendTo(elemDialog)
            .addClass('dialog-header')
            .html('Perform Workflow Action');

        elemDialogContent = $('<div></div>').appendTo(elemDialog)
            .addClass('dialog-content')
            .attr('id', 'dialog-workflow-action-content');

        $('<div></div>').appendTo(elemDialogContent)
            .addClass('label')
            .html('Workflow Action');

        $('<div></div>').appendTo(elemDialogContent)
            .addClass('value')
            .attr('id', 'dialog-workflow-action-name');

        $('<div></div>').appendTo(elemDialogContent)
            .addClass('label')
            .html(type);       

        $('<div></div>').appendTo(elemDialogContent)
            .addClass('value')
            .attr('id', 'dialog-workflow-action-item');              

        $('<div></div>').appendTo(elemDialogContent)
            .addClass('label')
            .html('Current Status');

        $('<div></div>').appendTo(elemDialogContent)
            .addClass('value')
            .attr('id', 'dialog-workflow-current-status');

        $('<div></div>').appendTo(elemDialogContent)
            .addClass('label')
            .html('New Status');

        $('<div></div>').appendTo(elemDialogContent)
            .addClass('value')
            .attr('id', 'dialog-workflow-next-status');

        $('<div></div>').appendTo(elemDialogContent)
            .addClass('message')
            .attr('id', 'dialog-workflow-action-comment-required')
            .html('A comment is required for this action, please provide it below:');

        $('<div></div>').appendTo(elemDialogContent)
            .addClass('message')
            .attr('id', 'dialog-workflow-action-comment-optional')
            .html('A comment may optionally be provided');

        $('<textarea></textarea>').appendTo(elemDialogContent)
            .attr('id', 'dialog-workflow-action-comment')
            .attr('placeholder', 'Enter workflow action comment');

        $('<div></div>').appendTo(elemDialogContent)
            .addClass('message')
            .attr('id', 'dialog-workflow-action-notify-owner')
            .html('The ' + type + ' owner(s) will be notified about this status update by mail automatically');            

        let elemDialogFooter = $('<div></div>').appendTo(elemDialog)
            .addClass('dialog-footer');

        $('<div></div>').appendTo(elemDialogFooter)
            .addClass('button')
            .addClass('default')
            .html('Confirm')
            .click(function() {
                $('#dialog-workflow-action').hide();
                $.post('/plm/transition', {
                    link       : link,
                    transition : transition.__self__, 
                    comment    : $('#dialog-workflow-action-comment').val()
                }, function() {
                    $('#overlay').hide();
                    callback();
                });
            })

        $('<div></div>').appendTo(elemDialogFooter)
            .addClass('button')
            .html('Cancel')
            .click(function() {
                $('#dialog-workflow-action').hide();
                $('#overlay').hide();
            })

    }

    elemDialog.show()
        .removeClass('no-comment')
        .removeClass('optional-comment')
        .removeClass('required-comment')
        .removeClass('no-owner-notification');

    $('#dialog-workflow-action-name').html(transition.name);
    $('#dialog-workflow-action-item').html(descriptor);
    $('#dialog-workflow-current-status').html(transition.fromState.title);
    $('#dialog-workflow-next-status').html(transition.toState.title);
    $('#dialog-workflow-action-comment').val('');

    if(transition.comments == 'OPTIONAL') {
        elemDialog.addClass('optional-comment');
        $('#dialog-workflow-action-comment').focus();
    } else if(transition.comments == 'REQUIRED') {
        elemDialog.addClass('required-comment');
        $('#dialog-workflow-action-comment').focus();
    } else elemDialog.addClass('no-comment');

    if(!transition.sendEmail) {
        elemDialog.addClass('no-owner-notification');
    }

}



// Insert Revisions List
function insertRevisions(link, params) {
    
    if(isBlank(link)) return;

    const id = getPanelSettings('insertRevisions', params, { link : link });
    
    genPanelElements(id);    
    insertRevisionsDone(id);

    settings[id].load();

}
function insertRevisionsDone(id) {}
function insertRevisionsData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let params = {
        link        : settings[id].link,
        timestamp   : settings[id].timestamp
    }

    $.get('/plm/versions', params, function(response) {

        if(stopPanelContentUpdate(response, settings[id])) return;

        settings[id].columns = [];

        let items           = [];
        let columns         = [
            { displayName : 'Revision' , fieldId : 'revision'  },
            { displayName : 'Status'   , fieldId : 'status'    },
            { displayName : 'Lifecycle', fieldId : 'lifecycle' },
            { displayName : 'Effective', fieldId : 'effective' },
            { displayName : 'Item'     , fieldId : 'item'      },
        ]

        for(let column of columns) {
            if(includePanelTableColumn(column.fieldId, column.displayName, settings[id], settings[id].columns.length)) {
                settings[id].columns.push(column);
            }
        }

        for(let version of response.data.versions) {

            let contentItem = genPanelContentItem(settings[id], {
                link        : version.item.link, 
                title       : version.item.title,
                subtitle    : version.lifecycle.title
            });

            contentItem.data = [
                { fieldId : 'item'     , value : version.item.title       },
                { fieldId : 'revision' , value : version.version ?? 'WIP' },
                { fieldId : 'status'   , value : version.status           },
                { fieldId : 'lifecycle', value : version.lifecycle.title  },
                { fieldId : 'effective', value : version.effectivity.startDate ?? '--' },
            ];

            items.push(contentItem);

        }

        finishPanelContentUpdate(id, items);
        insertRelationshipsDataDone(id, response);

    })
    
}
function insertRevisionsDataDone(id, data) {}



// Insert Change Log
function insertChangeLog(link, params) {

    if(isBlank(link)) return;

    const id = getPanelSettings('insertChangeLog', params, { link : link });
    
    genPanelElements(id);   

    settings[id].layout = 'table';

    insertChangeLogDone(id);

    settings[id].load();

}
function insertChangeLogData(id) {

    settings[id].timestamp = startPanelContentUpdate(id);

    let params = {
        link      : settings[id].link,
        timestamp : settings[id].timestamp
    }

    let requests = [$.get('/plm/logs', params)];

    if(settings[id].headerLabel == 'descriptor') requests.push($.get('/plm/details', params));

    Promise.all(requests).then(function(responses) {

        if(stopPanelContentUpdate(responses[0], settings[id])) return;

        if(responses.length > 1) settings[id].descriptor = responses[1].data.title;

        let number      = 1;
        let elemContent = $('#' + id + '-content'); 
        let elemTable   = $('<table></table>').appendTo(elemContent).addClass('fixed-header').addClass('row-hovering');
        let elemTHead   = $('<thead></thead>');
        let elemTHRow   = $('<tr></tr>').appendTo(elemTHead);
        let elemTBody   = $('<tbody></tbody>').attr('id', id + '-tbody').appendTo(elemTable);
        let listUsers   = [];
        let listActions = [];
        let columns     = [ 'Date', 'User', 'Action', 'Details' ]
        let counter     = 0;

        if(settings[id].number) $('<th></th>').appendTo(elemTHRow).html('#').addClass('change-log-number');

        for(let column of columns) {
            if(includePanelTableColumn('', column, settings[id], counter++)) {
                $('<th></th>').appendTo(elemTHRow)
                    .addClass('col')
                    .html(column);
            }
        }

        if(settings[id].tableHeaders) elemTHead.appendTo(elemTable);

        for(let entry of responses[0].data) {

            let user        = entry.user.title;
            let action      = entry.action.shortName;
            let elemDetails = $('<div></div>').addClass('change-log-details');

            if((settings[id].usersIn.length === 0) || ( settings[id].usersIn.includes(user))) {
                if((settings[id].usersEx.length === 0) || (!settings[id].usersEx.includes(user))) {
                    if((settings[id].actionsIn.length === 0) || ( settings[id].actionsIn.includes(action))) {
                        if((settings[id].actionsEx.length === 0) || (!settings[id].actionsEx.includes(action))) {

                            if(!listUsers.includes(user)) listUsers.push(user);
                            if(!listActions.includes(action)) listActions.push(action);

                            let elemRow = $('<tr></tr>').appendTo(elemTBody)
                                .attr('data-filter-user', user)
                                .attr('data-filter-action', action)
                                .addClass('content-item').click(function() {
                                    if(!isBlank(settings[id].onItemClick)) settings[id].onItemClick($(this));                          
                                }).dblclick(function() {
                                    if(!isBlank(settings[id].onItemDblClick)) settings[id].onItemDblClick($(this));                          
                                });

                            if(settings[id].number) $('<td></td>').appendTo(elemRow).html(number++).addClass('change-log-number');

                            if(isBlank(entry.description)) {

                                for(let detail of entry.details) {

                                    $('<div></div>').appendTo(elemDetails)
                                        .append($('<span class="change-log-detail-field">' + detail.fieldName + '</span>'))
                                        .append('<span>changed from</span>')
                                        .append($('<span class="change-log-detail-old">' + detail.oldValue + '</span>'))
                                        .append('<span>to</span>')
                                        .append($('<span class="change-log-detail-new">' + detail.newValue + '</span>'));

                                }

                            } else elemDetails.append(entry.description);

                            counter = 0;

                            for(let column of columns) {

                                if(includePanelTableColumn('', column, settings[id], counter++)) {

                                    let elemCell = $('<td></td>').appendTo(elemRow);

                                    switch(column) {

                                        case 'Date': 
                                            let timeStamp = new Date(entry.timeStamp);
                                            elemCell.html(timeStamp.toLocaleDateString()).addClass('change-log-date');
                                            break;

                                        case 'User': 
                                            elemCell.html(entry.user.title).addClass('change-log-user');
                                            break;

                                        case 'Action': 
                                            elemCell.html(entry.action.shortName).addClass('change-log-action');
                                            break;

                                        case 'Details': 
                                            elemCell.append(elemDetails);
                                            break;

                                    }
        
                                }
                            }
                        }
                    }
                }
            }
        }

        sortArray(listUsers, 0);
        sortArray(listActions, 0);
        setPanelFilterOptions(id, 'user', listUsers);
        setPanelFilterOptions(id, 'action', listActions);
        finishPanelContentUpdate(id);
        insertChangeLogDataDone(id, responses[0]);
   
    });
    
}
function insertChangeLogDone(id) {}
function insertChangeLogDataDone(id, data) {}




// Open given item in main screen of app, insert given dom elements before if needed
function insertItemSummary(link, params) {

    if(isBlank(link)) return;

    const id = getPanelSettings('insertItemSummary', params, { link : link });
    
    genPanelElements(id);  
    
    // let id = isBlank(params.id) ? 'item' : params.id;
    // let selectedTab = (isBlank(settings[id])) ? '' : settings[id].selectedTab;

    // settings[id] = getPanelSettings('insertItemSummary', params, {}, [
    //     [ 'link', link ],
    //     [ 'className'       , ''    ],
    //     [ 'statesColors'    , []    ],
    //     [ 'surfaceLevel'    , null  ],
    //     [ 'toggleBodyClass' , ''    ],
    //     [ 'onClickClose'    , function(id, link) { } ],
    // ]);

    settings[id].wsId         = link.split('/')[4];
    settings[id].onClickClose = params.onClickClose || function(id, link) { };
    settings[id].afterCloning = params.afterCloning || function(id, link) { };
    settings[id].load         = function() { setItemSummaryData(id); }
    // settings[id].selectedTab = selectedTab;

    let elemItemTop = $('#' + id);

    if(elemItemTop.length === 0) {
        elemItemTop = $('<div></div>').appendTo('body')
            .attr('id', id)    
            .addClass('screen');
    } else elemItemTop.html('');

    if(settings[id].hideHeader) elemItemTop.addClass('no-header');

    elemItemTop.attr('data-link', settings[id].link)
        .addClass('item')
        .addClass('panel-top')
        .addClass('workspace-' + settings[id].wsId);

    if(isBlank(settings[id].surfaceLevel)) {

        settings[id].surfaceLevel = getSurfaceLevel(elemItemTop, false);

        if(settings[id].surfaceLevel === 'surface-level-0') {
            settings[id].surfaceLevel = 'surface-level-1';
            elemItemTop.addClass(settings[id].surfaceLevel);
        }

    } else {

        if(settings[id].surfaceLevel.indexOf('surface-level') !== 0) settings[id].surfaceLevel = 'surface-level-' + settings[id].surfaceLevel;
        elemItemTop.addClass(settings[id].surfaceLevel);

    }

    settings[id].contentSurfaceLevel = getMatchingContentSurfaceLevels(settings[id].surfaceLevel);

    if(!isBlank(settings[id]).className) elemItemTop.addClass(settings[id].className);

    let elemItemHeader          = $('#' + id + '-header');
    let elemItemTitle           = $('#' + id + '-title');
    let elemItemDescriptor      = $('#' + id + '-descriptor');
    let elemItemSubtitle        = $('#' + id + '-subtitle');
    let elemItemStatus          = $('#' + id + '-status');
    let elemItemSummary         = $('#' + id + '-summary');
    let elemItemControls        = $('#' + id + '-controls');
    let elemItemClose           = $('#' + id + '-close');
    let elemItemContent         = $('#' + id + '-content');
    let elemItemWorkflowActions = $('#' + id + '-workflow-actions');

    if(elemItemHeader.length     === 0) { elemItemHeader     = $('<div></div>').attr('id', id + '-header'    ).addClass('item-header'    ).addClass('panel-header'    ).appendTo(elemItemTop);      }
    if(elemItemTitle.length      === 0) { elemItemTitle      = $('<div></div>').attr('id', id + '-title'     ).addClass('item-title'     ).addClass('panel-title'     ).appendTo(elemItemHeader);   }
    if(elemItemDescriptor.length === 0) { elemItemDescriptor = $('<div></div>').attr('id', id + '-descriptor').addClass('item-descriptor').addClass('panel-title-main').appendTo(elemItemTitle);    }
    if(elemItemSubtitle.length   === 0) { elemItemSubtitle   = $('<div></div>').attr('id', id + '-subtitle'  ).addClass('item-subtitle'  ).addClass('panel-title-sub' ).appendTo(elemItemTitle);    }
    if(elemItemStatus.length     === 0) { elemItemStatus     = $('<div></div>').attr('id', id + '-status'    ).addClass('item-status'    ).addClass('panel-status'    ).appendTo(elemItemSubtitle); }
    if(elemItemSummary.length    === 0) { elemItemSummary    = $('<div></div>').attr('id', id + '-summary'   ).addClass('item-summary'   ).addClass('panel-summary'   ).appendTo(elemItemSubtitle); }
    if(elemItemControls.length   === 0) { elemItemControls   = $('<div></div>').attr('id', id + '-controls'  ).addClass('item-controls'  ).addClass('panel-controls'  ).appendTo(elemItemHeader);   }
    if(elemItemContent.length    === 0) { elemItemContent    = $('<div></div>').attr('id', id + '-content'   ).addClass('item-content'   ).addClass('panel-content'   ).appendTo(elemItemTop);      }

    elemItemDescriptor.html('');
        elemItemStatus.html('');
       elemItemSummary.html('');
       elemItemContent.html('');

    genPanelBookmarkButton  (id);
    genPanelCloneButton     (id);
    genPanelOpenInPLMButton (id);
    genPanelReloadButton    (id);
    genPanelMaximizeMinimize(id);

    if(settings[id].workflowActions) {
        if(elemItemWorkflowActions.length === 0) {
            elemItemWorkflowActions = $('<select></select>').prependTo(elemItemControls)
                .attr('id', id + '-workflow-actions')
                .addClass('item-workflow-actions')
                .addClass('button')
                .hide();
        }
    }

    if(elemItemClose.length === 0) { 
        if(!settings[id].hideCloseButton) {
            elemItemClose = $('<div></div>').appendTo(elemItemControls)
                .attr('id', id + '-close')
                .addClass('button')
                .addClass('icon')
                .addClass('icon-close')
                .click(function() {
                    if(isBlank(settings[id].toggleBodyClass))  $('#' + id).hide();
                    else $('body').removeClass(settings[id].toggleBodyClass);
                    settings[id].onClickClose(id, settings[id].link);
                });
        }
    }

    switch(settings[id].summaryLayout) {

        case 'dashboard':
            elemItemTop.addClass('with-panels');
            break;

        case 'tabs':
            $('<div></div>').attr('id', id + '-tabs').addClass('panel-tabs').appendTo(elemItemTop);
            elemItemTop.addClass('with-tabs').addClass('panel-top');
            elemItemContent.addClass(settings[id].contentSurfaceLevel);
            break;

        case 'sections':
            elemItemTop.addClass('with-sections').addClass('panel-top');
            elemItemContent.addClass('panel-sections');
            break;

    }

    if(settings[id].includeViewer) {
        $('<div></div>').attr('id', id + '-viewer').addClass('panel-viewer').appendTo(elemItemTop);
    }

    if(!isBlank(settings[id].headerTopLabel)) {
        $('#' + id).addClass('with-top-title');
        let elemTopTitle = $('#' + id + '-title-top');
        if(elemTopTitle.length === 0) {
            elemTopTitle = $('<div></div>').prependTo(elemItemTitle)
                .addClass('panel-title-top')
                .attr('id', id + '-title-top');
        }
        elemTopTitle.html(settings[id].headerTopLabel);
    }

    elemItemControls.show();

    if(settings[id].wrapControls) elemItemTop.addClass('wrap-controls');
    if(settings[id].hideSubtitle) elemItemTop.addClass('no-sub-title');

    insertItemSummaryDone(id);

    settings[id].load();

}
function setItemSummaryData(id) {

    settings[id].timestamp = new Date().getTime();

    // let elemItemDescriptor  = $('#' + id + '-descriptor').html('').addClass('animation');
    // let elemItemStatus      = $('#' + id + '-status').html('').addClass('animation');
    // let elemItemSummary     = $('#' + id + '-summary').html('').addClass('animation');
    let elemItemDescriptor  = $('#' + id + '-descriptor').html('');
    let elemItemStatus      = $('#' + id + '-status').html('');
    let elemItemSummary     = $('#' + id + '-summary').html('');
    
    $('#' + id + '-content').html('');
    $('#' + id + '-workflow-actions').hide();
    $('#' + id).show();

    let requests = [
        $.get('/plm/details'       , { link : settings[id].link, timestamp : settings[id].timestamp }),
        $.get('/plm/change-summary', { link : settings[id].link }),
        $.get('/plm/fields'        , { link : settings[id].link, useCache : settings[id].useCache }),
        $.get('/plm/tabs'          , { link : settings[id].link, useCache : settings[id].useCache })
    ];

    if((settings[id].bookmark) ) requests.push($.get('/plm/bookmarks'  , { link : settings[id].link }));
    if((settings[id].cloneable)) requests.push($.get('/plm/permissions', { link : settings[id].link }));

    Promise.all(requests).then(function(responses) {

        if(responses[0].params.timestamp == settings[id].timestamp) {
            if(responses[0].params.link === settings[id].link) {

                $('.animation').removeClass('animation');

                elemItemDescriptor.html(responses[0].data.title);

                if(isBlank(responses[0].data.currentState)) {
                    elemItemStatus.hide();
                } else {

                    let stateLabel   = responses[0].data.currentState.title;
                    let stateColor   = '#000';
                    let statesColors = settings[id].statesColors || settings[id].stateColors;

                    for(let statesColor of statesColors) {
                        if(isBlank(statesColor.states)) {
                            if(statesColor.state == stateLabel) {
                                stateColor = colors[statesColor.color];
                                stateLabel = statesColor.label;
                            }
                        } else if (statesColor.states.indexOf(stateLabel) > -1) {
                            if(!isBlank(statesColor.color)) {
                                if(typeof statesColor.color === 'string') stateColor = statesColor.color;
                                else stateColor = colors[statesColor.color];
                            }
                            if(!isBlank(statesColor.label)) stateLabel = statesColor.label;
                            break;
                        }
                    }

                    elemItemStatus.css('background-color', stateColor);
                    elemItemStatus.html(stateLabel);
        
                }

                if(responses[1].status !== 403) {

                    let dateCreated  = new Date(responses[1].data.createdOn);

                    let elemCreatedBy = $('<span></span>')
                        .attr('id', '#' + id + '-created-by')
                        .addClass('item-created-by')
                        .html(responses[1].data.createdBy.displayName);

                    let elemCreatedOn = $('<span></span>')
                        .attr('id', '#' + id + '-created-on')
                        .addClass('item-created-on')
                        .html(dateCreated.toLocaleDateString());

                    elemItemSummary.append('Created by ')
                        .append(elemCreatedBy)
                        .append(' on ')
                        .append(elemCreatedOn);

                    if(!isBlank(responses[1].data.lastModifiedBy)) {

                        let elemModifiedBy = $('<span></span>')
                            .attr('id', '#' + id + '-modified-by')
                            .addClass('item-modified-by')
                            .html(responses[1].data.lastModifiedBy.displayName);

                        let elemModifiedOn = $('<span></span>')
                            .attr('id', '#' + id + '-modified-on')
                            .addClass('item-modified-on')
                            .html(new Date(responses[1].data.lastModifiedOn).toLocaleDateString());

                        elemItemSummary.append('. Last modified by ')
                            .append(elemModifiedBy)
                            .append(' on ')
                            .append(elemModifiedOn);

                    }

                }

                setPanelBookmarkStatus(id, responses);
                setPanelCloneStatus(id, responses);

                if(settings[id].workflowActions) {
                    insertWorkflowActions(settings[id].link, {
                        id : id + '-workflow-actions',
                        onComplete : function() { settings[id].load() }
                    });
                }

                insertItemSummaryContents(id, responses[0].data, responses[2].data, responses[3].data);

            }
        }

    });

}
function insertItemSummaryContents(id, details, fields, tabs) {

    let elemItemContent = $('#' + id + '-content');
    let elemTabs        = $('#' + id + '-tabs');
    let tabsAccessible  = [];
    let tabLabels       = {};
    let isFirst         = true;

    if(elemTabs.length > 0) elemTabs.html('');

    for(let tab of tabs) {
        tabsAccessible.push(tab.workspaceTabName);
        tabLabels[tab.workspaceTabName] = isBlank(tab.name) ? tab.key : tab.name;
    }

    if(settings[id].includeViewer) {
        $('#' + id).addClass('includes-viewer');
        insertViewer(settings[id].link, {
            id : id + '-viewer'
        });
    } else {
        $('#' + id).removeClass('includes-viewer');
    }

    for(let content of settings[id].summaryContents) {

        if(isBlank(content.params)) content.params = {};

        let link         =  content.link || settings[id].link;
        let contentId    = (isBlank(content.params.id)) ? 'item-' + content.type : content.params.id;
        let className    = (isBlank(content.className)) ? settings[id].contentSurfaceLevel : content.className;
        let sectionClass = getClassificationSection(details.sections);
        let elemTop      = $('#' + contentId);
        
        content.params.id = contentId;

        if(!isBlank(content.link)) {
            if(content.link.indexOf('/') < 0) {
                link = getSectionFieldValue(details.sections, content.link, '', 'link');
            } else link = content.link;
        }

        if(settings[id].summaryLayout === 'sections') {
            content.params.headerToggle = true;
        }

        if(elemTop.length === 0) {
            elemTop = $('<div></div>').appendTo(elemItemContent)
                .attr('id', contentId)
                .addClass(className)
                .addClass('item-' + content.type.toLowerCase());
        }

        switch(content.type.toLowerCase()) {

            case 'details':
                if(tabsAccessible.includes('ITEM_DETAILS') || (!isBlank(content.params.link))) {
                    insertItemSummaryContentTab(id, contentId, tabLabels.ITEM_DETAILS, content.params, isFirst);  
                    insertDetails(link, content.params);
                }
                break;

            case 'classification':
                if(sectionClass.hasOwnProperty('link')) {
                    if(tabsAccessible.includes('ITEM_DETAILS') || (!isBlank(content.params.link))) {
                        insertItemSummaryContentTab(id, contentId, sectionClass.title, content.params, isFirst);  
                        insertItemClassification(link, content.params);
                    }
                }
                break;

            case 'similar-items':
                if(sectionClass.hasOwnProperty('link')) {
                    if(tabsAccessible.includes('ITEM_DETAILS') || (!isBlank(content.params.link))) {
                        insertItemSummaryContentTab(id, contentId, content.label, content.params, isFirst);
                        insertSimilarItems(link, content.params);
                    }
                }
                break;                

            case 'images':
                if(tabsAccessible.includes('ITEM_DETAILS') || (!isBlank(content.params.link))) {
                    let headerLabel = (isBlank(content.params.headerLabel)) ? 'Images' : content.params.headerLabel;
                    insertItemSummaryContentTab(id, contentId, headerLabel, content.params, isFirst);  
                    insertImages(link, content.params);
                }
                break;
            
            case 'attachments':
                if(tabsAccessible.includes('PART_ATTACHMENTS')) {
                    insertItemSummaryContentTab(id, contentId, tabLabels.PART_ATTACHMENTS, content.params, isFirst);          
                    insertAttachments(link, content.params);
                }
                break;

            case 'viewer':
                if(isBlank(content.params.fieldIdViewable)) {
                    if(tabsAccessible.includes('PART_ATTACHMENTS')) {
                        insertItemSummaryContentTab(id, contentId, 'Viewer', content.params, isFirst);
                        if(settings[id].summaryLayout !== 'tabs') insertViewer(settings[id].link, content.params);
                    }
                } else {
                    settings[id].linkViewable = getSectionFieldValue(details.sections, content.params.fieldIdViewable, '', 'link');
                    insertItemSummaryContentTab(id, contentId, 'Viewer', content.params, isFirst);
                    if(settings[id].summaryLayout !== 'tabs') insertViewer(settings[id].linkViewable, content.params);
                }
                break;

            case 'markup':
                if(tabsAccessible.includes('PART_ATTACHMENTS')|| (!isBlank(content.link))) {
                    insertItemSummaryContentTab(id, contentId, 'Markup', content.params, isFirst);          
                    insertViewerMarkups(contentId, settings[id].link, content.params, details.sections, fields);
                }      
                break;

            case 'bom':
                if(tabsAccessible.includes('BOM_LIST')|| (!isBlank(content.link))) {
                    insertItemSummaryContentTab(id, contentId, tabLabels.BOM_LIST, content.params, isFirst);          
                    insertBOM(link, content.params);
                }                
                break;

            case 'flat-bom':
                if(tabsAccessible.includes('BOM_LIST')) {
                    insertItemSummaryContentTab(id, contentId, 'Flat BOM', content.params, isFirst);          
                    insertFlatBOM(link, content.params);
                } 
                break;

            case 'parents':
                if(tabsAccessible.includes('BOM_WHERE_USED')) {
                    insertItemSummaryContentTab(id, contentId, tabLabels.BOM_WHERE_USED, content.params, isFirst);          
                    insertParents(link, content.params);
                } 
                break;

            case 'root-parents':
                if(tabsAccessible.includes('BOM_WHERE_USED')) {
                    insertItemSummaryContentTab(id, contentId, tabLabels.BOM_WHERE_USED, content.params, isFirst);          
                    insertRootParents(link, content.params);
                } 
                break;

            case 'grid':
                if(tabsAccessible.includes('PART_GRID')) {
                    insertItemSummaryContentTab(id, contentId, tabLabels.PART_GRID, content.params, isFirst);          
                    insertGrid(link, content.params);
                }
                break;

            case 'sourcing':
                if(tabsAccessible.includes('SOURCING')) {
                    insertItemSummaryContentTab(id, contentId, tabLabels.SOURCING, content.params, isFirst);          
                    insertSourcing(link, content.params);
                }
                break;

            case 'project':
                if(tabsAccessible.includes('PROJECT_MANAGEMENT')) {
                    insertItemSummaryContentTab(id, contentId, tabLabels.PROJECT_MANAGEMENT, content.params, isFirst);          
                    insertProject(link, content.params);
                }
                break;

            case 'relationships':
                if(tabsAccessible.includes('RELATIONSHIPS')) {
                    insertItemSummaryContentTab(id, contentId, tabLabels.RELATIONSHIPS, content.params, isFirst);          
                    insertRelationships(link, content.params);
                }
                break;

            case 'managed-items':
                if(tabsAccessible.includes('LINKEDITEMS')) {
                    insertItemSummaryContentTab(id, contentId, tabLabels.LINKEDITEMS, content.params, isFirst);          
                    insertManagedItems(link, content.params);
                }
                break;

            case 'change-processes':
                if(tabsAccessible.includes('WORKFLOW_REFERENCES')) {
                    insertItemSummaryContentTab(id, contentId, tabLabels.WORKFLOW_REFERENCES, content.params, isFirst);          
                    insertChangeProcesses(link, content.params);
                }
                break;

            case 'workflow-history':
                if(tabsAccessible.includes('WORKFLOW_ACTIONS')) {
                    insertItemSummaryContentTab(id, contentId, tabLabels.WORKFLOW_ACTIONS, content.params, isFirst);          
                    insertWorkflowHistory(link, content.params);
                }
                break;

            case 'change-log':
                if(tabsAccessible.includes('PART_HISTORY')) {
                    insertItemSummaryContentTab(id, contentId, tabLabels.PART_HISTORY, content.params, isFirst);          
                    insertChangeLog(link, content.params);
                }
                break;

        }

        isFirst = false;
    }

    if(elemTabs.length > 0) {
        let selectFirst = true;
        if(settings[id].saveTabSelection) {
            elemTabs.children().each(function() {
                if($(this).attr('data-content-id') === settings[id].selectedTab) {
                    selectFirst = false;
                    $(this).click();
                }
            });
        }
        if(selectFirst) elemTabs.children().first().click();

    }

    insertItemSummaryDataDone(id);

}
function insertItemSummaryContentTab(id, contentId, label, params, isFirst) {

    if(settings[id].summaryLayout !== 'tabs') return;

    let elemTabs = $('#' + id + '-tabs');
    let tabLabel = params.headerLabel || label;
    
    $('<div></div>').appendTo(elemTabs)
        .attr('data-content-id', contentId)
        .html(tabLabel)
        .click(function() {

            $(this).addClass('selected').siblings().removeClass('selected');
            $(this).css('background', 'var(--color-' + settings[id].contentSurfaceLevel + ')') ;
            $(this).siblings().css('background', 'none');

            let contentId    = $(this).attr('data-content-id');
            let elemContents = $('#' + id + '-content');

            settings[id].selectedTab = contentId;

            elemContents.children().each(function() {
                if($(this).attr('id') === contentId) {
                    $(this).removeClass('hidden');
                } else {
                    $(this).addClass('hidden');
                }
            });

            if(label === 'Viewer') {
                if(isBlank(settings[id].linkViewable)) insertViewer(settings[id].link, params);
                else insertViewer(settings[id].linkViewable, params);
            }

        });
    
    params.hideHeaderLabel = true;
    params.hidePanel       = !isFirst;

}
function insertItemSummaryContentPanel(elemTop, id, content, surfaceLevel) {

    let elemContentPanel = $('#' + id);
    
    if(elemContentPanel.length > 0) return;
    
    $('<div></div>').appendTo(elemTop)
        .attr('id', id)
        .addClass(surfaceLevel)
        .addClass('item-' + content.type.toLowerCase());

}
function insertItemSummaryDone(id) {}
function insertItemSummaryDataDone(id) {}
// ---------------------------------------------------------------------------------------------------------------------------
//  !! DO NOT MODIFY THIS FILE !!
// ---------------------------------------------------------------------------------------------------------------------------
//  IMPORTANT UPDATE OF DECEMBER 2025
//  In previous releases, you would have inserted your tenant name and clientId here
//  With the update of December 2025, these Ssettings were moved to a new file : environments.Js
//  PLEASE PROVIDE YOUR CONNECTIVITY SETTINGS IN THIS NEW FILE environment.js and not in here
// 
//  If you want to use this UX Server with multiple tenants, use copies of the environment.js file and store them
//  in folder /environments (i.e. /environments/adsktenant.js). After updating the setting these copies, 
//  you can then launch the server with a defined environment file like this:
//  npm start adsktenant 
// 
//  This settings.js file will be used by all instances of this UX Server that you launch, so do not modify it.
//  You can still adjust these settings by overwriting them in a custom file in folder /settings.
//  Use the file /settings/custom.js to provide your custom settings. This file should only contain the settings to be 
//  changed. During startup, the server will merge custom.js with settings.js to determine the right settings to use.
//  You can extend custom.js with additional settings - simply copy the given settings (tree) from settings.js and paste
//  it in custom.js. It is important to keep the full path of the settings starting with 'exports.' This is why the
//  custom.js file already contains the entry points for each application.
// 
//  The custom settings file also should be used to define the workspaceIds of your environment
// 
//  If you want to use this UX Server with multiple tenants and different settings, you can create multiple
//  copies of custom.js in folder /settings. The same can be done with the environment files in folder /environments.
//  Each environment file then refers to the custom settings file to use with the following parameter:
//  exports.settings = 'custom.js';
//  This allows you to reuse the same settings with multiple environments files. At the same time, you can also 
//  define dedicated settings files for each environment file if needed.
//  When starting the UX Server, you can then choose the environment file to use - which will then define the settings
//  file to use as well. For example, if you copied the file /environments/template.js to /environments/adsktenant.js, 
//  you can start with this file like this:
//  npm start adsktenant 
// ---------------------------------------------------------------------------------------------------------------------------



// ---------------------------------------------------------------------------------------------------------------------------
//  STANDARD WORKSPACE DEFINITION
// ---------------------------------------------------------------------------------------------------------------------------
exports.common = {

    workspaceIds : {

        // Product Development Workspaces
        changeOrders                 : 84,
        changeRequests               : 83,
        changeTasks                  : 80,
        designReviews                : 76,
        designReviewTasks            : 77,
        engineeringProjects          : 213,
        engineeringProjectActivities : 211,
        items                        : 57,
        qualityInspections           : 101,
        nonConformances              : 98,
        problemReports               : 82,
        requirementSpecifications    : 142,
        requirements                 : 143,
        requirementValidations       : 144,

        // Products & Projects Workspaces
        products               : 95,
        projects               : 86,
        projectTasks           : 90,

        // Supplier Collaboration Workspaces
        sparePartsRequests     : 241,
        supplierPackages       : 147,

        // Equipment Lifecycle Management Workspaces
        orderProjects          : 283,
        orderProjectDeliveries : 279,
        equipments             : 280,
        equipmentServices      : 284,
        serialNumbers          : 277,
        serializedItems        : 282

    },

    workspaces : {
        items : {
            defaultBOMView : 'Tree Navigator', // This BOM view should contain columns Descriptor, Item and BOM Quantity only
            fieldIdNumber  : 'NUMBER',
            fieldIdImage   : 'IMAGE'
        }
    },

    viewer : {
        numberProperties       : ['Part Number', 'Name', 'label', 'Artikelnummer', 'Bauteilnummer'],
        suffixPrimaryFile      : ['.iam.dwf', '.iam.dwfx', '.ipt.dwf', '.ipt.dwfx'],
        extensionsIncluded     : ['dwf', 'dwfx', 'nwd', 'ipt', 'stp', 'step', 'sldprt', 'pdf'],
        extensionsExcluded     : [],
        splitPartNumberBy      : ' v',
        splitPartNumberIndexes : [0],
        splitPartNumberSpacer  : '',
        backgroundColor        : [255, 255, 255, 255, 255, 255],
        cacheInstances         : true,
        cacheBoundingBoxes     : false,
        antiAliasing           : true,
        ambientShadows         : true,
        groundReflection       : false,
        groundShadow           : true,
        lightPreset            : 4,
        conversionAttempts     : 10,
        conversionDelay        : 3000,
        // boundingBoxMatch       : 'contained',
        standardFeatures       : {
            contextMenu   : false,
            cube          : false,
            orbit         : false,
            firstPerson   : false,
            camera        : false,
            measure       : true,
            section       : true,
            explodedView  : true,
            modelBrowser  : false,
            properties    : false,
            settings      : false,
            fullscreen    : true,
            markup        : false,
            tags          : false,
            listViews     : false,
            hide          : true,
            ghosting      : true,
            highlight     : true,
            boundingBox   : false,
            single        : true,
            fitToView     : true,
            reset         : true,
            views         : false,
            selectFile    : true
        }
    }

}



// ---------------------------------------------------------------------------------------------------------------------------
//  APPLICATION SETTINGS
// ---------------------------------------------------------------------------------------------------------------------------
// The config objects contains all settings required by all apps. 
// Each app has a specific property for it settings (ie. the MBOM editor uses config.mbom
// Make sure to restart your server after any change to these settings
exports.applications = {

    abom : {
        bomLabel      : 'Asset BOM',
        assetFieldIDs : {
            ebom          : 'ENGINEERING_BOM',
            abom          : 'ASSET_BOM',
            serialNumbers : 'SERIAL_NUMBERS_LIST'
        },
        assetItems : {
            workspaceId   : null, // uses common.workspaceIds per default
            workspaceName : 'Asset Item',
            bomViewName   : 'Default View',
            fieldIDs: {
                id        : 'ID',
                asset     : 'ASSET',
                number    : 'ITEM_NUMBER',
                item      : 'REFERENCE_ITEM',
                root      : 'REFERENCE_ITEM_ROOT',
                path      : 'REFERENCE_ITEM_PATH',
                endItem   : 'END_ITEM',
                sparePart : 'SPARE_PART',
                purchased : 'PURCHASED',
                serial    : 'SERIAL',
                supplier  : 'SUPPLIER',
            }
        },
        items : {
            bomViewName : 'Asset BOM Editor',
            fields : {
                sparePart     : { fieldId : 'SPARE_WEAR_PART', values : ['spare part', 'yes', 'y']     },
                serialNumber  : { fieldId : 'SERIAL_NUMBER'  , value  : true                           },
                purchasedPart : { fieldId : 'PDM_CATEGORY'   , values : ['purchased', 'purchased part']}
            }
        },
        orderProjectDeliveries : {
            workspaceId : null  // uses common.workspaceIds per default
        },
        viewerFeatures : {
            contextMenu   : false,
            cube          : false,
            orbit         : false,
            firstPerson   : false,
            camera        : false,
            measure       : true,
            section       : true,
            explodedView  : true,
            modelBrowser  : false,
            properties    : false,
            settings      : false,
            fullscreen    : false,
            markup        : false,
            hide          : true,
            ghosting      : true,
            highlight     : true,
            single        : true,
            fitToView     : true,
            reset         : true,
            views         : true,
            selectFile    : true
        }
    },

    classes : {
        fieldsIncluded : ['DESCRIPTOR', 'WORKSPACE', 'REVISION', 'CLASS_NAME'],
        panels : {
            insertItemSummary : {
                summaryLayout   : 'tabs',
                summaryContents : [ { 
                    type   : 'details', 
                    params : {
                        id               : 'details-details', 
                        collapseContents : true, 
                        hideHeader       : true,
                        layout           : 'narrow'
                    }
                },{
                    type   : 'attachments',
                    params : { 
                        id            : 'details-attachments', 
                        contentSize   : 's',
                        editable      : true , 
                        hideHeader      : true , 
                        singleToolbar : 'actions'
                    }
                }],
                openInPLM        : true,
                bookmark         : true,
                saveTabSelection : true
            }
        }
    },

    compare : {
        panels : {
            insertBOMLeft : {
                headerLabel       : 'descriptor',
                bomViewName       : 'Basic',
                fieldsIn          : ['Item', 'Revision', 'Quantity'],
                contentSize       : 'xs',
                hideDescriptorRev : true,
                useCache          : true,
                toggles           : true,
                search            : true,
                treePath          : true,
                openInPLM         : true,
            },
            insertBOMRight : {
                headerLabel       : 'descriptor',
                bomViewName       : 'Basic',
                fieldsIn          : ['Item', 'Revision', 'Quantity'],
                contentSize       : 'xs',
                hideDescriptorRev : true,
                useCache          : true,
                toggles           : true,
                search            : true,
                treePath          : true,
                openInPLM         : true,
            },   
            insertDetailsLeft  : {
                expandSections : ['Basic'],
                contentSize    : 'xs',
                narrowPanel    : true,
                openInPLM      : true,
                toggles        : true,
            },
            insertDetailsRight : {
                expandSections : ['Basic'],
                contentSize    : 'xs',
                narrowPanel    : true,
                openInPLM      : true,
                toggles        : true,
            },                     
            insertSearch : {
                headerLabel : 'Select BOM for Comparison',
                contentSize : 'xs',
                layout      : 'grid',
                limit       : 50,
                images      : true,
                tileCounter : true,
            },
            insertRevisions : {
                contentSize : 'xs',
                hideHeader  : true,
            },
            insertRecentItems : {
                contentSize   : 'xs',
                layout        : 'grid',
                hideHeader    : true,
            },
            insertBookmarks : {
                contentSize : 'xs',
                layout      : 'grid',
                hideHeader  : true,
            }
        },
        viewerFeatures : {
            settings     : false,
            fullscreen   : false,
            tags         : true,
            views        : true,
            selectFile   : false
        }
    },

    configurator : {
        wsIdConfigurationFeatures : '274',
        bomViewName               : 'Configurator',
        fieldIdFeatures           : 'FEATURES',
        fieldIdOptions            : 'OPTIONS',
        fieldIdInclusions         : 'INCLUSIONS',
        fieldIdExclusions         : 'EXCLUSIONS',
        fieldIdBOM                : 'MANUFACTURING_BOM',
        fieldIdBOMType            : 'CONFIGURATION_TYPE',
        stateFeatureApproved      : 'Approved',
        labelSingleOptions        : 'Single Options',
        valueAlternatives         : 'Alternatives',
        valueOptional             : 'Optional'
    },

    dashboard : [
      { // Problem Reports
        title      : 'Problem Reporting Dashboard',
        workspace  : 'problemReports',
        newHeader  : 'Create new Problem Report',
        newMessage : 'You encountered an issue? Help us improving our products by submitting a new problem report. This will inform our engineering team automatically.',
        className  : 'problem-report',
        contents   : [ 
            { type : 'workflow-history', params : { id : 'workflow-history' } },
            { type : 'details'         , params : { id : 'details', collapseContents : true, editable : true, toggles : true, singleToolbar : 'controls' } },
            { type : 'markup'          , params : { id : 'markup', fieldIdViewable : 'AFFECTED_ITEM', markupsImageFieldsPrefix : 'IMAGE_' } },
            { type : 'project'         , params : { id : 'project', createViewerImageFields : ['IMAGE_1'] , headerLabel : 'Tasks', editable : true, singleToolbar : 'controls', openInPLM : true, openOnDblClick : false, multiSelect : false, createWorkspaceIds : ['80'], createHeaderLabel : 'New Task', disconnectButtonLabel : ''} },
            { type : 'attachments'     , params : { id : 'attachments', editable : true, headerLabel : 'Files', singleToolbar : 'controls', layout : 'list', tileSize : 'xs' } }
        ],
        icon            : 'icon-problem',
        fieldIdSubtitle : 'DESCRIPTION',
        progress : [
            { label : 'New',         color : 'red',    states : ['Create'] },
            { label : 'Analysis',    color : 'yellow', states : ['Review', 'Technical Analysis'] },
            { label : 'Improvement', color : 'yellow', states : ['CAPA in progress', 'Change Request in progress'] },
            { label : 'Completed',   color : 'green',  states : ['Completed'] }
        ]
    },{ // Change Requests
        title     : 'Change Requests Management',
        workspace : 'changeRequests',
        className : 'change-request',
        contents  :   [ 
            { type : 'details'         , params : { id : 'details', collapseContents : true, editable : true, toggles : true, singleToolbar : 'controls' } },
            { type : 'attachments'     , params : { id : 'attachments', editable : true, headerLabel : 'Files', singleToolbar : 'controls', layout : 'list', tileSize : 'xs' } },
            { type : 'managed-items'   , params : { id : 'managed-items', editable : true, columnsIn : [ 'Item', 'Lifecycle', 'Problem Description', 'Proposed Change'], openInPLM : true } },
            { type : 'workflow-history', params : { id : 'workflow-history' } }
        ],
        icon     : 'icon-workflow',
        progress : [
            { label : 'Planning',    color : '#000000',     states : ['Create']  },
            { label : 'Review',      color : 'red',    states : ['Review & Impact Analysis', 'Peform Tasks', 'Change Control Board Review']  },
            { label : 'In Work',     color : 'yellow', states : ['Change Order in progress']   },
            { label : 'Completed',   color : 'green',  states : ['Completed'] }
        ]
    },{ // Change Orders
        title     : 'Change Orders Dashboard',
        workspace : 'changeOrders',
        newHeader  : 'Create new Change Order',
        newMessage : 'Initiate a new Change Order involving the engineering team by providing the key information below first.',
        className  : 'change-order',
        contents   : [ 
            { type : 'details'     , params : { id : 'details', collapseContents : true, editable : true, toggles : true, singleToolbar : 'controls', expandSections : ['Summary'] } },
            { type : 'attachments' , params : { id : 'attachments', editable : true, headerLabel : 'Files', singleToolbar : 'controls', layout : 'list', tileSize : 'xs' } },
            { type : 'viewer'      , params : { id : 'viewer', fieldIdViewable : 'AFFECTED_ITEM' } },
            { type : 'project'     , params : { id : 'project', headerLabel : 'Change Tasks', createViewerImageFields : ['IMAGE_1'] , editable : true, openInPLM : true, openOnDblClick : true, multiSelect : false, createWorkspaceIds : ['80'], createHeaderLabel : 'New Task', createToggles : true, createHideSections : true, createContextItemField : 'CHANGE_ORDER', createFieldsIn : ['TITLE', 'DESCRIPTION', 'ASSIGNEE', 'TARGET_COMPLETION_DATE', 'IMAGE_1', 'CHANGE_ORDER'] } },
        ],
        icon            : 'icon-markup',
        fieldIdSubtitle : 'DESCRIPTION',
        progress : [
            { label : 'Preparation'    , color : 'blue'  , states : ['Preparation'] },
            { label : 'Change Action'  , color : 'yellow', states : ['Perform Change', 'Results Review'] },
            { label : 'Change Review'  , color : 'red'   , states : ['Change Control Board Review', 'External Review'] },
            { label : 'Acknowledgement', color : 'green' , states : ['Released'] },
            { label : 'Completed'      , color : 'green' , states : ['Implemented'] }
        ]
    },{ // Change Tasks
        title     : 'Change Tasks Dashboard',
        workspace : 'changeTasks',
        className : 'change-task',
        contents  : [ 
            { type : 'details'         , params : { id : 'details', expandSections : ['Task Details', 'Follow-Up & Status Updates'], editable : true, toggles : true, singleToolbar : 'controls' } },
            { type : 'attachments'     , params : { id : 'attachments', editable : true, headerLabel : 'Files', singleToolbar : 'controls', layout : 'row', contentSize : 'l' } },
            { type : 'grid'            , params : { id : 'grid', editable : true, headerLabel : 'Efforts'} },
            { type : 'relationships'   , params : { id : 'relationships', headerLabel : 'Deliverables', editable : true, columnsIn : [ 'Item', 'Lifecycle', 'Problem Description', 'Proposed Change'], openInPLM : true } },
            { type : 'workflow-history', params : { id : 'workflow-history' } }
        ],
        icon     : 'icon-mow',
        progress : [
            { label : 'Planned',      color : '#000000',     states : ['Planned' ]},
            { label : 'New',          color : 'red',    states : ['Assigned']},
            { label : 'In Work',      color : 'yellow', states : ['In Work' ]},
            { label : 'Owner Review', color : 'green',  states : ['On Hold', 'Review']},
            { label : 'Done',         color : '#000000',     states : ['Completed']}
        ]
    },{ // Non Conformances
        title     : 'Non Conformances Tracking Dashboard',
        workspace : 'nonConformances',
        className : 'non-conformance',
        contents  : [ 
            { type : 'workflow-history', params : { id : 'workflow-history' } },
            { type : 'details'         , params : { id : 'details', collapseContents : true, editable : true, toggles : true, singleToolbar : 'controls' } },
            { type : 'markup'          , params : { id : 'markup', fieldIdViewable : 'NONCONFORMING_ITEM', markupsImageFieldsPrefix : 'IMAGE_' } },
            { type : 'attachments'     , params : { id : 'attachments', editable : true, headerLabel : 'Files', singleToolbar : 'controls', layout : 'list', tileSize : 'xs' } }
        ],
        icon            : 'icon-rules',
        fieldIdSubtitle : 'DESCRIPTION',
        progress : [
            { label : 'New',         color : 'red',    states : ['Identification In Progress'] },
            { label : 'Analysis',    color : 'yellow', states : ['Under Review'] },
            { label : 'Improvement', color : 'yellow', states : ['Disposition In Progress', 'CAPA In Progress'] },
            { label : 'Closed',      color : 'green',  states : ['Closed'] }
        ]
    },{ // Project Tasks
        title     : 'Project Tasks Management',
        workspace : 'projectTasks',
        className : 'project-task',
        contents  : [ 
            { type : 'workflow-history', className : 'surface-level-1', params : { id : 'workflow-history' } },
            { type : 'details'         , className : 'surface-level-1', params : { id : 'details', collapseContents : true, editable : true, toggles : true, singleToolbar : 'controls' } },
            { type : 'grid'     , className : 'surface-level-1', params : { id : 'grid', editable : true, headerLabel : 'Efforts', singleToolbar : 'controls' } },
            { type : 'relationships'     , className : 'surface-level-1', params : { id : 'relationships', editable : true, headerLabel : 'Deliverables', singleToolbar : 'controls', layout : 'list', tileSize : 'xs' } },
            { type : 'attachments'     , className : 'surface-level-1', params : { id : 'attachments', editable : true, headerLabel : 'Files', singleToolbar : 'controls', layout : 'list', tileSize : 'xs' } }
        ],
        icon : 'icon-layers',
        progress : [
            { label : 'Planning',    color : 'red',    states : ['Planning']  },
            { label : 'Assigned',    color : 'red',    states : ['Assigned']  },
            { label : 'In Work',     color : 'yellow', states : ['In Work']   },
            { label : 'Review',      color : 'green',  states : ['Review']    },
            { label : 'Completed',   color : 'green',  states : ['Completed'] }
        ]
    },{ // Supplier Packages
        title     : 'Supplier Collaboration Platform',
        workspace : 'supplierPackages',
        className : 'supplier-package',
        contents  : [ 
            { type : 'details'    , className : 'surface-level-1', params : { id : 'details', collapseContents : true, editable : true, toggles : true, singleToolbar : 'controls' } },
            { type : 'attachments', className : 'surface-level-1', params : { id : 'attachments', editable : true, headerLabel : 'Files', singleToolbar : 'controls', layout : 'list', tileSize : 's' } },
            { type : 'grid'       , className : 'surface-level-1', params : { id : 'grid', editable : true, headerLabel : 'Line Items', singleToolbar : 'controls' } },
        ],
        icon : 'icon-workflow',
        progress : [
            { label : 'Planning',      color : 'red',     states : ['Requested']  },
            { label : 'In Progress',   color : 'yellow',  states : ['In Work', 'Clarification']   },
            { label : 'Completed',     color : 'green',   states : ['Completed'] }
        ]
    }],

    editor : {
        requirements : {
            labels : {
                appTitle    : 'Requirements Editor',
                newTitle    : 'New Requirements Structure Creation',
                addExisting : 'Add From Library'
            },
            wsMain   : {
                workspaceId      : null,   // uses common.workspaceIds.requirements per default
                workspaceName    : 'Requirements',
                fieldIdSubtitle  : 'REQUIREMENT_SPECIFICATION',
                bomViewName      : 'Editor',  // This view must contain all fields listed in the next settings (copyFromTemplate, advancedFields, itemsLocked, itemsReused)
                copyFromTemplate : [ 'TITLE', 'DESCRIPTION' ],
                advancedFieldIds : [ 'MATERIAL_COST', 'TOOLING_COST', 'EFFORT', 'TEST_PROCEDURE', 'EXPECTED_RESULT', 'SUCCESS_CRITERIA' ],
                itemsLocked      : { fieldId : 'LIBRARY_REQUIREMENT', value : 'true', title : 'Library requirements are locked' },
                itemsReused      : { fieldId : 'REUSED', value : 'true', title : 'This requirement is referenced by other requirements as well' },
                newDefaultValues : [
                    [ 'TYPE', { link : '/api/v3/lookups/CUSTOM_LOOKUP_REQUIREMENT_TYPES/options/34' } ],
                ]
            },
            wsContexts : [{
                workspace : 'products', // uses common.workspaceIds.products per default,
                fieldIds  : {
                    link  : 'REQUIREMENTS',  // Field in context workspaces referencing the Requirements Structure
                    title : 'DESCRIPTOR'     // Title field being used as default title for the new root element
                }
            },{
                workspace : 'equipments', // uses common.workspaceIds.equipments per default,
                fieldIds  : {
                    link  : 'REQUIREMENT_SPECIFICATION',  // Field in context workspaces referencing the Requirements Structure
                    title : 'TITLE'    // Title field being used as default title for the new root element
                }
            }],
            panels : {
                insertLandingSearch         : { // Defines Search panel in Landing Page
                    workspacesIn : ['Requirements']
                },
                insertLandingWorkspaceViews : { // Defines Workspaces Views panel in Landing Page
                    headerLabel : 'Workspace Requirements'
                },
                insertLandingBookmarks      : { // Defines Bookmarks panel in Landing Page
                    reload       : true,
                    workspacesIn : ['Requirements']
                },
                insertTemplates     : { // Uses insertResults to show the list of available templates when creating a new structure
                    contentSize     : 'xs',
                    layout          : 'grid',
                    tileIcon        : 'icon-template',
                    hideHeader      : true,
                    useCache        : true,
                    filters         : [{
                        field       : 'TYPE', 
                        type        : '0',
                        comparator  : 'is',
                        value       : 'Template'
                    }]
                },
                insertBOM           : { // Inserts the tree navigation to the left
                    headerLabel     : 'Navigator',
                    fieldsIn        : ['Title'],
                    contentSize     : 's',
                    pathTitle       : 'dynamic',
                    hideTreeHeader  : true,
                    hideDescriptor  : true,
                    search          : true,
                    toggles         : true,
                    openInPLM       : true,
                    treePath        : true
                },
                insertDetails       : { // Displays selected item's details in side panel
                    headerLabel     : 'descriptor',
                    expandSections  : ['Basic','KPIs & Latest Validation'],
                    singleToolbar   : 'actions',
                    contentSize     : 's',
                    toggles         : true,
                    editable        : true,
                    narrowPanel     : true,
                    expandSections  : [ 'Assessment', 'Cost & Effort' ],
                    sectionsIn      : [ 'Basic', 'Details', 'Assessment', 'Cost & Effort' ]
                },
                insertAttachments   : { // Displays selected item's attachments in side panel
                    headerLabel     : 'descriptor',
                    singleToolbar   : 'controls',
                    contentSize     : 's',
                    filterByType    : true,
                    editable        : true,
                },
                insertRelationships : { // Displays selected item's relationships in side panel
                    headerLabel     : 'descriptor',
                    singleToolbar   : 'controls',
                    contentSize     : 's',
                    filterByType    : true,
                },
                insertChangeLog     : { // Displays selected item's change log in side panel
                    headerLabel     : 'descriptor',
                    singleToolbar   : 'controls',
                    contentSize     : 's',
                    filterByType    : true,
                },
                insertWorkspaceSearch : { // Defines Search panel when adding entries from the library
                    tileIcon           : 'icon-problem',
                    openSelectedInPLM  : true,
                    searchLatestOnly   : true,
                    searchReleasedOnly : true,
                },
                insertWorkspaceViews  : { // Defines Workspace Views panel when adding entries from the library
                    openSelectedInPLM  : true,
                },                
                insertBookmarks       : { // Defines Bookmarks panel when adding entries from the library
                    contentSize        : 'xs',
                    openSelectedInPLM  : true,
                },
                insertRecentItems     : { // Defines Recently Viewed panel when adding entries from the library
                    contentSize        : 'xs',
                    openSelectedInPLM  : true,
                }
            }
        }
    },

    explorer : {
        workspaces : {
            problemReports   : { 
                workspaceId         : null,  // uses common.workspaceIds per default
                fieldIdImage        : 'IMAGE_1',
                fieldIdAffectedItem : 'AFFECTED_ITEM'
            },   
            supplierPackages : { 
                workspaceId  : null  // uses common.workspaceIds per default
            },   
        },
        panels : {
            insertBOM : {
                headerLabel      : 'BOM',
                bomViewName      : 'Details',
                fieldsEx         : ['Number'],
                contentSizes     : ['s', 'm', 'l', 'xs', 'xxs'],
                saveButtonLabel  : 'Save Changes',
                singleToolbar    : 'controls',
                downloadFiles    : true,
                downloadRequests : 5,
                downloadFormats  : [
                    { label : 'PDF'   , filter : ['.pdf']         , tooltip : '' },
                    { label : 'STEP'  , filter : ['.step', '.stp'], tooltip : 'File suffix stp and step will be taken into account' },
                    { label : 'Office', filter : ['.docx', '.doc', 'xls', 'xlsx', 'ppt', 'pptx'], tooltip : 'This will download all files with suffix doc, docx, xls, xlsx, ppt and pptx' },
                ],
                useCache        : true,
                toggles         : true,
                goThere         : true,
                search          : true,
                editable        : true,
                multiSelect     : true,
                treePath        : true,
                counters        : true,
                viewerSelection : true,
            },
            insertDetails : { 
                sectionsEx      : ['AML Summary', 'Sourcing Summary', 'Others'],
                expandSections  : ['Basic'],
                fieldsEx        : ['ACTIONS'],
                narrowPanel     : true,
                useCache        : true,
                reload          : true,
                bookmark        : true,
                openInPLM       : true,
                toggles         : true,
                editable        : true,
            },
            insertAttachments : {
                layout        : 'row',
                extensionsEx  : ['.dwf', '.dwfx'],
                singleToolbar : 'controls',
                filterByType  : true,
                search        : false,
                reload        : false,
                editable      : true,
            },
            insertChangeProcesses : {
                headerLabel             : 'Processes', 
                createHeaderLabel       : 'Create Problem Report',
                createButtonLabel       : 'Create new PR',
                createPerformTransition : 'SUBMIT',
                singleToolbar           : 'controls',
                useCache                : true,
                filterByWorkspace       : true,
                reload                  : false,
                editable                : true,
                reload                  : true,
                openInPLM               : true,
                openOnDblClick          : true,
            },
            createSupplierPackage : {
                headerLabel       : 'Create New Supplier Package',
                fieldsEx          : ['SUBMITTAL_DATE'],
                contextItemsField : 'SHARED_ITEMS',
                hideSections      : true,
                firstSectionOnly  : true,
            }
        },
        sharedCache : 'Employees',
        kpiDrillDown : true,        
        kpis : [
            // ------------------------------------------------------------------------------------------------------------------
            // Use the following parameters to define the KPIs:
            //  - fieldId       : Field / selectable containing the value of the KPI
            //  - sortBy        : value (numeric value), label (text being displayed) or count (item count). Default is count
            //  - sortDirection : ascending or descending. Default is descending
            //  - digits        : in case of float fields, defines digits to be displayed in bars (default is 2)
            //  - title         : Label being displayed as KPI title
            //  - type          : non-empty (validates if value is set or not), value, days
            // ------------------------------------------------------------------------------------------------------------------
            { id : 'status', title : 'Status', fieldId : 'STATUS', type : 'value', style : 'counters', data : [
                { value : 'Superseded', color : 0, vector : 'red'    },
                { value : 'Unreleased', color : 2, vector : 'yellow' },
                { value : 'Working'   , color : 2, vector : 'yellow' },
                { value : 'Latest'    , color : 4, vector : 'green'  }
            ]},   
            { id : 'lifecycle', title : 'Lifecycle', fieldId : 'LIFECYCLE', type : 'value', style : 'counters', data : [
                { value : 'Working',     color : 0, vector : 'red'    },
                { value : 'Pre-Release', color : 2, vector : 'yellow' },
                { value : 'Production',  color : 4, vector : 'green'  }
            ]},
            { id : 'change', title : 'Pending Change', fieldId : 'WORKING_CHANGE_ORDER', type : 'non-empty', style : 'counters', data : [
                { value : 'Yes', color : 0, vector : 'red'   },
                { value : 'No' , color : 4, vector : 'green' }
            ]},
            { id : 'change-order', title : 'Change Orders', fieldId : 'WORKING_CHANGE_ORDER', type : 'value',  style : 'bars',  data : [] },
            { id : 'revision', title : 'Revision', fieldId : 'REVISION', type : 'value', style : 'bars', data : [] },
            { id : 'release-date', title : 'Release Date', fieldId : 'RELEASE_DATE', type : 'days', style : 'bars', data : [], sortBy : 'value', sortDirection : 'ascending' },
            { id : 'type', title : 'Type', fieldId : 'TYPE', type : 'value', style : 'bars', data : [] },
            { id : 'class-name', title : 'Class', fieldId : 'CLASS_NAME', type : 'value', style : 'bars', data : [] },
            { id : 'pdm-category', title : 'PDM Category', fieldId : 'PDM_CATEGORY', type : 'value', style : 'bars', data : [] },
            { id : 'pdm-location', title : 'PDM Location', fieldId : 'PDM_LOCATION', type : 'value', style : 'bars', data : [] },
            { id : 'pdm-last-modification-date', title : 'PDM Last Modification', fieldId : 'PDM_LAST_MODIFICATION_DATE', type : 'days', style : 'bars', data : [], sortBy : 'value', sortDirection : 'ascending' },
            { id : 'responsible-designer', title : 'Responsible Designer', fieldId : 'RESPONSIBLE_DESIGNER', type : 'value', style : 'bars', data : [] },
            { id : 'spare-part', title : 'Spare Part', fieldId : 'SPARE_WEAR_PART', type : 'value', style : 'counters', data : [
                { value : '-'         , color : 0, vector : 'red'    },
                { value : 'Wear Part' , color : 2, vector : 'yellow' },
                { value : 'Spare Part', color : 4, vector : 'green'  }
            ]},
            { id : 'make-or-buy', title : 'Make or Buy', fieldId : 'MAKE_OR_BUY', type : 'value', style : 'counters', data : [
                { value : 'Buy' , color : 0, vector : 'red'    },
                { value : '-'   , color : 2, vector : 'yellow' },
                { value : 'Make', color : 4, vector : 'green'  }
            ]},
            { id : 'vendor', title : 'Vendor', fieldId : 'VENDOR', type : 'value', style : 'bars', data : [] },
            { id : 'country', title : 'Country', fieldId : 'COUNTRY', type : 'value', style : 'bars', data : [] },
            { id : 'long-lead-time', title : 'Long Lead Time', fieldId : 'LONG_LEAD_TIME', type : 'value', style : 'counters', data : [
                { value : 'Yes' , color : 0, vector : 'red'    },
                { value : '-'   , color : 2, vector : 'yellow' },
                { value : 'No'  , color : 4, vector : 'green'  }
            ]},
            { id : 'has-pending-packages', title : 'Has Pending Packages', fieldId : 'HAS_PENDING_PACKAGES', type : 'value', style : 'counters', data : [
                { value : 'Yes' , color : 0, vector : 'red'    },
                { value : '-'   , color : 2, vector : 'yellow' },
                { value : 'No'  , color : 4, vector : 'green'  }
            ]},
            { id : 'weight', title : 'Weight', fieldId : 'ITEM_WEIGHT', fieldType : 'Float', type : 'value', style : 'bars', data : [], sortBy : 'value', sortDirection : 'descending', digits : 3 },
            { id : 'material', title : 'Material', fieldId : 'MATERIAL', type : 'value', style : 'bars', data : [] },
            { id : 'reach', title : 'REACH', fieldId : 'REACH', type : 'value', style : 'bars', data : [
                { value : 'Not Compliant' , color : 0, vector : 'red'    },
                { value : 'Unknown'       , color : 1, vector : 'yellow' },
                { value : 'Not Validated' , color : 2, vector : 'yellow' },
                { value : 'Not Required'  , color : 3, vector : 0        },
                { value : 'Compliant'     , color : 4, vector : 'green'  }
            ] },
            { id : 'rohs', title : 'RoHS', fieldId : 'ROHS', type : 'value', style : 'bars', data : [
                { value : 'Not Compliant' , color : 0, vector : 'red'    },
                { value : 'Unknown'       , color : 1, vector : 'yellow' },
                { value : 'Not Validated' , color : 2, vector : 'yellow' },
                { value : 'Not Required'  , color : 3, vector : 0        },
                { value : 'Compliant'     , color : 4, vector : 'green'  }
            ]},
            { id : 'carbon-emissions', title : 'Carbon Emissions', fieldId : 'CARBON_EMISSIONS', type : 'value', style : 'bars', data : [], sortBy : 'value', sortDirection : 'descending' },
            { id : 'quality-inspection-required', title : 'Quality Inspection Required', fieldId : 'INSPECTION_REQUIRED', type : 'value', style : 'counters', data : [
                { value : 'Yes' , color : 0, vector : 'red'   },
                { value : '-'   , color : 2, vector : 'yellow' },
                { value : 'No'  , color : 4, vector : 'green'  }
            ]},
            { id : 'quality-inspection-result', title : 'Latest Quality Inspection Result', fieldId : 'LATEST_QI_RESULT', type : 'value', style : 'bars', data : [
                { value : '-'          , color : 3, vector : 3        },
                { value : 'FAIL'       , color : 0, vector : 'red'    },
                { value : 'In Progress', color : 2, vector : 'yellow' },
                { value : 'PASS'       , color : 4, vector : 'green'  }
            ]},
        ],
        viewerFeatures: {
            views : true,
        }
    },

    impactanalysis : {
        fieldIdStockQuantity              : 'STOCK_QUANTITY',
        fieldIdNextProductionOrderQantity : 'NEXT_PO_QUANTITY',
        fieldIdPendingSupplies            : 'PENDING_SUPPLIES',
        fieldIdProductionOrdersData       : 'PO_DATA',
        viewerFeatures: {
            contextMenu   : false,
            cube          : false,
            orbit         : false,
            firstPerson   : false,
            camera        : false,
            measure       : true,
            section       : true,
            explodedView  : true,
            modelBrowser  : false,
            properties    : false,
            settings      : false,
            fullscreen    : true,
            markup        : false,
            hide          : true,
            ghosting      : true,
            highlight     : true,
            single        : true,
            fitToView     : true,
            reset         : true,
            views         : true,
            selectFile    : true
        }
    },
    
    insights : {
        hideUserNames      : false,
        maxLogEntries      : 500000, // The total number of log entries being processed. Increasing this value may impact performance.
        maxEventLogEntries : 10000, // Set this to 0 in order to disable the Event Log tab overall; a maximum of 50.000 gets applied anyway
        usersExcluded      : ['Administrator', 'Import User', 'Job User', 'Integration User'],
        workspacesExcluded : ['Approval Lists', 'Change Approval Templates', 'Checklist Templates', 'Project Templates']
    },

    instances : {
        assets : {
            workspaceId : null,   // uses common.workspaceIds.assets per default
            fieldIdBOM  : 'ENGINEERING_BOM',
            fieldIdECAD : 'ELECTRICAL_BOM'
        },
        landingHeader     : 'Select From Exsiting Assets',
        bomViewName       : 'Instance Editor',
        exportFileName    : 'Serial Numbers',
        tabs : [{
            label       : 'Serial Numbers',
            fieldId     : 'SERIAL_NUMBERS_LIST',
            workspaceId : null, // uses common.workspaceIds.serialNumbers per default
            colorIndex  : 1,
            bomIcon     : 'icon-tag',
            fieldsIn    : ['Serial #', 'Installation Date', 'Item Title', 'Rev', '#', 'Instance Path'],
            fieldsList  : {
                partNumber   : 'NUMBER',
                title        : 'ITEM_TITLE',
                revision     : 'ITEM_REV',
                path         : 'LOCATION',
                instanceId   : 'INSTANCE_ID',
                instancePath : 'INSTANCE_PATH',
                boundingBox  : 'BOUNDING_BOX'
            },
            groupBy : 'NUMBER',
            sortOrder : [
                { sortBy : 'INSTANCE_ID', sortType : 'integer', sortDirection : 'ascending' },
                { sortBy : 'LOCATION'   , sortType : 'string' , sortDirection : 'ascending' }
            ],            
            filter      : {
                fieldId : 'SERIAL_NUMBER',
                value   : true
            }
        // },{            
        //     label       : 'Motors',
        //     fieldId     : 'MOTORS_LIST',
        //     workspaceId : 276,
        //     colorIndex  : 5,
        //     bomIcon     : 'icon-motor',
        //     fieldsIn    : ['Serial #', 'Installation Date', 'Item Title', 'Rev', '#', 'Instance Path'],
        //     fieldsList  : {
        //         partNumber   : 'NUMBER',
        //         title        : 'ITEM_TITLE',
        //         revision     : 'ITEM_REV',
        //         path         : 'LOCATION',
        //         instanceId   : 'INSTANCE_ID',
        //         instancePath : 'INSTANCE_PATH',
        //         boundingBox  : 'BOUNDING_BOX'
        //     },
        //     groupBy     : 'NUMBER',
        //     sortOrder : [
        //         { sortBy : 'INSTANCE_ID', sortType : 'integer', sortDirection : 'ascending' },
        //         { sortBy : 'LOCATION'   , sortType : 'string' , sortDirection : 'ascending' }
        //     ],
        //     filter      : {
        //          fieldId : 'INSTANCE_TYPE',
        //          value   : 'Motor'
        //     }
        // },{
        //     label       : 'Sensors',
        //     fieldId     : 'SENSORS_LIST',
        //     workspaceId : 277,
        //     colorIndex  : 7,
        //     bomIcon     : 'icon-sensor',
        //     fieldsIn    : ['Serial #', 'Installation Date', 'Item Title', 'Rev', '#', 'Instance Path'],,
        //     fieldsList  : {
        //         partNumber   : 'NUMBER',
        //         title        : 'ITEM_TITLE',
        //         revision     : 'ITEM_REV',
        //         path         : 'LOCATION',
        //         instanceId   : 'INSTANCE_ID',
        //         instancePath : 'INSTANCE_PATH',
        //         boundingBox  : 'BOUNDING_BOX'
        //     },
        //     groupBy     : 'NUMBER',
        //     sortOrder : [
        //         { sortBy : 'INSTANCE_ID', sortType : 'integer', sortDirection : 'ascending' },
        //         { sortBy : 'LOCATION'   , sortType : 'string' , sortDirection : 'ascending' }
        //     ],
        //     filter      : {
        //          fieldId : 'INSTANCE_TYPE',
        //          value   : 'Sensor'
        //     }
        // },{
        //     label       : 'Control Elements',
        //     fieldId     : 'CONTROL_ELEMENTS_LIST',
        //     workspaceId : 278,
        //     colorIndex  : 9,
        //     bomIcon     : 'icon-gears',
        //     fieldsIn    : ['Serial #', 'Installation Date', 'Item Title', 'Rev', '#', 'Instance Path'],
        //     fieldsList  : {
        //         partNumber   : 'NUMBER',
        //         title        : 'ITEM_TITLE',
        //         revision     : 'ITEM_REV',
        //         path         : 'LOCATION',
        //         instanceId   : 'INSTANCE_ID',
        //         instancePath : 'INSTANCE_PATH',
        //         boundingBox  : 'BOUNDING_BOX'
        //     },
        //     groupBy     : 'NUMBER',
        //     sortOrder : [
        //         { sortBy : 'INSTANCE_ID', sortType : 'integer', sortDirection : 'ascending' },
        //         { sortBy : 'LOCATION'   , sortType : 'string' , sortDirection : 'ascending' }
        //     ],
        //     filter      : {
        //          fieldId : 'INSTANCE_TYPE',
        //          value   : 'Control Element'
        //     }           
        }],
        // ecad : {
        //     fieldsList : {
        //         partNumber : 'NUMBER',
        //         locaton    : 'LOCATION',
        //         tag        : 'TAG',
        //         category   : 'CATEGORY'
        //     },
        //     fieldsIn : ['Title', 'Location', 'Tag', 'Vendor', 'MPN', 'Category']
        // },
        viewerFeatures : {
            contextMenu   : false,
            cube          : false,
            orbit         : false,
            firstPerson   : false,
            camera        : false,
            measure       : true,
            section       : true,
            explodedView  : true,
            modelBrowser  : false,
            properties    : false,
            settings      : false,
            fullscreen    : true,
            markup        : true,
            hide          : true,
            ghosting      : true,
            highlight     : true,
            single        : true,
            fitToView     : false,
            reset         : true,
            views         : true,
            selectFile    : false
        }
    },

    matrix : {
        'equipment-requirements' : {
            labels : {
                applicationTitle : 'Requirements Validation Dashboard',
                buttonCreateNew : {
                    label : 'New Requirement Validation',
                    title : 'Click to create new Requirement Validation process'
                },
                latestColumnTitle : 'Latest Result'
            },
            context : {
                fieldIdTree    : 'REQUIREMENT_SPECIFICATION', // This single picklist field is used to determine the root element of the tree
                // fieldIdColumns : 'REQUIREMENT_VALIDATIONS',   // This multi  picklist field is used to determine the items driving the columns
            },
            columns : {
                fieldIds : {
                    title    : 'ID',
                    subtitle : 'TITLE',
                    sort     : 'TARGET_DATE_2',
                    context  : 'EQUIPMENT'         // Picklist field to set upon new item creation
                },
                search : { // Define a search defining the columns if context.fieldIdColumns should not be used
                    workspaceId       : 144,
                    fieldIdContext    : 'EQUIPMENT',
                    additionalFilters : []
                },
                sortDirection : 'descending',
                grid : {
                    fieldIdLink   : 'BASE_REQUIREMENT',
                    fieldIdLabel  : 'RESULT',
                    defaults      : [
                        { fieldId : 'RESULT', value : '/api/v3/lookups/CUSTOM_LOOKUP_REQUIREMENT_TEST_RESULT/options/1'}
                    ],
                    fieldMapping : [
                        { grid : 'TEST_PROCEDURE'  , source : 'TEST_PROCEDURE'   },
                        { grid : 'EXPECTED_RESULT' , source : 'EXPECTED_RESULT'  },
                        { grid : 'SUCCESS_CRITERIA', source : 'SUCCESS_CRITERIA' }
                    ]
                }
            },
            statusDefinition : {
                failure : { type : 'failure', className : 'failure', value : 'Failed'   },
                missing : { type : 'missing', className : 'missing', value : 'Missing', },
                pending : { type : 'pending', className : 'pending', value : 'Pending'  },
                success : { type : 'success', className : 'success', value : 'Success'  },
                partial : { type : 'partial', className : 'partial', value : 'Conditional Success' },
            },
            panels : {
                insertBOM            : { // Tree display on left hand side
                    headerLabel       : 'descriptor',
                    placeholder       : 'Find Requirement',
                    bomViewName       : 'Validation Planning',
                    fieldsIn          : ['Descriptor', 'Revision'],
                    parentSelectsChildren : 'All Levels',
                    contentSize       : 'xs',
                    multiSelect       : true,
                    openSelectedInPLM : true,
                    search            : true,
                    toggles           : true,
                    treePath          : true,
                },
                insertDetails        : { // Details panel display of tree elmement
                    headerLabel    : 'descriptor',
                    expandSections : ['Basic'],
                    bookmark       : true,
                    openInPLM      : true,
                    toggles        : true,
                },
                insertItemSummary    : { // Details panel display of matrix column element
                    bookmark         : true,
                    hideSubtitle     : true,
                    openInPLM        : true,
                    reload           : true,    
                    saveTabSelection : true,    
                },
                insertGridRowDetails : { // Details panel display of matrix cell element ( = grid row)
                    headerLabel : 'descriptor',
                    fieldsEx    : [ 'Status', 'Step' ],
                    narrowPanel : true,
                    openInPLM   : true,
                    reload      : true
                },
                insertCreate         : { // Create dialog invoked from header toolbar
                    headerLabel  : 'New Requirement Validation',
                    sectionsIn   : ['Summary'],
                    fieldsEx     : [ 'REPETITION', 'FINAL_RESULT' ],
                    cancelButton : true,
                    hideSections : true
                }
            }
        },
        'product-requirements' : {
            labels : {
                applicationTitle : 'Requirements Validation Dashboard',
                buttonCreateNew : {
                    label : 'New Requirement Validation',
                    title : 'Click to create new Requirement Validation process'
                },
                latestColumnTitle : 'Latest Result'
            },
            context : {
                fieldIdTree    : 'REQUIREMENTS',            // This single picklist field is used to determine the root element of the tree
                fieldIdColumns : 'REQUIREMENT_VALIDATIONS', // This multi  picklist field is used to determine the items driving the columns
            },
            columns : {
                fieldIds : {
                    title    : 'ID',
                    subtitle : 'TARGET_DATE_2',
                    sort     : 'TARGET_DATE_2'
                },
                search : { // Define a search defining the columns if context.fieldIdColumns should not be used
                    workspaceId       : 144,
                    fieldIdContext    : 'PRODUCT',
                    additionalFilters : []
                },
                sortDirection : 'descending',
                grid : {
                    fieldIdLink   : 'BASE_REQUIREMENT',
                    fieldIdLabel  : 'RESULT',
                    defaults      : [
                        { fieldId : 'RESULT', value : '/api/v3/lookups/CUSTOM_LOOKUP_REQUIREMENT_TEST_RESULT/options/1'}
                    ],
                    fieldMapping : [
                        { grid : 'TEST_PROCEDURE'  , source : 'TEST_PROCEDURE'   },
                        { grid : 'EXPECTED_RESULT' , source : 'EXPECTED_RESULT'  },
                        { grid : 'SUCCESS_CRITERIA', source : 'SUCCESS_CRITERIA' }
                    ]
                }
            },
            statusDefinition : {
                failure : { type : 'failure', className : 'failure', value : 'Failed'   },
                missing : { type : 'missing', className : 'missing', value : 'Missing', },
                pending : { type : 'pending', className : 'pending', value : 'Pending'  },
                success : { type : 'success', className : 'success', value : 'Success'  },
                partial : { type : 'partial', className : 'partial', value : 'Conditional Success' },
            },
            panels : {
                insertBOM            : { // Tree display on left hand side
                    headerLabel       : 'descriptor',
                    placeholder       : 'Find Requirement',
                    bomViewName       : 'Validation Planning',
                    fieldsIn          : ['Descriptor', 'Revision'],
                    contentSize       : 'xs',
                    multiSelect       : true,
                    openSelectedInPLM : true,
                    search            : true,
                    toggles           : true,
                    treePath          : true,
                },
                insertDetails        : { // Details panel display of tree elmement
                    headerLabel    : 'descriptor',
                    expandSections : ['Basic'],
                    bookmark       : true,
                    toggles        : true,
                },
                insertItemSummary    : { // Details panel display of matrix column element
                    bookmark         : true,
                    hideSubtitle     : true,
                    openInPLM        : true,
                    reload           : true,    
                    saveTabSelection : true,  
                },
                insertGridRowDetails : { // Details panel display of matrix cell element ( = grid row)
                    headerLabel : 'descriptor',
                    fieldsEx    : [ 'Status', 'Step' ],
                    narrowPanel : true,
                    openInPLM   : true,
                    reload      : true
                },
                insertCreate         : { // Create dialog invoked from header toolbar
                    headerLabel  : 'New Requirement Validation',
                    sectionsIn   : ['Summary'],
                    hideSections : true
                }
            }
        },
        'requirement' : {
            labels : {
                applicationTitle : 'Requirements Validation Dashboard',
                buttonCreateNew : {
                    label : 'New Requirement Validation',
                    title : 'Click to create new Requirement Validation process'
                },
                latestColumnTitle : 'Latest Result'
            },
            // context : {   // Disabled as started from tree root element
            //     fieldIdTree    : 'TOP_LEVEL_REQUIREMENT',            // This single picklist field is used to determine the root element of the tree
            //     fieldIdColumns : '', // This multi  picklist field is used to determine the items driving the columns
            // },
            columns : {
                fieldIds : {
                    title    : 'ID',
                    context  : 'REQUIREMENT_SPECIFICATION',
                    subtitle : 'TITLE',
                    sort     : 'TARGET_DATE_2'
                },
                search : { // Define a search defining the columns if context.fieldIdColumns should not be used
                    workspaceId       : 144,
                    fieldIdTree       : 'REQUIREMENT_SPECIFICATION',
                    fieldIdContext    : 'REQUIREMENT_SPECIFICATION',
                    additionalFilters : []
                },
                sortDirection : 'descending',
                grid : {
                    fieldIdLink   : 'BASE_REQUIREMENT',
                    fieldIdLabel  : 'RESULT',
                    defaults      : [
                        { fieldId : 'RESULT', value : '/api/v3/lookups/CUSTOM_LOOKUP_REQUIREMENT_TEST_RESULT/options/1'}
                    ],
                    fieldMapping : [
                        { grid : 'TEST_PROCEDURE'  , source : 'TEST_PROCEDURE'   },
                        { grid : 'EXPECTED_RESULT' , source : 'EXPECTED_RESULT'  },
                        { grid : 'SUCCESS_CRITERIA', source : 'SUCCESS_CRITERIA' }
                    ]
                }
            },
            statusDefinition : {
                failure : { type : 'failure', className : 'failure', value : 'Failed'   },
                missing : { type : 'missing', className : 'missing', value : 'Missing', },
                pending : { type : 'pending', className : 'pending', value : 'Pending'  },
                success : { type : 'success', className : 'success', value : 'Success'  },
                partial : { type : 'partial', className : 'partial', value : 'Conditional Success' },
            },
            panels : {
                insertBOM            : { // Tree display on left hand side
                    headerLabel       : 'descriptor',
                    placeholder       : 'Find Requirement',
                    bomViewName       : 'Validation Planning',
                    fieldsIn          : ['Descriptor', 'Revision'],
                    contentSize       : 'xxs',
                    multiSelect       : true,
                    openSelectedInPLM : true,
                    search            : true,
                    toggles           : true,
                    treePath          : true,
                },
                insertDetails        : { // Details panel display of tree elmement
                    headerLabel    : 'descriptor',
                    expandSections : ['Basic'],
                    bookmark       : true,
                    toggles        : true,
                },
                insertItemSummary    : { // Details panel display of matrix column element
                    bookmark         : true,
                    hideSubtitle     : true,
                    openInPLM        : true,
                    reload           : true,    
                    saveTabSelection : true,  
                },
                insertGridRowDetails : { // Details panel display of matrix cell element ( = grid row)
                    headerLabel : 'descriptor',
                    fieldsEx    : [ 'Status', 'Step' ],
                    narrowPanel : true,
                    openInPLM   : true,
                    reload      : true
                },
                insertCreate         : { // Create dialog invoked from header toolbar
                    headerLabel  : 'New Requirement Validation',
                    sectionsIn   : [ 'Summary' ],
                    fieldsEx     : [ 'REPETITION', 'FINAL_RESULT' ],
                    cancelButton : true,
                    hideSections : true
                }
            }
        }        
    },

    mbom : {
        workspaceEBOM : {
            workspaceId : null, // uses common.workspaceIds.items per default
            bomView     : 'MBOM Transition',
            depth       : 10,
            fieldIDs    : {
                mbom         : 'MBOM',
                makeOrBuy    : 'MAKE_OR_BUY',
                number       : 'NUMBER',
                type         : 'TYPE',
                category     : 'PDM_CATEGORY',
                code         : 'PROCESS_CODE',
                endItem      : 'END_ITEM',
                matchesMBOM  : 'MATCHES_MBOM',
                ignoreInMBOM : 'IGNORE_IN_MBOM',
                lastMBOMSync : 'LAST_MBOM_SYNC',
                lastMBOMUser : 'LAST_MBOM_USER'
            }
        },
        workspaceMBOM : {
            workspaceId : null, // uses common.workspaceIds.items per default
            bomView     : 'MBOM Transition',
            depth       : 10,
            fieldIDs    : {
                ebom         : 'EBOM',
                number       : 'NUMBER',
                title        : 'TITLE',
                isProcess    : 'IS_PROCESS',
                type         : 'TYPE',
                category     : 'PDM_CATEGORY',
                code         : 'PROCESS_CODE',
                ebomRoot     : 'EBOM_ROOT_ITEM',
                lastMBOMSync : 'LAST_MBOM_SYNC',
                lastMBOMUser : 'LAST_MBOM_USER',
            },
            bomFieldIDs : {
                makeOrBuy  : 'BOM_MAKE_OR_BUY',
                isEBOMItem : 'IS_EBOM_ITEM',
            }
        },
        mbomRoot : {
            fieldsToCopy : [
                { ebom : 'TITLE'      , mbom : 'TITLE'       },
                { ebom : 'DESCRIPTION', mbom : 'DESCRIPTION' }
            ],
            defaultValues : [
                [ 'TYPE', { link : '/api/v3/lookups/CUSTOM_LOOKUP_ITEM_TYPES/options/34' } ],
            ]
        },
        mbomTemplates : {
            filters : [{field : 'TITLE', type : '0', comparator : 'contains' , value : 'MBOM Template' }],
            paramsList : {
                headerLabel : 'Available Templates',
                layout      : 'list',
                contentSize : 'xxs',
                autoClick   : true,
                openInPLM   : true,
                search      : true
            },
            paramsPreview : {
                bomViewName    : 'MBOM Transition',      
                headerLabel    : 'descriptor',
                contentSize    : 'xs', 
                fieldsIn       : ['PROCESS_CODE', 'QUANTITY'],
                hideTreeNumber : true,
            }
        },
        newProcessDefaults : [ 
            //['TYPE',        { link : '/api/v3/lookups/CUSTOM_LOOKUP_ITEM_TYPES/options/34'      }],
            //['MAKE_OR_BUY', { link : '/api/v3/lookups/CUSTOM_LOOKUP_ITEM_MAKE_OR_BUY/options/2' }] 
        ],
        matchNewProcessNumber : true,
        switchEBOMRevision    : 'no',      // no | working | latest
        picklistIDMakeOrBuy   : 'CUSTOM_LOOKUP_ITEM_MAKE_OR_BUY',
        labelInsertNode       : 'Add Process',
        pinEBOMItemsInMBOM    : true,
        suffixMBOMNumber      : '-M',
        predefinedSearchesInAddItems : [
            { title : 'Purchased Parts', fieldId : 'MAKE_OR_BUY', value : 'Buy'       },
            { title : 'Packaging Parts', fieldId : 'TYPE'       , value : 'Packaging' },
            { title : 'Processes'      , fieldId : 'TYPE'       , value : 'Process'   }
        ],
        sectionsInCreateForm : [ 'Basic', 'Technical Details' ],
        displayOptions : {
            bomColumnNumber  : true,
            bomColumnCode    : true,
            bomColumnMakeBuy : true,
            tabDisassemble   : true,
            tabOperations    : true,
            excelExport      : true
        },
        panels : {
            itemDetailsPanel : {  // Based on insertItemSummary
                summaryLayout   : 'tabs',
                summaryContents : [ { 
                    type   : 'details', 
                    params : {
                        id               : 'details-details', 
                        collapseContents : true, 
                        hideHeader       : true,
                        layout           : 'narrow'
                    }
                },{
                    type   : 'attachments',
                    params : { 
                        id               : 'details-attachments', 
                        contentSize      : 's',
                        editable         : true, 
                        reload           : true, 
                        uploadScreenshot : true, 
                        singleToolbar    : 'controls'
                    }
                }],
                hideSubtitle     : true,
                hideCloseButton  : true,
                openInPLM        : true,
                bookmark         : true,
                saveTabSelection : true
            },
            listSuppliers : { // Based on insertSourcing
                headerLabel : 'Suppliers',
                reload      : true,
                openInPLM   : true,
                layout      : 'table',
                fieldsEx    : [ 'Manufacturer Part Number' ]
            },
            listOperations : { // Based on insertGrid
                headerLabel      : 'List of Operations',
                editable         : true,
                hideButtonLabels : true,
                reload           : true,
                multiSelect      : true,
                openInPLM        : true,
                useCache         : true,
                singleToolbar    : 'controls'                
            }
        },
        viewerFeatures : {
            markup        : true,
            highlight     : false,
            views         : false,
            selectFile    : true
        }
    },

    mep : {
        labels : {
            appTitle                   : 'M/E/P Editor',
            btnSyncMCAD                : 'Sync',
            btnSyncECAD                : 'Sync',
            syncMCAD                   : 'Synchronize Mechanical BOM',
            tooltipAlignMissing        : 'There is no ECAD item assigned',
            tooltipAlignDiffer         : 'This instanced is mapped to an ECAD item, but properties are different',
            tooltipAlignMAtch          : 'This instance is mapped to a matching ECAD item',
            tooltipECADOnly            : 'This item exists in ECAD only',
            tooltipMissing             : 'Does not exist in mapping table',
            tooltipMatchingTag         : 'Entry with matching tag has been found',
            tooltipMatchDiff           : 'Entry with matching tag and location has been found, but properties differ',
            tooltipMatch               : 'Exact match is available',
            messageNoProductionBOM     : 'The Production BOM has not been created yet. Click the button below to generate the initial Production BOM from the Mechanical BOM. This process will also generate template BOM nodes defined in settings.',
            buttonGeneratePBOM         : 'Generate Initial Production BOM',
            dashboardTitleCounters          : 'M/E Part Types Counters',
            dashboardTitleOverall : 'Comparison M/E Overall',
            dashboardTitleTypes   : 'Comparison M/E by Part Type',

        }, 
        workspaces : {
            context : {
                workspaceId : null, // uses common.workspaceIds.equipments per default
                fieldIds : {
                    mcad : 'MECHANICAL_BOM',  // Field in context workspace referencing the Mechanical BOM
                    ecad : 'ELECTRICAL_BOM',  // Field in context workspace referencing the Electrical BOM
                    pbom : 'PRODUCTION_BOM',  // Field in context workspace referencing the Production BOM
                }            
            },
            items : {
                fieldIds : {
                    type : 'TYPE'
                }
            },
            processes : {
                workspaceId : 274, 
            } 
        },     
        types : {
            common : [
                { label : 'Motors'          , value : 'Motors'           },
                { label : 'Sensors'         , value : 'Sensors'          },
                { label : 'Control Elements', value : 'Control Elements' },
            ],
            mcad : [],
            ecad : [
                { label : 'Cables', value : 'Cables' }
            ]
        },
        pBOMTemplate : [
            { number : 500, data : {
                    'TITLE' : 'Cables',
                    'TYPE'  : 'Cables'
                }
            },{ 
                number : 900, data : {
                    'TITLE' : 'Accessories',
                    'TYPE'  : 'Accessories'
                }
            }
        ],
        panels : { 
            landingBookmarks : {
                headerLabel       : 'Favorites',
                contentSize       : 'xs',
                layout            : 'list',
                workspacesIn      : [ 'Equipments' ],
                openSelectedInPLM : true
            },
            landingViews : {
                headerLabel       : 'Workspace Equipments',
                openSelectedInPLM : true
            },
            landingSearch : {
                headerLabel       : 'Search for Equipment',
                openSelectedInPLM : true
            },
            bomMCAD : { // Configure Mechanical BOM display based on insertBOM
                headerLabel       : 'Mechanical BOM',
                bomViewName       : 'MEP Editor',
                contentSize       : 'xs',
                fieldsIn          : [ 'Descriptor', 'Type', 'Rev', 'Qty'],
                search            : true,
                openSelectedInPLM : true,
                collapseContents  : true,
                hideDescriptorRev : true,
                collapseContents  : true,
                toggles           : true,
                hideTreeColumns   : true,
                treePath          : true,
            },
            // alignmentGrids : {
            //     contentSizes      : ['xs', 's', 'm', 'xxs'],
            //     textNoData        : 'No items found. Use the button Snyc in Mechanical BOM panel to update this table.',
            //     autoSave          : true,
            //     collapseContents  : false,
            //     counters          : false,
            //     editable          : true,
            //     hideHeader        : true,
            //     multiSelect       : true,
            //     reload            : true,
            //     search            : false,
            //     filterEmpty       : false,
            //     filterBySelection : true,
            //     toggles           : true,
            //     hideButtonCreate  : true,
            //     hideButtonClone   : true,
            //     openInPLM         : true
            // },       
            bomECAD : {
                headerLabel     : 'Electrical BOM',
                bomViewName     : 'MEP Editor',
                bomViewSelector : false,
                fieldsIn        : [ 'Location', 'Number', 'Title', 'Type', 'Rev', 'Qty', 'BMK' ],
                contentSize     : 'xs',
                groupBy         : 'LOCATION',
                expandRefDes    : 'BMK',
                search          : true,
                dragable        : true,
                compareRefDesAgainst : 'Qty'
            },   
            bomEditor : {
                headerLabel  : 'Production BOM',
                bomViewName  : 'PBOM Editor',
                expandRefDes : 'BOM BMK',
                contentSize   : 'xs',
                reload        : true,
                dropable      : true,
                openInPLM     : true,
                editable      : true,
                editStructure : true,
                toggles       : true,
                search        : true,
                compareRefDesAgainst : 'Quantity'
            },
            filesECAD : {
                contentSize      : 'xxs',
                collapseContents : true,
                editable         : true,
                reload           : true,
                openInPLM        : true,
                search           : true
            },    
            processes : { // Inserts related processes using insertResults
                headerLabel    : 'Related Processes',
                contentSize    : 'xs',
                fieldsIn       : [ 'TITLE', 'WF_CURRENT_STATE', 'ASSIGNEE', 'HIGH_PRIORITY', 'RESPONSIBLE_USER' ],
                expandContents : 'managed-items',
                expandSettings : {
                    hideHeader : true
                },
                maximizeMinimize  : true,
                openSelectedInPLM : true,
                search            : true,
                charts            : true,
                filtering         : true,
                grouping          : true,
                sorting           : true
            },
            itemDetails : {
                layout         : 'narrow',
                expandSections : [ 'Basic', 'Equipment Configuration' ],
                singleToolbar  : 'actions',
                contentSize    : 'xs',
                openInPLM      : true,
                toggles        : true,
                narrowPanel    : true
            }, 
        },
        viewerFeatures : {
            views      : true,
            selectFile : false,
            views : false
        },
        exportFileName : 'Mechatronic Components',
        mappingTables : {
            fieldIds  : { // Field IDs required for the alignment in all related grids defined in types property
                id           : 'ID',
                tag          : 'TAG',
                partNumber   : 'PART_NUMBER',
                title        : 'TITLE',
                rootMCAD     : 'MCAD_ROOT',
                linkMCAD     : 'MCAD_ITEM',
                locMCAD      : 'MCAD_LOCATION',
                rootECAD     : 'ECAD_ROOT',
                linkECAD     : 'ECAD_ITEM',
                locECAD      : 'ECAD_LOCATION',
                locViewer    : 'VIEWER_LOCATION',
                manufacturer : 'MANUFACTURER',
                mpn          : 'MPN',
                instanceId   : 'INSTANCE_ID',
                boundingBox  : 'BOUNDING_BOX',
                linkECADBOM  : 'LINK_ECAD_BOM',
            },
            types : [{        
                label       : 'Motors',
                fieldId     : 'MOTORS_LIST',
                workspaceId : 439,
                colorIndex  : 1,
                icon        : 'icon-motor',
                fieldsIn    : [ 'Power Supply', 'Serial #', 'Installation Date' ],
                filter      : { fieldId : 'ME_CLASS', value : 'Motors' }
            },{
                label       : 'Sensors',
                fieldId     : 'SENSORS_LIST',
                workspaceId : 440,
                colorIndex  : 9,
                icon        : 'icon-sensor',
                fieldsIn    : [ 'Serial #' ],
                filter      : { fieldId : 'ME_CLASS', value : 'Sensors' }
            },{
                label       : 'Control Elements',
                fieldId     : 'CONTROL_ELEMENTS_LIST',
                workspaceId : 441,
                colorIndex  : 5,
                icon        : 'icon-gears',
                fieldsIn    : [ 'Serial #', 'Installation Date' ],
                filter      : { fieldId : 'ME_CLASS', value : 'Control Elements' }           
            // },{
            //     label       : 'Mechatronic Components',
            //     fieldId     : 'MECHATRONIC_COMPONENTS',
            //     workspaceId : 373,
            //     colorIndex  : 5,
            //     icon        : 'icon-cpu',
            //     fieldsIn    : ['Serial #', 'Installation Date', 'Item Title', 'Rev', '#', 'Instance Path'],
            //     fieldsList  : {
            //         partNumber   : 'NUMBER',
            //         title        : 'ITEM_TITLE',
            //         revision     : 'ITEM_REV',
            //         path         : 'LOCATION',
            //         instanceId   : 'INSTANCE_ID',
            //         instancePath : 'INSTANCE_PATH',
            //         boundingBox  : 'BOUNDING_BOX'
            //     },
            //     groupBy     : 'NUMBER',
            //     sortOrder : [
            //         { sortBy : 'INSTANCE_ID', sortType : 'integer', sortDirection : 'ascending' },
            //         { sortBy : 'LOCATION'   , sortType : 'string' , sortDirection : 'ascending' }
            //     ],
            //     filter      : {
            //          fieldId : 'ME_CLASS',
            //          value   : ''
            //     }           
            }],            
        },
        ecadBOM : {
            fieldIds : {
                location     : 'LOCATION',
                tag          : 'TAG',
                item         : 'ITEM',
                number       : 'NUMBER',
                title        : 'TITLE',
                manufacturer : 'MANUFACTURER',
                mpn          : 'MPN',
                class        : 'CLASS',
                partNumber   : 'PART_NUMBER',
                linkMapping  : 'LINK_MAPPING'
            }
        }
    },

    mrp : {
        labels : {
            tabMakeBuyDefiniton     : 'Make/Buy Definition',
            tabProcurementBOM       : 'Procurement BOM',
            tabProductionBOM        : 'Production BOM',
            tabProcurementProcesses : 'Procurement Processes',
            tabProductionOrders     : 'Production Orders',
            actionSetDefaults       : 'Set Default Procurement Types',
            actionSaveMBDefinition  : 'Save Make / Buy Changes',
            columnProcurementType   : 'Procurement Type'
        },
        contextFieldIds : {
            engineeringBOM : 'ENGINEERING_BOM',
            procurementBOM : 'PROCUREMENT_BOM',
            productionBOM  : 'PRODUCTION_BOM'
        },
        workspaces : {
            items : {
                fieldIds : {
                    makeBuy : 'MAKE_OR_BUY'
                }
            },
            procurementBOMs : {
                fieldIds : {
                    context : 'EQUIPMENT'
                },
                grid : {
                    fieldIds : {
                        item     : 'ITEM',
                        revision : 'ITEM_REV',
                        root     : 'ITEM_ROOT',
                        number   : 'ITEM_NUMBER',
                        qtyEBOM  : 'QUANTITY_REQUIRED',
                        dateEBOM : 'BOM_DATE'
                    },
                    mapping : [
                        { from : 'TITLE'       , to : 'ITEM_TITLE'  },
                        { from : 'LEAD_TIME'   , to : 'LEAD_TIME'   },
                        { from : 'PDM_CATEGORY', to : 'PDM_CATEGORY'},
                        { from : 'SUPPLIER'    , to : 'SUPPLIER'    }
                    ]
                },
                newDefaultValues : []
            },
            productionBOMs : {
                fieldIds : {
                    context : 'EQUIPMENT'
                },       
                grid : {
                    fieldIds : {
                        item     : 'ITEM',
                        revision : 'ITEM_REV',
                        root     : 'ITEM_ROOT',
                        number   : 'ITEM_NUMBER',
                        qtyEBOM  : 'QUANTITY_REQUIRED',
                        dateEBOM : 'BOM_DATE'
                    },
                    mapping : [
                        // { from : 'NUMBER'     , to : 'ITEM_NUMBER'      },
                        { from : 'TITLE'     , to : 'ITEM_TITLE'      },
                        // { from : 'LONG_LEAD_TIME', to : 'LONG_LEAD_TIME' },
                        { from : 'PDM_CATEGORY'  , to : 'PDM_CATEGORY'   },
                        // { from : 'SUPPLIER'  , to : 'SUPPLIER'   }
                    ]
                },                         
                newDefaultValues : []
            },
            procurementProcesses : {
                fieldIds : {
                    context : 'EQUIPMENT'
                },  
            },
            productionOrders : {
                fieldIds : {
                    context : 'EQUIPMENT'
                },  
            }
        },
        picklistMakeBuy : {
            id : 'CUSTOM_LOOKUP_ITEM_MAKE_OR_BUY',
            values : {
                empty : '--',
                make  : 'Make',
                buy   : 'Buy',
                stock : 'Stock'
            }
        },
        panels : {
            landingViews : {
                headerLabel : 'Workspace Equipments'
            },
            landingBookmarks : {
                headerLabel  : 'Bookmarked Equipments',
                workspacesIn : [ 'Equipments' ]
            },
            insertBOM : {
                bomViewName : 'Sourcing', // This view must contain the Part Number for viewer highlighting
                fieldsIn    : [ 'Make or Buy', 'Quantity', 'UoM', 'LT', 'LLT', 'Supplier', 'Supplier Part Number', 'Lifecycle', 'Revision', 'PDM Category' ],
                contentSize : 'xs',
                treePath    : true,
                search      : true,
                reload      : true,
                toggles     : true,
                openSelectedInPLM : true,
                hideDescriptorRev : true,
                downloadFiles     : true,
                downloadRequests  : 5,
                downloadFormats   : [
                    { label : 'PDF'   , filter : ['.pdf']         , tooltip : '' },
                    { label : 'STEP'  , filter : ['.step', '.stp'], tooltip : 'File suffix stp and step will be taken into account' },
                    { label : 'Office', filter : ['.docx', '.doc', 'xls', 'xlsx', 'ppt', 'pptx'], tooltip : 'This will download all files with suffix doc, docx, xls, xlsx, ppt and pptx' },
                ],
            },
            insertGridProcurementBOM : {
                contentSize  : 'xs',
                fieldsEx     : [ 'Quantity Required', 'Quantity Requested' ],
                fieldsLocked : [ 'ITEM_REV', 'ITEM_TITLE', 'LEAD_TIME', 'PROCUREMENT_PROCESS', 'SUPPLIER'],
                editable     : false,
                reload       : true,
                search       : true
            },
            insertGridProductionBOM : {
                contentSize : 'xs',
                editable    : true,
                reload      : true,
                search      : true
            },
            insertContextDetails : {
                headerLabel    : 'descriptor',
                expandSections : ['Header'],
                bookmark       : true,
                openInPLM      : true,
                toggles        : true,
            },
            insertItemSummary : {
                hideSubtitle : true,
                bookmark     : true,
                openInPLM    : true,
                headerLabel  : 'descriptor',
                summaryContents : [{ 
                    type         : 'details',
                    params       : { 
                        id               : 'item-details', 
                        editable         : true,
                        toggles          : true,
                        collapseContents : true
                    }
                }, { 
                    type        : 'attachments',
                    params      : { 
                        id            : 'item-attachments',
                        editable      : true,
                        singleToolbar : 'controls',
                        contentSize   : 'xl'
                    }
                }, { 
                    type : 'sourcing',
                    parmas : {
                        id : 'item-sourcing'
                    }
                }]
            },
            insertCreateProcurementProcess : {
                workspaceIds : [ 672 ],
                headerLabel  : 'New Procurement Process',
                sectionsIn   : [ 'Header' ],
                fieldsIn     : [ 'EQUIPMENT', 'TITLE', 'DESCRIPTION', 'SUPPLIER' ],
                hideSections : true,
            },
            insertResultsProcurementProcess : {
                workspaceId       : 672,
                fieldsIn          : [ 'EQUIPMENT', 'DESCRIPTOR', 'TITLE', 'SUPPLIER', 'WF_CURRENT_STATE' ],
                contentSize       : 'xs',
                reload            : true,
                openSelectedInPLM : true,
                expandContents    : 'grid',
                expandSettings    : {
                    hideHeader : true
                }
            },
            insertItemSummaryProcurementProcess : {
                bookmark    : true,
                openInPLM   : true,
                headerLabel : 'descriptor',
                summaryContents : [{ 
                    type         : 'details',
                    params       : { 
                        id               : 'item-details', 
                        editable         : true,
                        toggles          : true,
                        collapseContents : true
                    }
                }, { 
                    type        : 'attachments',
                    params      : { 
                        id            : 'item-attachments',
                        editable      : true,
                        singleToolbar : 'controls',
                        contentSize   : 'xl'
                    }
                }, { 
                    type : 'grid',
                    parmas : {
                        id : 'grid'
                    }
                }]
            },               
            insertResultsProductionOrders : {
                workspaceId       : 675,
                fieldsIn          : [ 'DESCRIPTOR', 'TITLE', 'WF_CURRENT_STATE' ],
                contentSize       : 'xs',
                reload            : true,
                openSelectedInPLM : true
            },
            insertItemSummaryProductionOrder : {
                bookmark    : true,
                openInPLM   : true,
                headerLabel : 'descriptor',
                summaryContents : [{ 
                    type         : 'details',
                    params       : { 
                        id               : 'item-details', 
                        editable         : true,
                        toggles          : true,
                        collapseContents : true
                    }
                }, { 
                    type        : 'attachments',
                    params      : { 
                        id            : 'item-attachments',
                        editable      : true,
                        singleToolbar : 'controls',
                        contentSize   : 'xl'
                    }
                }, { 
                    type : 'grid',
                    parmas : {
                        id : 'grid'
                    }
                }]
            },             
        },
        viewerFeatures : {
            listViews  : true,
            tags       : true,
        }
    },

    portal : {
        workspaceId      : null,  // uses common.workspaceIds.items per default
        viewingFormats   : null,  // uses common.viewer.extensionsIncluded per default
        autoClick        : true,
        openMostRecent   : true,
        panels : {
            insertWorkspaceSearch : { 
                autoClick         : true,
                headerLabel       : 'Search',
                searchInputLabel  : 'Enter part number',
                searchButtonLabel : '',
                contentSize       : 'xs',
                limit             : 15,
                number            : true,
                pagination        : true,
                searchLatestOnly  : true,
                tileImage         : true,
                tileImageFieldId  : 'IMAGE',
                tileRevision      : true
            },
            insertBookmarks : { 
                headerLabel   : 'Bookmarked Items',
                search        : false,
                reload        : true,
                contentSize   : 'xs',
                tileImage     : true,
            },
            insertBOM : {
                bomViewName       : 'Basic',  // Use a view with attachments column if possible for improved file download performance
                tableColumnsLimit : 1,
                counters          : true,
                depth             : 10,
                openSelectedInPLM : true,
                reload            : false,
                search            : true,
                toggles           : true,
                treePath          : true,
                useCache          : true,
                downloadFiles     : true,
                downloadRequests  : 5,
                downloadFormats   : [
                    { label : 'PDF'   , filter : ['.pdf']         , tooltip : '' },
                    { label : 'STEP'  , filter : ['.step', '.stp'], tooltip : 'File suffix stp and step will be taken into account' },
                    { label : 'Office', filter : ['.docx', '.doc', 'xls', 'xlsx', 'ppt', 'pptx'], tooltip : 'This will download all files with suffix doc, docx, xls, xlsx, ppt and pptx' },
                ],
                downloadPatterns : []
            },
            insertDetails : {
                expandSections   : ['Basic'],
                sectionsEx       : ['Sourcing Summary', 'Compliance', 'Others'],
                sectionsIn       : [],
                sectionsOrder    : ['Basic', 'Technical Details', 'PDM Data'],
                fieldsExcluded   : ['CLASSIFICATION_STATUS', 'CLASS_DATA', 'ESTIMATED_COST', 'PENDING_PACKAGES'],
                fieldsIncluded   : [],
                bookmark         : true,
                openInPLM        : true,
                toggles          : true,
                collapseContents : true,
                hideComputed     : true,
                suppressLinks    : false,
                useCache         : true
            },
            insertAttachments : {
                headerLabel   : 'Files',
                contentSize   : 'xs',
                layout        : 'list',
                singleToolbar : 'controls',
                editable      : false,
                filterByType  : true
            }
        },
        viewerFeatures   : {
            contextMenu   : false,
            cube          : false,
            orbit         : false,
            firstPerson   : false,
            camera        : false,
            measure       : true,
            section       : true,
            explodedView  : true,
            modelBrowser  : false,
            properties    : false,
            settings      : false,
            fullscreen    : true,
            markup        : false,
            tags          : true,
            listViews     : true,
            hide          : true,
            ghosting      : true,
            highlight     : true,
            boundingBox   : true,
            single        : true,
            fitToView     : true,
            reset         : true,
            views         : true,
            selectFile    : true
        }
    },  

    portfolio : {
        hierarchy   : ['Product Categories', 'Product Lines', 'Products'],
        sharedCache : 'Employees',
        panels      : {
            insertDetails    : {
                hideSections : true, 
                sectionsIn   : [ 'Specification' ], 
                headerLabel  : 'Technical Specification' 
            },
            insertGrid    : {
                headerLabel : 'Variants',
                fieldsIn    : ['Title', 'Region', 'SKU', 'Target Launch']
            },
            insertAttachments : {
                contentSize   : 'xs' , 
                editable      : false, 
                singleToolbar : 'controls'
            },
            insertBOM : {
                bomViewName      : null,              
                collapseContents : true, 
                hideTreeHeader   : true,
                hideTreeColumns  : true,
                search           : true,
                singleToolbar    : 'actions',
                toggles          : true
            }
        },
        viewerFeatures   : {
            contextMenu  : false,
            cube         : false,
            orbit        : false,
            firstPerson  : false,
            camera       : false,
            measure      : true,
            section      : true,
            explodedView : true,
            modelBrowser : false,
            properties   : false,
            settings     : false,
            fullscreen   : true,
            markup       : false,
            tags         : true,
            listViews    : true,
            hide         : true,
            ghosting     : true,
            highlight    : true,
            single       : true,
            fitToView    : true,
            reset        : true,
            views        : true,
            selectFile   : true
        }
    },

    projects : {
        workspaceId : null,   // uses common.workspaceIds per default
        query       : '*'
    },

    reports : {
        startupReportNames : ['Audits by Workflow State', 'CR approval status', 'DRT: Due Dates', 'Project Planned Effort', 'PR: Problem Report Sources', 'PR: Priority of PRs in progress', 'EX: Change Requests'],
        startupReportCount : 5
    },

    reviews : {
        fieldIdItem   : 'ITEM',
        fieldIdImage  : 'IMAGE',
        fieldIdMarkup : 'MARKUP',
        transitionId  : 'CLOSE_REVIEW',
        bomDepth      : 3,
        workspaces    : {
            designReviews : {
                workspaceId : null,   // uses common.workspaceIds per default
                sections    : [ { name : 'Review Findings' } ],
                states      : [ 'Planning', 'Preparation', 'In Progress' ]
            },
            designReviewTasks : {
                workspaceId : null,   // uses common.workspaceIds per default
                sections    : [ { name : 'Definition' }, { name : 'Schedule' } ],
                states      : [ 'Assigned', 'On Hold', 'In Work', 'Review', 'Complete' ]
            }
        },
        viewerFeatures  : {
            contextMenu   : false,
            cube          : false,
            orbit         : false,
            firstPerson   : false,
            camera        : false,
            measure       : true,
            section       : true,
            explodedView  : true,
            modelBrowser  : false,
            properties    : false,
            settings      : false,
            fullscreen    : true,
            markup        : true,
            tags          : true,
            hide          : true,
            ghosting      : true,
            highlight     : true,
            single        : true,
            fitToView     : true,
            reset         : true,
            views         : true,
            selectFile    : true
        }
    },

    sbom : {
        appTitle  : 'Service BOM Editor',
        sourceBOM : {
            fieldId     : 'ENGINEERING_BOM',
            // bomViewName : 'Service',
            // headerLabel : 'Engineering BOM'
        },
        targetBOM : {
            fieldId       : 'SERVICE_BOM',
            bomViewName   : 'Service',
            itemTypeValue : 'Service BOM',
            prefixTitle   : 'Service BOM of ',
            filterLabelIn : 'Show Items contained in Service BOM only',
            filterLabelEx : 'Hide Items contained in Service BOM',
            defaults : {
                number      : { copyFrom : 'bom.NUMBER'     , prefix  : ''               , suffix : '-SBOM' },
                title       : { copyFrom : 'ctx.TITLE'      , prefix  : 'Service BOM of ', suffix : ''      },
                description : { copyFrom : 'bom.DESCRIPTION', prefix  : ''               , suffix : ''      },
            }
        },
        itemsFieldIds : {
            number      : 'NUMBER',
            title       : 'TITLE',
            description : 'DESCRIPTION',
            type        : 'TYPE'
        },
        picklistIdItemType : 'CUSTOM_LOOKUP_ITEM_TYPES',
        itemHighlight : {
            fieldId        : 'SPARE_WEAR_PART',
            fieldValues    : ['spare', 'spare part', 'yes', 'x', 'y', 'true'],
            bomColumnTitle : 'Spare/Wear',
            filterLabelIn  : 'Show Recommended Spare Parts Only',
            filterLabelEx  : 'Hide Recommended Spare Parts'
        },
        bomTypes : [{
            mode          : 'list',
            tabLabel      : 'Spare Parts',
            buttonLabels  : ['Add all recommended'],
            bomItemTypes  : ['Spare Parts List'],
            icon          : 'icon-details',
            color         : 'red',
            filterLabelIn : 'Show Spare Parts List Items Only',
            filterLabelEx : 'Hide Spare Parts List Items',
            basePosNumber : 101,
            hideQuantity  : true
        },{
            mode          : '1-level-bom',
            tabLabel      : 'Maintenance Kits',
            buttonLabels  : ['New Kit'],
            bomItemTypes  : ['Service Kit'],
            icon          : 'icon-product',
            color         : 'green',
            filterLabelIn : 'Show Maintenance Kit Items Only',
            filterLabelEx : 'Hide Maintenance Items',
            basePosNumber : 201
        },{
            mode          : '2-levels-bom',
            tabLabel      : 'Services',
            buttonLabels  : ['New Service', 'New Operation'],
            bomItemTypes  : ['Service Offering', 'Service Operation'],
            icon          : 'icon-service',
            color         : 'yellow',
            filterLabelIn : 'Show Services Items Only',
            filterLabelEx : 'Hide Services Items',
            basePosNumber : 301
        }],
        enableBOMPin : false,
        panels : {
            insertBOM : {
                bomViewName        : 'Service',
                headerLabel        : 'Engineering BOM',
                contentSize        : 's',
                fieldsIn           : ['Quantity'],
                collapseContents   : false,
                counters           : true,
                openInPLM          : true,
                search             : true,
                treePath           : true,
                toggles            : true,
                viewerSelection    : true,
            },
            itemDetails : { // Based on insertDetails
                headerLabel    : 'descriptor',
                expandSections : ['Basic'],
                narrowPanel    : true,
                editable       : false,
                openInPLM      : true,
                bookmark       : true,
            },
            insertAllItems        : { headerLabel : 'All Items' },
            insertWorkspaceSearch : { headerLabel : 'Search'    },
            insertRecentItems     : { headerLabel : 'Recents'   },
            insertBookmarks       : {                           }
        },
        viewerFeatures : {
            views      : true,
            selectFile : false
        }
    },

    service : {
        workspaceIds : {
            products           : null,   // uses match in common.workspaceIds per default
            sparePartsRequests : null,   // uses match in common.workspaceIds per default
            problemReports     : null,   // uses match in common.workspaceIds per default
            orderProjects      : null,   // uses match in common.workspaceIds per default
            equipments         : null,   // uses match in common.workspaceIds per default
            equipmentServices  : null,   // uses match in common.workspaceIds per default
        },
        fieldIds : {
            products : {
                ebom : 'ENGINEERING_BOM',
                sbom : 'SERVICE_BOM'
            },
            problemReports : {
                image : 'IMAGE_1'
            },            
            equipments : {
                project   : 'PROJECT',
                ebom      : 'ENGINEERING_BOM',
                sbom      : 'SERVICE_BOM',
                serialnrs : 'SERIAL_NUMBERS_LIST'
            },
            serialNumbers : {
                partNumber   : 'NUMBER',
                path         : 'LOCATION',
                instanceId   : 'INSTANCE_ID',
                instancePath : 'INSTANCE_PATH'
            },
            custom : {
                project   : 'PROJECT',
                ebom      : 'ENGINEERING_BOM',
                sbom      : 'SERVICE_BOM',
                serialnrs : 'SERIAL_NUMBERS_LIST'               
            }
        },        
        items : {
            fieldIdSparePart      : 'SPARE_WEAR_PART',
            fieldValuesSparePart  : ['spare part', 'yes', 'x', 'y', 'wear part'],
            endItemFilter         : { fieldId : 'SBOM_END_ITEM', value : true },
            sparePartTileTitle    : 'NUMBER',
            sparePartTileSubtitle : 'TITLE',
        }, 
        serviceBOMTypes : {
            sparePart : {
                fieldValue : 'Spare Parts List',
                groupLabel : 'Spare Parts',
                icon       : 'icon-package'
            },
            kit : {
                fieldValue : 'Service Kit',
                groupLabel : 'Kits',
                icon       : 'icon-list'
            },
            offering : {
                fieldValue : 'Service Offering',
                groupLabel : 'Service Offerings',
                icon       : 'icon-layers'
            },
            custom : {
                icon      : 'icon-settings'
            }
        },                 
        equipmentServices : {
            workspaceId     : null,   // uses common.workspaceIds per default
            icon            : 'icon-product',
            fieldIDAssignee : 'ASSIGNEE',
            hideStates      : ['Completed', 'Cancelled'],
            fieldIDs        : {
                equipment   : 'ASSET',
                assignee    : 'ASSIGNEE',
                serialnrs   : 'SERIAL_NUMBERS_LIST'
            },
            detailsPanel : {
                headerLabel     : 'Equipment Service Ticket',
                layout          : 'narrow',
            }
        },
        orderProjects : {
            workspaceId  : null,   // uses common.workspaceIds per default
            hideStates   : ['Archived', 'Decomissioned']
        },
        serialNumbers : {
            tableColumns : ['ID', 'STATUS', 'SERIAL', 'ITEM_NUMBER', 'NUMBER', 'ITEM_REV', 'LOCATION', 'SUPPLIER', 'PREVIOUS_SERIAL', 'INSTANCE_ID', 'INSTANCE_PATH']
        }, 
        applicationFeatures : {
            homeButton              : true,
            itemDetails             : true,
            itemAttachments         : true,
            contextDocumentation    : true,
            manageSparePartRequests : true,
            manageProblemReports    : true,
            showStock               : true,
            requestWorkflowActions  : true,
            problemWorkflowActions  : true,
            enableCustomRequests    : true,
            openInPLM               : true
        },  
        panels : {
            products           : { // Displays list of products in landing page, based on insertResults
                headerLabel  : 'Serviceable Products',
                search       : true,
                contentSize  : 'l',
                layout       : 'grid',
                groupBy      : 'PRODUCT_LINE',
                groupLayout  : 'horizontal',
                sortBy       : 'TITLE',
                icon         : 'icon-product',
                tileImage    : true,
                tileImageFieldId : 'IMAGE',
                tileTitle    : 'TITLE',
                tileSubtitle : 'DESCRIPTION',
                filter       : [{
                    field      : 'ENGINEERING_BOM',
                    type       : 0,
                    comparator : 21,
                    value      : ''
                }]
            },
            sparePartsRequests : { // Displays list of Spare Parts Requests in landing page, based on insertResults
                stateColors         : [
                    { color : '#faa21b', states : ['Received', 'Review']                  , label : 'New'      },
                    { color : '#dd2222', states : ['Awaiting Response', 'Quote Submitted'], label : 'TODO'     },
                    { color : '#faa21b', states : ['Order in process', 'Shipment']        , label : 'Shipment' },
                    { color : '#6a9728', state  : 'Completed'                             , label : 'Complete' }
                ],
                headerLabel  : 'Spare Part Requests',
                layout       : 'list',
                contentSize  : 'xs',                
                search       : true,
                reload       : true,
                number       : false,
                tileIcon     : 'icon-package',
                tileImage    : false,
                tileTitle    : 'DESCRIPTOR',
                tileSubtitle : 'REQUESTOR_COMPANY'
            },
            problemReports     : { // Displays list of Problem Reports in landing page, based on insertResults
                headerLabel      : 'Problem Reports',
                layout           : 'list',
                contentSizes     : ['l', 'm', 'xs', 'xxs'],
                search           : true,
                reload           : true,
                fieldIdImage     : 'IMAGE_1',
                tileIcon         : 'icon-problem',
                tileImage        : true,
                tileImageFieldId : 'IMAGE_1',
                tileTitle        : 'DESCRIPTOR',
                tileSubtitle     : 'DESCRIPTION',
                tileDetails      : [{
                    icon    : 'icon-tag',
                    fieldId : 'TYPE',
                    prefix  : 'PR Type'
                }, {
                    icon    : 'icon-select',
                    fieldId : 'SOURCE',
                    prefix  : 'PR Source'
                }],
                transitionOnCreate : 'SUBMIT',
                stateColors  : [
                    { color : '#222222', state  : 'Create'                                           , label : 'New'      },
                    { color : '#faa21b', states : ['Review','Technical Analysis']                    , label : 'Review'   },
                    { color : '#6a9728', state  : 'Completed'                                        , label : 'Complete' },
                    { color : '#dd2222', states : ['Change Request in progress', 'CAPA in prorgress'], label : 'In Work'  }
                ]
            },            
            sparePartsRequest  : { // Configuration of insertItemSummary for display of selected Spare Parts Request
                bookmark        : false,
                reload          : false,
                workflowActions : true,
                summaryLayout   : 'dashboard',
                summaryContents : [
                    { type : 'workflow-history', className : 'surface-level-1', params : { id : 'request-workflow-history' } },
                    { type : 'details'         , className : 'surface-level-1', params : { 
                        id             : 'request-details', 
                        expandSections : [ 'Requestor Contact Details', 'Request Details' ], 
                        suppressLinks  : true, 
                        sectionsEx     : [ 'Planning & Tracking', 'Request Confirmation', 'Quote Submission & Response', 'Real Time KPIs', 'Workflow Activity', 'Quote Summary', 'Order Processing', 'Related Processes' ]
                    }},
                    { type : 'grid'            , className : 'surface-level-1', params : { 
                        id          : 'request-grid', 
                        headerLabel : 'Part List', 
                        fieldsEx    : [ 'Line Item Cost', 'Availability [%]', 'Manufacturer', 'Manufacturer P/N', 'Unit Cost', 'Total Cost', 'Make or Buy', 'Lead Time (w)', 'Long Lead Time']
                    }},
                    { type : 'attachments'     , className : 'surface-level-1', params : { id : 'request-attachments', editable : true, contentSize : 'm', layout : 'list', singleToolbar : 'controls' } },
                ]
            },
            problemReport      : { // Configuration of insertItemSummary for display of selected Problem Report
                bookmark        : false,
                reload          : false,
                workflowActions : true,
                summaryLayout   : 'dashboard',
                summaryContents : [
                    { type : 'workflow-history', className : 'surface-level-1', params : { id : 'request-workflow-history' } },
                    { type : 'details'         , className : 'surface-level-1', params : { 
                        id             : 'request-details', 
                        expandSections : ['Header', 'Details'], 
                        suppressLinks  : true
                    }},
                    { type : 'grid'            , className : 'surface-level-1', params : { 
                        id            : 'request-grid', 
                        headerLabel   : 'Notes',
                        singleToolbar : 'controls',
                        editable      : true
                    }},
                    { type : 'attachments'     , className : 'surface-level-1', params : { id : 'request-attachments', editable : true, layout : 'tiles', singleToolbar : 'controls' } },
                ]
            },
            itemBOM            : {  // Definition of BOM display on the left, based on insertBOM
                headerLabel      : 'BOM',
                bomViewName      : 'Service', 
                revisionBias     : 'release',
                contentSize      : 's',
                collapseContents : true,
                reset            : true, 
                treePath         : true, 
                hideDetails      : false, 
                quantity         : true,
                counters         : true,
                search           : true,
                showRestricted   : false,
                toggles          : true,   
                hideDescriptor   : false,
                fieldsIn         : [ 'Item', 'Quantity', 'Qty' ],
                downloadFiles    : true,
                downloadRequests : 5,
                downloadFormats  : [
                    { label : 'PDF'   , filter : ['.pdf']         , tooltip : '' },
                    { label : 'STEP'  , filter : ['.step', '.stp'], tooltip : 'File suffix stp and step will be taken into account' },
                    { label : 'Office', filter : ['.docx', '.doc', 'xls', 'xlsx', 'ppt', 'pptx'], tooltip : 'This will download all files with suffix doc, docx, xls, xlsx, ppt and pptx' },
                ]                           
            },
            tabDocumentation   : { // Definition of tab Documentation list all files of selected context (product), based on insertAttachments
                extensionsEx : ['.dwf','.dwfx'],
                layout       : 'list',
                size         : 'm'
            },
            tabProblemReports  : { // Definiion of Problem Reports listing for selected item based on insertChangeProcesses
                hideHeader       : true, 
                editable         : true,
                reload           : true,
                useCache         : true,
                openSelectedInPLM : true,
                singleToolbar    : 'actions',
                fieldIdMarkup    : '',
                fieldIdImage     : 'IMAGE_1',
                tileIcon         : 'icon-problem',
                tileImage        : true,
                tileImageFieldId : 'IMAGE_1',
                tileTitle        : 'DESCRIPTOR',
                tileSubtitle     : 'DESCRIPTION',  
                createHeaderLabel         : 'Create Problem Report',
                createSectionsIn          : [ 'Header', 'Details', 'Images' ],
                createContextItemFields   : [ 'AFFECTED_ITEM' ],
                createViewerImageFields   : [ 'IMAGE_1' ],
                createPerformTransition   : 'SUBMIT',
                createConnectAffectedItem : true
            },
            itemDetails        : { // Configures insertDetails for the display of selected item's details page
                id               : 'details-top',
                headerLabel      : 'descriptor',
                layout           : 'narrow',
                collapseContents : true,
                useCache         : true,
                fieldsEx         : ['ACTIONS'],
                sectionsEx       : ['Sourcing Summary','Others']
            },
            itemAttachments    : { // Confiures insertAttachments for the display of selected item's files list
                extensionsEx    : ['.dwf','.dwfx'],
                headerLabel     : 'Files',
                layout          : 'list',
                filterByType    : true,
                contentSize     : 'xs'
            },
            equipmentServices  : { // Displays list of pending Equipment Services in landing page (when using &mode=equipments)
                headerLabel    : 'Pending Service Tickets',
                layout         : 'list',
                contentSize    : 'xs',
                tileIcon       : 'icon-service',
                number         : false,
                reload         : true,
                useCache       : false,   
            },
            orderProjects      : { // Displays list of Order Projects in landing page (when using &mode=equipments)
                headerLabel    : 'Projects / Facilities',
                layout         : 'grid',
                contentSize    : 'l',
                tileImage      : true,
                tileImageFieldId : 'IMAGE',
                tileTitle      : 'TITLE',
                tileSubtitle   : 'CUSTOMER',
                tileDetails    : [{
                    icon       : 'icon-flag',
                    fieldId    : 'COUNTRY',
                    prefix     : 'Country'
                }, {
                    icon       : 'icon-city',
                    fieldId    : 'CITY',
                    prefix     : 'City'
                }],
                reload         : true,
                search         : true,
                useCache       : true,
            },
            equipments         : { // List of related equipments of selected order project (when using &mode==equipment)
                id           : 'equipments',
                layout       : 'table',
                contentSize  : 'm',
                fieldsIn       : ['DESCRIPTOR', 'ASSET_SN', 'ASSET_GROUP', 'ASSET_TYPE', 'ASSET_SYSTEM', 'ASSET_FUNCTION'],
                useCache     : true,
                search       : true,
            },
            equipmentService   : {  // Configures insertItemSummary for the display of selected Equipment Service
                summaryLayout   : 'tabs',
                summaryContents : [{
                    type : 'details',
                    params : { 
                        id             : 'service-details', 
                        layout         : 'narrow',
                        editable       : true,
                        hideHeader     : true,
                        expandSections : ['Asset Details'],
                        sectionsEx     : ['Images']
                    }
                },{ 
                    type   : 'grid',
                    params : { 
                        id         : 'service-grid', 
                        fieldsEx   : ['Comments', 'Required Tools'], 
                        hideHeader : true,
                    } 
                }, { 
                    type : 'attachments',
                    params : { 
                        id : 'service-attachments', 
                        editable : true, 
                        layout : 'list', 
                        contentSize : 'm', 
                        singleToolbar : 'controls'
                    }
                }],
                statesColors    : [
                    { label : 'New',         color : 'red',    states : ['Received'] },
                    { label : 'In Work',     color : 'yellow', states : ['Review', 'Quote Creation'] },
                    { label : 'Waiting',     color : 'red',    states : ['Awaiting Response', 'Quote Submitted'] },
                    { label : 'Delivery',    color : 'yellow', states : ['Order in process', 'Shipment'] },
                    { label : 'Completed',   color : 'green',  states : ['Completed'] }
                ],
                hideCloseButton : true,
                openInPLM       : false,
                reload          : false,
                workflowActions : true
            }
        },         
        viewerFeatures : {
            contextMenu   : false,
            cube          : false,
            orbit         : false,
            firstPerson   : false,
            camera        : false,
            measure       : true,
            section       : true,
            explodedView  : true,
            modelBrowser  : false,
            properties    : false,
            settings      : false,
            fullscreen    : true,
            markup        : true,
            tags          : true,
            hide          : true,
            ghosting      : true,
            highlight     : true,
            single        : true,
            fitToView     : true,
            reset         : true,
            views         : true,
            selectFile    : true
        }
    },

    variants : {
        workspaceItems  : {
            bomViewName : null // uses common.workspaces.items.defaultBOMView per default
        },
        workspaceItemVariants : {
            workspaceId       : 571,
            sectionLabel      : 'Variant Definition',
            fieldIds          : {
                baseItem      : 'BASE_ITEM',
                title         : 'TITLE',
                rootDMSId     : 'BASE_ROOT_DMS_ID',
            },
            bomFieldIdBaseBOMPath : 'BASE_BOM_PATH',
            bomViewName           : 'Variant Manager'
        },
        newItemVariantsTitle : {
            fieldsToConcatenate : ['COLOUR', 'MATERIAL'],
            separator           : ' / '
        },
        maxBOMLevels : 4,
        panels : {
            createVariant : { // Based on insertCreate
                createButtonLabel : 'Submit',
                hideComputed      : true,
                hideSections      : true,
            },
            itemSummary   : { // Baaed on insertItemSummary
                bookmark        : true,
                openInPLM       : true,
                hideCloseButton : true,
                summaryLayout   : 'tabs',
                summaryContents : [{ 
                    type         : 'details',
                    params       : { 
                        id               : 'item-details', 
                        editable         : true,
                        toggles          : true,
                        collapseContents : true
                    }
                }, { 
                    type        : 'attachments',
                    params      : { 
                        id            : 'item-attachments',
                        editable      : true,
                        singleToolbar : 'controls',
                        contentSize   : 'xl'
                    }
                }, { 
                    type        : 'bom',
                    params      : { 
                        id      : 'item-bom',
                        headerLabel      : 'BOM',
                        hideTreeHeader   : true,
                        hideTreeColumns  : true,
                        search           : true,
                        toggles          : true,
                        collapseContents : true
                    }
                }, { 
                    type        : 'relationships',
                    params      : { 
                        id         : 'item-relationships',
                        hideHeader : true
                    }
                }, { 
                    type        : 'change-processes',
                    params      : { 
                        id          : 'item-change-processes',
                        headerLabel : ' Processes',
                        hideHeader  : true
                    }
                }]
            }
        },
        viewerFeatures : {
            views : true
        }
    },

    worklist : {
        workspaceId : null,   // matches Engineering Project Activities
        fieldIDs          : {
            root          : 'PROJECT_NUMBER',
            id            : 'ID',
            title         : 'TITLE',
            description   : 'DESCRIPTION',
            priority      : 'PRIORITY',
            start         : 'PLANNED_START_DATE',
            end           : 'PLANNED_COMPLETION_DATE',
            duration      : 'PLANNED_DURATION',
            team          : 'TEAM',
            members       : 'TEAM_MEMBERS',
            assignee      : 'ASSIGNEE',
            progress      : 'PERCENT_COMPLETE',
            lastComment   : 'LAST_COMMENT',
            lastUpdate    : 'LAST_UPDATE',
            targetEffort  : 'TOTAL_EFFORT_D',
            startEffort   : 'EFFORT_START_WEEK',
            weeklyEffort  : 'EFFORT_BY_WEEK',
            endEffort     : 'EFFORT_END_WEEK',
            plannedEffort : 'PLANNED_EFFORT',
            actualEffort  : 'ACTUAL_EFFORT',
            status        : 'WF_CURRENT_STATE',
        },        
        transitions : {
            accept  : { id : 'ACCEPT'       , icon : 'icon-check'       },
            return  : { id : 'SET_ON_HOLD_1', icon : 'icon-undo'        },
            finish  : { id : 'FINISH_3'     , icon : 'icon-flag-finish' }
        },
        filters : {
            newTasks        : [{
                field      : 'PARENT_ACTIVITY',
                type       : 0,
                comparator : 'not-empty-multi-picklist',
                value      : ''
            },{
                field      : 'WF_CURRENT_STATE',
                type       : 1,
                comparator : 'status-is',
                value      : 'Requested'
            }]
        },
        actionScriptName : 'Update Task Efforts',
        yourTasks : {
            filters : [{
                field      : 'PARENT_ACTIVITY',
                type       : 0,
                comparator : 'not-empty-picklist',
                value      : ''
            },{
                field      : 'WF_CURRENT_STATE',
                type       : 1,
                comparator : '!=',
                value      : 'Planning'
            },{
                field      : 'WF_CURRENT_STATE',
                type       : 1,
                comparator : '!=',
                value      : 'Requested'
            },{
                field      : 'WF_CURRENT_STATE',
                type       : 1,
                comparator : '!=',
                value      : 'Completed'
            }],
            transitions    : [
                { value :  '20', id : 'SET_PROGRESS_20' },
                { value :  '40', id : 'SET_PROGRESS_40' },
                { value :  '60', id : 'SET_PROGRESS_60' },
                { value :  '80', id : 'SET_PROGRESS_80' },
                { value : '100', id : 'FINISH_1'        }
            ]
        }
    },    

    addins : {

        hostApplicationActions : {

            vault : {
                gotoVaultFile : true,
                gotoVaultItem : true,
                openComponent : true,
                addComponent  : true
            }, 

            inventor : {
                openComponent : true,
                addComponent  : true,
            },

            solidworks : {
                openComponent : true,
                addComponent  : true
            }            

        },

        item : {
            tabs : [{ 
                type   : 'details', 
                params : { 
                    id              : 'item-details', 
                    singleToolbar   : 'controls',
                    collapsed       : true, 
                    editable        : true,
                    toggles         : true,
                    expandSections  : [ 'Basic', 'Technical Details' ],
                    sectionsEx      : [ 'Classification', 'Classification Summary', 'Others' ],
                    fieldsEx        : [ 'ACTIONS' ]
                } 
            },{ 
                type   : 'classification', 
                params : { 
                    id              : 'item-classification',
                    singleToolbar   : 'controls',
                    editable        : true,
                    hideHeaderLabel : true
                } 
            },{ 
                type   : 'attachments', 
                params : { 
                    id                  : 'item-attachments',
                    editable            : true,
                    includeVaultFiles   : true,
                    layout              : 'list',
                    search              : false,
                    filterByType        : true,
                    singleToolbar       : 'controls',
                    contentSize         : 'm'
                } 
            },{ 
                type   : 'bom', 
                params : { 
                    id                : 'item-bom',
                    bomViewName       : 'Basic',
                    headerLabel       : 'BOM',
                    fieldsIn          : [ 'DESCRIPTOR', 'Icon', 'File Revision', 'Lifecycle' ],
                    collapseContents  : true,
                    contentSize       : 'xs',
                    counters          : true,
                    openSelectedInPLM : true,
                    path              : true,
                    reload            : true,
                    search            : true,
                    toggles           : true
                } 
            },{ 
                type   : 'similar-items', 
                label  : 'Similar',
                params : { 
                    id                 : 'similar',
                    layout             : 'list',
                    contentSizes       : ['l', 'm', 'xs'],
                    singleToolbar      : 'actions',
                    fields             : ['DESCRIPTOR', 'REVISION', 'LIFECYCLE'],
                    hideHeader         : true,
                    sortSelection      : false,
                    filterByStatus     : true,
                    filterByWorkspace  : true,
                    search             : true,
                    openInPLM          : true,
                    useCache           : true,
                    advancedFilter     : false,
                    labelFiltersToggle : 'Filters'
                }             
            },{ 
                type   : 'change-processes', 
                params : { 
                    id          : 'item-change-processes',
                    headerLabel : 'Processes',
                    editable    : false,
                    search      : true
                } 
            }]
        },

        projects : {

            workspaceId                  : null,   // uses common.workspaceIds per default
            stateCompleted               : 'Completed',
            headerLabelProjects          : 'Engineering Projects',
            fieldIdBOM                   : 'DELIVERABLE_4',
            tabNameBOM                   : 'BOM',
            tabNameDetails               : 'Details',
            projectDetailsSectionsEx     : [ 'Project Schedule', 'Closure' ],
            projectDetailsExpandSections : [ 'Task Details', 'Header', 'Details' ]

        },

        tasks : {

            headerLabelTasks    : 'My Work List',
            columnsExTasks      : [ 'State Set On', 'State Set By', 'State' ],
            workspacesInTasks   : [ 'Lean Change Orders', 'Change Tasks', 'Change Requests', 'Change Orders', 'Problem Reports', 'Project Tasks' ],
            expandSectionsTask  : [ 'Task Details', 'Header', 'Details' ]
        }

    }

}



// ---------------------------------------------------------------------------------------------------------------------------
//  MAIN MENU CONFIGURATION
// ---------------------------------------------------------------------------------------------------------------------------
// Configure the main menu for the main toolbar enabling users to quickly switch the UX utilities
// Set the lists of commands to an empty array (commands : []) to disable the given menu
exports.menu = [
    [{
        label      : 'Business Applications',
        adminsOnly : false,
        commands   : [
          { // Portal
            icon       : 'icon-3d',
            title      : 'Portal',
            subtitle   : 'Quick access to all product data',
            url        : '/portal',
            adminsOnly : false
        },{ // Product Portfolio Catalog
            icon     : 'icon-tiles',
            title    : 'Product Portfolio Catalog',
            subtitle : 'Browse your current product portfolio',
            url      : '/portfolio'
        },{ // Workspace Navigator
            icon     : 'icon-columns',
            title    : 'Workspace Navigator',
            subtitle : 'Manage your master data easily',
            url      : '/navigator'
        },{ // Requirements Editor
            icon     : 'icon-list-edit',
            title    : 'Requirements Editor',
            subtitle : 'Define proper product requirements',
            url      : '/editor?config=requirements&'
        },{ // Design Reviews
            icon     : 'icon-markup',
            title    : 'Design Reviews',
            subtitle : 'Perform online design reviews',
            url      : '/reviews'
        },{ // Class Browser
            icon     : 'icon-book',
            title    : 'Class Browser',
            subtitle : 'Use classification for your data research',
            url      : '/classes'
        },{ // Product Data Explorer
            icon     : 'icon-trend-chart',
            title    : 'Product Data Explorer',
            subtitle : 'Track design maturity using defined KPIs',
            url      : '/explorer'
        // },{ // M/E/P BOM Editor
        //     icon     : 'icon-cpu',
        //     title    : 'M/E/P Editor',
        //     subtitle : 'Define mechatronic Bill of Materials',
        //     url      : '/mep'
        // },{ // Procurement & Production Management
        //     icon     : 'icon-raw-material',
        //     title    : 'Material Requirements Planning',
        //     subtitle : 'Manage material demand & delivery',
        //     url      : '/mrp'
        },{ // Service Portal
            icon     : 'icon-service',
            title    : 'Service Portal',
            subtitle : 'Real time spare parts information',
            url      : '/service'
        }]
    }],[{
        label      : 'Dashboards',
        adminsOnly : false,
        commands   : [
          { // Problem Reporting Dashboard
            icon     : 'icon-important',
            title    : 'Problem Reporting Dashboard',
            subtitle : 'Capture and resolve problem reports',
            url      : '/dashboard?wsId=82'
        },{ // Non Conformances Dashboard
            icon     : 'icon-released',
            title    : 'Non Conformances Dashboard',
            subtitle : 'Capture and resolve quality issues',
            url      : '/dashboard?wsId=98'
        },{ // Change Requests Dashboard
            icon     : 'icon-workflow',
            title    : 'Change Requests Dashboard',
            subtitle : 'Create and manage Change Requests',
            url      : '/dashboard?wsId=83'
        },{ // Change Orders Dashboard
            icon     : 'icon-markup',
            title    : 'Change Orders Dashboard',
            subtitle : 'Create and manage Change Orders & Tasks',
            url      : '/dashboard?wsId=84'
        },{ // Change Tasks Dashboard
            icon     : 'icon-mow',
            title    : 'Change Tasks Dashboard',
            subtitle : 'Review, perform and complete assigned tasks',
            url      : '/dashboard?wsId=80'    
        },{ // Reports Dashboard
            icon     : 'icon-dashboard',
            title    : 'Reports Dashboard',
            subtitle : 'Gain insights using your PLM reports',
            url      : '/reports'
        },{ // Projects Dashboard
            icon     : 'icon-timeline',
            title    : 'Projects Dashboard',
            subtitle : 'Review timeline of NPI projects in progress',
            url      : '/projects'
        }]
    }],[{
        label      : 'Administration Utilities',
        adminsOnly : true,
        commands   : [{
            icon     : 'icon-status',
            title    : 'Data Manager',
            subtitle : 'Automate data processing tasks',
            url      : '/data'
        },{
            icon     : 'icon-rules',
            title    : 'Tenant Comparison',
            subtitle : 'Deploy changes securely with automated comparison',
            url      : '/comparison'
        },{
            icon     : 'icon-bar-chart-stack',
            title    : 'Tenant Insights',
            subtitle : 'Track user activity and data creation in your tenant',
            url      : '/insights'
        },{
            icon     : 'icon-stopwatch',
            title    : 'Administration Shortcuts',
            subtitle : 'Provides quick access to frequently used admin panels',
            url      : '/shortcuts'
        }]
    },{
        label      : 'Advanced Administration Utilities',
        adminsOnly : true,
        commands   : [{
            icon     : 'icon-problem',
            title    : 'Outstanding Work Report',
            subtitle : 'Review &amp update Outstanding Work lists of users',
            url      : '/outstanding-work'
        },{
            icon     : 'icon-group',
            title    : 'User Settings Manager',
            subtitle : 'Configure standards for new and existing users',
            url      : '/users'
        },{
            icon     : 'icon-health-monitor',
            title    : 'UX Server Monitoring',
            subtitle : 'Review server health, sessions and storage',
            url      : '/monitoring'            
        }]
    }]
]



// ---------------------------------------------------------------------------------------------------------------------------
//  SERVER ROUTING
// ---------------------------------------------------------------------------------------------------------------------------
exports.server = {
    landingPage     : '',  // Set the default URL to be opened if no app URL is provided (ie. '/portal', default is '')
    servicesEnabled : {    // Defines the applications to enable. When an application is set to false, an error 404 page will be shown when users try accessing the given page.
        
        // End User Applications
        abom           : true,  // Asset BOM Editor
        bop            : true,  // Bill of Processes Editor
        classes        : true,  // Class Browser
        client         : true,  // Mobile Client
        compare        : true,  // BOM Comparison
        dashboard      : true,  // Process Dashboard
        editor         : true,  // Specification Editor
        explorer       : true,  // Product Data Explorer
        impactanalysis : true,  // Change Impact Analysis
        instances      : true,  // BOM Instances Editor
        mbom           : true,  // Manufacturing BOM Editor
        navigator      : true,  // Workspace Navigator
        pbom           : true,  // Process BOM Editor
        portal         : true,  // PLM POrtal
        portfolio      : true,  // Product Portfoliio Catalog
        projects       : true,  // Projects Dashobard
        reports        : true,  // Reports Dashboard
        reviews        : true,  // Design Reviews
        sbom           : true,  // Service BOM Editor
        service        : true,  // Service Portal
        variants       : true,  // Variants Manager
        
        // Applications in Development
        dpp            : true,  // Digital Product Passports
        inspections    : true,  // Quality Inspections
        matrix         : true,  // Matrix Displays (ie Requirements Validation)
        mep            : true,  // M/E/P BOM Editor
        mrp            : true,  // Material Requirements Planning

        // Administration Utitliies
        comparison         : true,  // Tenant Comparison
        data               : true,  // Data Manager
        insights           : true,  // Tenant Insights
        'outstanding-work' : true,  // Outstanding Works Report
        shortcuts          : true,  // Administration Shortcuts
        users              : true,  // User Settings Manager

        // Addins
        similar               : true,  // Browse similar items based on classification
        'item-classification' : true,  // Manage Item Classification
        context               : true,  // Item Where used
        item                  : true,  // Item Master Data
        login                 : true,  // PDM Login
        'pdm-search'          : true,  // PDM Search
        projects              : true,  // Engineering Projects
        tasks                 : true,  // My Tasks List

        // Framework Services
        docs               : true,
        landing            : true,
        troubleshooting    : true,
        start              : true,
        gallery            : true,
        monitoring         : true,  // System Monitoring
        template           : true,
        playground         : true,
        studio             : true,
        'chrome-extension' : true,

    }
}



// ---------------------------------------------------------------------------------------------------------------------------
//  CHOROME EXTENSION CONFIGURATION
// ---------------------------------------------------------------------------------------------------------------------------
// Configure the commands to be added to the Fusion Manage main menu and the buttons to be added to matching item's header
exports.chrome = {
    commands : [{
        id    : 'users',
        url   : '/users',
        label : 'User Settings Manager',
        icon  : 'zmdi-accounts-list',
        order : 101
    },{
        id    : 'data',
        url   : '/data',
        label : 'Data Manager',
        icon  : 'zmdi-storage',
        order : 102
    },{
        id    : 'tenant-comparison',
        url   : '/comparison',
        label : 'Tenant Comparison',
        icon  : 'zmdi-blur-linear',
        order : 103
    },{   
        id    : 'insights',
        url   : '/insights',
        label : 'Tenant Insights',
        icon  : 'zmdi-graphic-eq',
        order : 104
    },{
        id    : 'outstanding-work',
        url   : '/outstanding-work',
        label : 'Outstanding Work Report',
        icon  : 'zmdi-assignment-account',
        order : 105 
    },{
        id    : 'system-monitor',
        url   : '/monitoring',
        label : 'UX Server Monitoring',
        icon  : 'zmdi-view-dashboard',
        order : 110
    }],  
    buttons : [
      { // Change Impact Analysis for PR, CR and CO
        id         : 'cia',
        url        : '/impactanalysis?',
        label      : 'Change Impact Analysis',
        workspaces : ['problemReports', 'changeRequests', 'changeOrders']
    },{ // Requirements Specification Editor for Products, Equipments and Requirements
        id         : 'editor-requirements',
        url        : '/editor?config=requirements&working=true&',
        label      : 'Edit Requirements Specification',
        icon       : 'zmdi-file-text',
        workspaces : ['products', 'equipments', 'requirements']
    // },{ // Requirements Validation Matrix for Equipments
    //     id         : 'equipment-requirements-validation',
    //     url        : '/matrix?profile=equipment-requirements&',
    //     label      : 'Requirements Validation Matrix',
    //     icon       : 'zmdi-badge-check',
    //     workspaces : ['equipments']
    // },{ // Requirements Validation Matrix for Products
    //     id         : 'product-requirements-validation',
    //     url        : '/matrix?profile=product-requirements&',
    //     label      : 'Requirements Validation Matrix',
    //     icon       : 'zmdi-badge-check',
    //     workspaces : ['products']
    // },{ // Requirements Validation Matrix for Requirements Specifications
    //     id         : 'specification-requirements-validation',
    //     url        : '/matrix?profile=specification-requirements&',
    //     label      : 'Requirements Validation Matrix',
    //     icon       : 'zmdi-badge-check',
    //     workspaces : ['requirementSpecifications']
    },{ // BOM Comparison for Items
        id         : 'compare',
        url        : '/compare?compareWith=self&',
        label      : 'Compare',
        icon       : 'zmdi-compare',
        workspaces : ['items']     
    },{ // Browse Class of Item
        id         : 'class-browser',
        url        : '/classes?',
        label      : 'Browse Class',
        icon       : 'zmdi-labels',
        workspaces : ['items']               
    },{ // Product Data Explorer for Items   
        id         : 'pde',
        url        : '/explorer?',
        label      : 'Product Data Explorer',
        icon       : 'zmdi-chart',
        workspaces : ['items']    
    },{ // Product Data Explorer for Projects and Equipments
        id         : 'insights-context',
        url        : '/explorer?options=fieldIdEBOM:ENGINEERING_BOM&',
        label      : 'Insights',
        icon       : 'zmdi-chart',
        workspaces : ['products', 'equipments']                   
    },{ // Product Data Explorer for Engineering Projects
        id         : 'insights-epm',
        url        : '/explorer?options=fieldIdEBOM:DELIVERABLE_4&',
        label      : 'Insights',
        icon       : 'zmdi-chart',
        workspaces : ['engineeringProjects']                   
    },{ // Manufacturing BOM Editor for Items
        id         : 'mbom',
        url        : '/mbom?',
        label      : 'Edit Manufacturing BOM',
        workspaces : ['items']
    // },{ // MRP for Equipments
    //     id         : 'mrp-equipments',
    //     url        : '/mrp?',
    //     label      : 'MRP',
    //     workspaces : ['equipments']
    },{ // Manufacturing BOM Editor for Products
        id         : 'mbom-products',
        url        : '/mbom?options=contextfieldidebom:ENGINEERING_BOM,contextfieldidmbom:MANUFACTURING_BOM&',
        label      : 'Edit MBOM',
        workspaces : ['products']
    },{ // Manufacturing BOM Editor for Equipments
        id         : 'mbom-equipments',
        url        : '/mbom?options=contextfieldidebom:ENGINEERING_BOM,contextfieldidmbom:MANUFACTURING_BOM&',
        label      : 'Edit Manufacturing BOM',
        workspaces : ['equipments']               
    },{ // Variants Manager for Items
        id         : 'variants-items',
        url        : '/variants?',
        label      : 'Manage Variants',
        workspaces : ['items']   
    },{ // Variants Manager for Products
        id         : 'variants-products',
        url        : '/variants?options=fieldIdEBOM:ENGINEERING_BOM&',
        label      : 'Manage Variants',
        workspaces : ['products']     

    },{ // BOM Instances management for Equipments
        id         : 'instances',
        url        : '/instances?',
        label      : 'Edit BOM Instances',
        workspaces : ['equipments']
    },{ // As-Built BOM editor for equipments
        id         : 'abom',
        url        : '/abom?',
        label      : 'Edit As-Built BOM',
        workspaces : ['equipments']
    },{ // Service BOM Editor for Products and Equipments
        id         : 'sbom',
        url        : '/sbom?',
        label      : 'Edit Service BOM',
        workspaces : ['products', 'equipments']    
    },{ // Service Portal for Items, Products and Equipments
        id         : 'service-portal',
        url        : '/service?',
        label      : 'Service Portal',
        icon       : 'zmdi-wrench',
        workspaces : ['items', 'products', 'equipments']    
    }
    // #region  Placeholders for definition of site specific MBOMs
        //  ,{  // Manufacturing BOM Editor for Items Site A
        //     id         : 'mbom',
        //     url        : '/mbom?options=site:A&',
        //     label      : 'Edit MBOM site A',
        //     workspaces : ['items']
        //  },{ // Manufacturing BOM Editor for Items Site B
        //     id         : 'mbom',
        //     url        : '/mbom?options=site:B&',
        //     label      : 'Edit MBOM site B',
        //     workspaces : ['items']
        //  }, { // Manufacturing BOM Editor for Products Site A
        //     id         : 'mbom-products',
        //     url        : '/mbom?options=contextfieldidebom:ENGINEERING_BOM,contextfieldidmbom:MANUFACTURING_BOM,site:A&',
        //     label      : 'Edit MBOM site A',
        //     workspaces : ['products']
        // },{ // Manufacturing BOM Editor for Products Site B
        //     id         : 'mbom-products',
        //     url        : '/mbom?options=contextfieldidebom:ENGINEERING_BOM,contextfieldidmbom:MANUFACTURING_BOM,site:B&',
        //     label      : 'Edit MBOM site B',
        //     workspaces : ['products']
        // } 
    // #endregion    
    ],
    customStyle : true
}



// ---------------------------------------------------------------------------------------------------------------------------
//  THEME COLORS
// ---------------------------------------------------------------------------------------------------------------------------
// Defines primary colors to be used
exports.colors = {

    red     : '#dd2222',
    yellow  : '#faa21b',
    green   : '#6a9728',
    blue    : '#0696d7',
    list    : ['#CE6565', '#E0AF4B', '#E1E154', '#90D847', '#3BD23B', '#3BC580', '#3BBABA', '#689ED4', '#5178C8', '#9C6BCE', '#D467D4', '#CE5C95'],
    vectors : {
        red     : [221/255,  34/255, 34/255, 0.8],
        yellow  : [250/255, 162/255, 27/255, 0.8],
        green   : [106/255, 151/255, 40/255, 0.8],
        blue    : [   0.02,    0.58,   0.84, 0.8],
        gray    : [    0.8,     0.8,    0.8, 0.6],
        white   : [      1,       1,      1, 0.8],
        list    : [
            [206/255, 101/255, 101/255, 0.8],
            [224/255, 175/255,  75/255, 0.8], 
            [225/255, 225/255,  84/255, 0.8], 
            [144/255, 216/255,  71/255, 0.8], 
            [ 59/255, 210/255,  59/255, 0.8], 
            [ 59/255, 197/255, 128/255, 0.8], 
            [ 59/255, 186/255, 186/255, 0.8], 
            [104/255, 158/255, 212/255, 0.8], 
            [ 81/255, 120/255, 200/255, 0.8], 
            [156/255, 107/255, 206/255, 0.8], 
            [212/255, 103/255, 212/255, 0.8], 
            [206/255,  92/255, 149/255, 0.8]
        ]
    }

}
let bomComparisonCounters = {}
let dataItemVersions      = [];
let links                 = {};
let bomFinishedLoading    = {};
let syncScrollBOM         = '';
let comparisonKey         = 'data-level-path';
let comparisonSplitBy     = '.';

const idViewerLeft   = 'viewerLeft';
const idViewerRight  = 'viewerRight';
const idBOMLeft      = 'bomLeft';
const idBOMRight     = 'bomRight';
const idDetailsLeft  = 'detailsLeft';
const idDetailsRight = 'detailsRight';
const classNames     = {
    match             : 'bom-comparison-match',
    differentQuantity : 'bom-comparison-different-quantity',
    differentRevision : 'bom-comparison-different-revision',
    differentNumber   : 'bom-comparison-different-number',
    missing           : 'bom-comparison-missing',
    placeholder       : 'bom-comparison-placeholder'
}

let paramsDetailsLeft, paramsDetailsRight, paramsBOMLeft, paramsBOMRight;


$(document).ready(function() {
    
    appendOverlay();
    setUIEvents();

    let compareBy   = urlParameters.compareby   || 'number';
    let compareWith = urlParameters.comparewith || '';
    let compareSelf = (compareWith === 'self') ? true : (compareWith === urlParameters.dmsid);
    let requests    = [ 
        $.get('/plm/details', { link : urlParameters.link }),
        $.get('/plm/versions'  , { link : urlParameters.link }) 
    ];

    compareBy = compareBy.toLowerCase();

    if(compareBy === 'partnumber') {
        comparisonKey     = 'data-number-path';
        comparisonSplitBy = '|';
        $('#compare-by-number').addClass('toggle-off').removeClass('toggle-on');
    } else $('#compare-by-number').removeClass('toggle-off').addClass('toggle-on');

    getFeatureSettings('bomcompare', requests, function(responses) {

        dataItemVersions         = responses[1];
        links.left               = urlParameters.link;
        bomFinishedLoading.left  = false;
        bomFinishedLoading.right = false;

        if(compareSelf) {
            let versionsCount = responses[1].data.versions.length;
            if(versionsCount > 1) {
                let workingId = responses[1].data.versions[0].__self__.split('/').pop();
                if(workingId === urlParameters.dmsId) {
                    if(dataItemVersions.data.versions.length > 1) {
                        compareWith = responses[1].data.versions[1].__self__.split('/').pop();
                    }
                } else compareWith = workingId;
            } else compareWith = '';
        }
        
        $('#header-subtitle').html(responses[0].data.title);

        paramsDetailsLeft    = config.panels.insertDetailsLeft;
        paramsDetailsLeft.id = idDetailsLeft;    

        paramsDetailsRight    = config.panels.insertDetailsRight;
        paramsDetailsRight.id = idDetailsRight;  
       
        paramsBOMRight                      = config.panels.insertBOMRight;
        paramsBOMRight.id                   = idBOMRight;
        paramsBOMRight.collapseContents     = true;
        paramsBOMRight.treeSortByPartNumber = (compareBy === 'partnumber');
        paramsBOMRight.onClickItem          = function(elemClicked) { clickBOMItem(elemClicked, 'Right'); };
        paramsBOMRight.afterCompletion      = function(id) {
            updateRevisionProperty(id, idBOMRight); 
            bomFinishedLoading.right = true; 
            afterBOMCompletion(id, idBOMLeft); 
        };

        insertViewer(urlParameters.link, {
            id            : idViewerLeft,
            viewerId      : 0,
            syncViewpoint : true,
            syncExplosion : true,
            features      : config.viewerFeatures
        });
        
        paramsBOMLeft = config.panels.insertBOMLeft;
        paramsBOMLeft.id                   = idBOMLeft;
        paramsBOMLeft.collapseContents     = true;
        paramsBOMLeft.treeSortByPartNumber = (compareBy === 'partnumber');
        paramsBOMLeft.onClickItem          = function(elemClicked) { clickBOMItem(elemClicked, 'Left'); };
        paramsBOMLeft.afterCompletion      = function(id) { 
            updateRevisionProperty(id, idBOMLeft); 
            bomFinishedLoading.left = true; 
            afterBOMCompletion(id, idBOMRight); 
        };

        insertBOM(urlParameters.link, paramsBOMLeft);  

        insertDetails(urlParameters.link, paramsDetailsLeft);

        if(compareWith !== '') openComparisonItem('/api/v3/workspaces/' + common.workspaceIds.items + '/items/' + compareWith);
        else $('body').removeClass('no-selector');

        let paramSearch = config.panels.insertSearch;
            paramSearch.id           = 'search';
            paramSearch.workspaceIds = [ common.workspaceIds.items ];
            paramSearch.onClickItem  = function(elemClicked) { openSelectedItem(elemClicked); }

        insertSearch(paramSearch);

        let paramRevisions = config.panels.insertRevisions;
            paramRevisions.onClickItem = function(elemClicked) { openSelectedItem(elemClicked); }

        insertRevisions(urlParameters.link, paramRevisions);

        let paramsRecentItems = config.panels.insertRecentItems;
            paramsRecentItems.workspacesIn = [ common.workspaceIds.items ],
            paramsRecentItems.onClickItem  = function(elemClicked) { openSelectedItem(elemClicked); }

        insertRecentItems(paramsRecentItems);

        let paramsBookmarks = config.panels.insertBookmarks;
            paramsBookmarks.workspacesIn = [ common.workspaceIds.items ],
            paramsBookmarks.onClickItem  = function(elemClicked) { openSelectedItem(elemClicked); }        

        insertBookmarks(paramsBookmarks);

    });

});

function setUIEvents() {

    $('#compare-selected').click(function() {

        let elemLeft  = $('#' + idBOMLeft  + '-content').find('.content-item.selected');
        let elemRight = $('#' + idBOMRight + '-content').find('.content-item.selected');

        if(elemLeft.length  === 0) return;
        if(elemRight.length === 0) return;

        let dmsIdLeft  =  elemLeft.attr('data-link').split('/').pop();
        let dmsIdRight = elemRight.attr('data-link').split('/').pop();
        let url        = document.location.href;

        url = updateURLParameter(url, 'dmsid',       dmsIdLeft,  false);
        url = updateURLParameter(url, 'compareWith', dmsIdRight, false);

        window.open(url);


    });
    $('#toggle-sync-viewers').click(function() {
        $(this).toggleClass('toggle-on').toggleClass('toggle-off');
        viewersSyncDisabled = $(this).hasClass('toggle-off');
    });
    $('#align-viewers').click(function() {
        alignRightViewer();
    });
    $('#toggle-details').click(function() {
        $('body').toggleClass('no-details-panels');
        $(this).toggleClass('toggle-on').toggleClass('toggle-off');
    });

    $('#viewer-size').click(function() {
        $('body').removeClass('viewer-size-normal')
            .removeClass('viewer-size-large')
            .removeClass('viewer-size-small')
            .removeClass('viewer-size-float')
            .removeClass('viewer-size-none');
        $('body').addClass('viewer-size-' + $(this).val());
        viewerResize(250);
    });    

    $('#open-selector').click(function() {
        $('body').toggleClass('no-selector');
    });

    $('#panel-tabs div').click(function() {
        $(this).addClass('selected').siblings().removeClass('selected');
        let id = $(this).attr('data-content-id');
        let elemContent = $('#' + id);
        elemContent.removeClass('hidden').siblings().addClass('hidden');
    });

    $('#panel-tabs div').first().click();

    $('.button.counter'           ).click(function(e) { clickCounter(    $(this)); });
    $('.button.counter .icon-prev').click(function(e) { clickPrevNext(e, $(this)); });
    $('.button.counter .icon-next').click(function(e) { clickPrevNext(e, $(this)); });

    $('#hide-matches').click(function(e) {
        e.stopPropagation();
        $('body').toggleClass('hide-matches');
        if($('body').hasClass('hide-matches')) { $('.' + classNames.match).addClass('hidden'); }
        else $('.' + classNames.match).removeClass('hidden');
        collapseAllNodes(idBOMLeft);
        collapseAllNodes(idBOMRight);
    });

    $('#apply-colors').click(function() {
        $(this).toggleClass('toggle-on').toggleClass('toggle-off');
        if($(this).hasClass('toggle-off')) {
            viewerResetColors({ id : idViewerLeft });
            viewerResetColors({ id : idViewerRight });  
        } else applyViewerColors();
    });

    $('#compare-by-number').click(function() {
        $(this).toggleClass('toggle-on').toggleClass('toggle-off');
        toggleComparisonMode();
    });

}


// Open comparison for selected item (or item defined by URL)
function openSelectedItem(elemClicked) {

    let link = elemClicked.attr('data-link');
    openComparisonItem(link);

}
function openComparisonItem(link) {

    $('body').addClass('no-selector');

    $('*').removeClass(classNames.match);
    $('*').removeClass(classNames.differentNumber);
    $('*').removeClass(classNames.differentQuantity);
    $('*').removeClass(classNames.differentRevision);   
    $('*').removeClass(classNames.missing);   
    
    $('.' + classNames.placeholder).remove();

    updateURLParameter(null, 'compareWith', link.split('/').pop(), true);
    
    links.right              = link;
    bomFinishedLoading.right = false;

    insertViewer(link, {
        id            : idViewerRight,
        viewerId      : 1,
        syncViewpoint : true,
        syncExplosion : true,
        features      : config.viewerFeatures
    });

    insertBOM(link, paramsBOMRight);

    insertDetails(link, paramsDetailsRight);

}


// Enable comparison of revision based on property instead of PLM item revision value
function updateRevisionProperty(id, idBOM) {

    if(settings[id].revisionFieldId == null) return;
    if(settings[id].revisionFieldId ===  '') return;

    const elemTop   = $('#' + idBOM);
    const className = '.tree-column-' + settings[id].revisionFieldId.toLowerCase();

    elemTop.find(className).addClass('tree-column-revision');

}



// Once both BOMs finished loading, start comparison
function afterBOMCompletion(id, idOther) {

    $('#' + id + '-action-expand-all'  ).click(function() { expandAllNodes(idOther);   });
    $('#' + id + '-action-collapse-all').click(function() { collapseAllNodes(idOther); });

    if(bomFinishedLoading.left  === false) return;
    if(bomFinishedLoading.right === false) return;

    compareBOMs();
    setBOMComparisonEvents();

}
function compareBOMs() {

    let elemTBodySource = $('#' + idBOMLeft  + '-tbody');
    let elemTBodyTarget = $('#' + idBOMRight + '-tbody');

    let elemSource = elemTBodySource.children('.content-item').first();
    let elemTarget = elemTBodyTarget.children('.content-item').first();

    compareBOMRow(elemSource, elemTarget);
    setBOMComparionsCounters();

}
function compareBOMRow(elemSource, elemTarget) {

    let levelSource = elemSource.attr(comparisonKey);
    let levelTarget = elemTarget.attr(comparisonKey);

    if(comparisonSplitBy === '|') {

        levelSource = levelSource.slice(levelSource.indexOf(comparisonSplitBy) + 1);
        levelTarget = levelTarget.slice(levelTarget.indexOf(comparisonSplitBy) + 1);

    }

    if(levelSource === levelTarget) {
        if(elemSource.attr('data-root-link') === elemTarget.attr('data-root-link')) {
            if(elemSource.attr('data-revision') === elemTarget.attr('data-revision')) {
                if(elemSource.attr('data-quantity') === elemTarget.attr('data-quantity')) {
                    result = 'match';
                } else { result = 'different-quantity'; }
            } else { result = 'different-revision'; }
        } else { result = 'different-root'; }

        switch (result) {

            case 'different-root':
                elemSource.addClass(classNames.differentNumber);
                elemTarget.addClass(classNames.differentNumber);
                // elemSource = elemSource.next();
                // elemTarget = elemTarget.next();
                // bomComparisonCounters.mmRoot++;
                break;

            case 'different-quantity':
                elemSource.addClass(classNames.differentQuantity);
                elemTarget.addClass(classNames.differentQuantity);
                // elemSource = elemSource.next();
                // elemTarget = elemTarget.next();
                // bomComparisonCounters.mmQuantity++;
                break;

            case 'different-revision':
                elemSource.addClass(classNames.differentRevision);
                elemTarget.addClass(classNames.differentRevision);
                // elemSource = elemSource.next();
                // elemTarget = elemTarget.next();
                // bomComparisonCounters.mmRevision++;
                break;

            case 'match':
                elemSource.addClass(classNames.match);
                elemTarget.addClass(classNames.match);

                // bomComparisonCounters.match++;
                break;

        }

        elemSource = elemSource.next();
        elemTarget = elemTarget.next();

    } else {
    
        let lowerLevel = getLowerLevel(levelSource, levelTarget);

        if(lowerLevel === 'source') {

            // elemSource.addClass('bom-comparison-missing');
            insertBOMComparisonPlaceholder(elemSource, elemTarget);
            
            elemSource = elemSource.next();


            // let elemPlaceholder = $('<tr></tr>').insertBefore(elemTarget)
            //     .addClass('content-item')
            //     .addClass('bom-comparison-placeholder');

            // $('<td></td>').appendTo(elemPlaceholder)
            //     .attr('colspan', elemTarget.children().length);

        } else {

            insertBOMComparisonPlaceholder(elemTarget, elemSource);

           elemTarget = elemTarget.next();

            // let elemPlaceholder = $('<tr></tr>').insertBefore(elemSource)
            //     .addClass('content-item')
            //     .addClass('bom-comparison-placeholder');

            // $('<td></td>').appendTo(elemPlaceholder)
            //     .attr('colspan', elemSource.children().length);
        }

    }

    if(elemSource.length === 0) {
        if(elemTarget.length > 0) {
            do {
                let elemAfter = $('#' + idBOMLeft + '-tbody').children().last();
                insertBOMComparisonPlaceholder(elemTarget, null, elemAfter);
                elemTarget = elemTarget.next();
            } while (elemTarget.length > 0);
        }
        collapseAllNodes(idBOMLeft);
        collapseAllNodes(idBOMRight);
        return;
    } else if (elemTarget.length === 0) {
        if(elemSource.length > 0) {
            do {
                let elemAfter = $('#' + idBOMRight + '-tbody').children().last();
                insertBOMComparisonPlaceholder(elemSource, null, elemAfter);
                elemSource = elemSource.next();
            } while (elemSource.length > 0);
        }
        collapseAllNodes(idBOMLeft);
        collapseAllNodes(idBOMRight);
        return;
    }

    compareBOMRow(elemSource, elemTarget);

}
function getLowerLevel(levelSource, levelTarget) {

    if(typeof levelSource === 'undefined') return 'target';
    if(typeof levelTarget === 'undefined') return 'source';
        
    let levelsSource = levelSource.split(comparisonSplitBy);
    let levelsTarget = levelTarget.split(comparisonSplitBy);

    for(let index in levelsSource) {

        if(levelsTarget.length > index) {
            
            const levelComparison = compareValues(levelsSource[index], levelsTarget[index]);

            if(levelComparison ===  1) return 'target';
            if(levelComparison === -1) return 'source';
            
        }
    }

}
function insertBOMComparisonPlaceholder(elemReference, elemBefore, elemAfter) {

    elemReference.addClass(classNames.missing);

    const level = elemReference.attr('data-level');
            
    let elemPlaceholder = $('<tr></tr>')
        .addClass('content-item')
        .addClass(classNames.placeholder)
        .addClass(classNames.missing)
        .addClass('level-' + level)
        .attr('data-level', level);

    $('<td></td>').appendTo(elemPlaceholder)
        .addClass('tree-color');

    $('<td></td>').appendTo(elemPlaceholder)
        .addClass('tree-placeholder')
        .attr('colspan', elemReference.children().length - 1);

    if(elemBefore !== null) elemPlaceholder.insertBefore(elemBefore); else elemPlaceholder.insertAfter(elemAfter);

}


// After comparison, set UI events to sync BOM interactions
function setBOMComparisonEvents() {

    syncBOMScrolling(idBOMLeft, idBOMRight);
    syncBOMScrolling(idBOMRight, idBOMLeft);

    syncBOMHovering(idBOMLeft, idBOMRight);
    syncBOMHovering(idBOMRight, idBOMLeft);
    
    syncBOMToggles(idBOMLeft, idBOMRight);
    syncBOMToggles(idBOMRight, idBOMLeft);

} 
function syncBOMScrolling(idSource, idTarget) {

    $('#' + idSource + '-content').on('scroll', function() {
        if(syncScrollBOM === '') {
            syncScrollBOM = idSource;
            $('#' + idTarget + '-content').scrollTop($('#' + idSource + '-content').scrollTop());
        }
        syncScrollBOM = '';
    });

}
function syncBOMHovering(idSource, idTarget) {

    $('#' + idSource + '-tbody').children().mouseover(function() {
        let index = $(this).index();
        $('#' + idTarget + '-tbody').children('.hovering').removeClass('hovering');
        $('#' + idTarget + '-tbody').children(':eq(' + index + ')').addClass('hovering');        
    });

    $('#' + idSource + '-content' ).mouseleave(function() { $('*').removeClass('hovering'); })

} 
function syncBOMToggles(idSource, idTarget) {

    $('#' + idSource + '-tbody').find('.tree-nav').click(function() {

        let elemClicked = $(this).closest('.content-item');
        let index       = elemClicked.index();
        let elemMatch   = $('#' + idTarget + '-tbody').children(':eq(' + index + ')');

        if(elemClicked.hasClass('collapsed')) elemMatch.addClass('collapsed'); else elemMatch.removeClass('collapsed');

        $('#' + idSource + '-tbody').children('.content-item').each(function() {
            let isHidden = $(this).hasClass('hidden');
            index        = $(this).index();
            elemMatch    = $('#' + idTarget + '-tbody').children(':eq(' + index + ')');
            if(isHidden) elemMatch.addClass('hidden'); else elemMatch.removeClass('hidden');
        });
        
    });

}


// Rotate and move the model in the right viewer so it matches the orientation and position of the model in the left viewer
function alignRightViewer() {

    const viewerLeft  = getViewerInstance(idViewerLeft );
    const viewerRight = getViewerInstance(idViewerRight);

    if(viewerLeft  === null || viewerLeft.viewer  === null || !viewerLeft.geometryLoaded ) return;
    if(viewerRight === null || viewerRight.viewer === null || !viewerRight.geometryLoaded) return;

    const modelLeft  = viewerLeft.viewer.model;
    const modelRight = viewerRight.viewer.model;

    if(!modelLeft || !modelRight) return;

    // The transformation is calculated only once per model, while its placement is untouched, and then reapplied by further clicks
    // Measuring a model that already has a placement transform does not return reliable bounds
    if(typeof modelRight.alignMatrix === 'undefined') {

        // Rotation: map the up/front directions of the right model (which define its home view) onto the ones of the left model
        const frameLeft  = getViewerModelFrame(viewerLeft.viewer);
        const frameRight = getViewerModelFrame(viewerRight.viewer);
        const rotation   = new THREE.Matrix4();

        if(frameLeft.front !== null && frameRight.front !== null) {
            rotation.copy(getFrameMatrix(frameLeft)).multiply(getFrameMatrix(frameRight).transpose());
        } else {
            rotation.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(frameRight.up, frameLeft.up));
        }

        // Translation: the rotated model is measured and then moved to the lower corner of the left model
        modelRight.setPlacementTransform(rotation);

        const delta = getModelBounds(modelLeft).min.clone().sub(getModelBounds(modelRight).min);

        modelRight.alignMatrix = new THREE.Matrix4().makeTranslation(delta.x, delta.y, delta.z).multiply(rotation);
        modelRight.alignUp     = frameLeft.up;

    }

    modelRight.setPlacementTransform(modelRight.alignMatrix);

    // The right viewer now works in the coordinate system of the left model
    viewerRight.viewer.navigation.setWorldUpVector(modelRight.alignUp.clone());
    viewerRight.viewer.impl.invalidate(true, true, true);

    if(!viewersSyncDisabled) {
        const navigation = viewerLeft.viewer.navigation;
        viewerRight.viewer.syncingViewPoint = true;
        viewerRight.viewer.navigation.setView(navigation.getPosition(), navigation.getTarget());
        viewerRight.viewer.navigation.setCameraUpVector(navigation.getCameraUpVector());
    }

}
function getViewerModelFrame(viewer) {

    const autocam = viewer.autocam;
    const up      = (autocam && autocam.sceneUpDirection)    ? autocam.sceneUpDirection.clone()    : new THREE.Vector3().fromArray(viewer.model.getUpVector());
    const front   = (autocam && autocam.sceneFrontDirection) ? autocam.sceneFrontDirection.clone() : null;

    up.normalize();

    // Front must be usable, meaning not parallel to up
    if(front !== null) {
        front.sub(up.clone().multiplyScalar(front.dot(up)));
        if(front.lengthSq() < 1e-6) return { up : up, front : null };
        front.normalize();
    }

    return { up : up, front : front };

}
function getFrameMatrix(frame) {

    const side = new THREE.Vector3().crossVectors(frame.up, frame.front);

    return new THREE.Matrix4().makeBasis(side, frame.up, frame.front);

}
function getModelBounds(model) {

    const fragments = model.getFragmentList();
    const box       = new THREE.Box3();
    const fragBox   = new THREE.Box3();

    for(let i = 0; i < fragments.getCount(); i++) {
        fragments.getWorldBounds(i, fragBox);
        box.union(fragBox);
    }

    return box;

}


// BOM selection event
function clickBOMItem(elemClicked, side) {

    const link       = elemClicked.attr('data-link');
    const isSelected = elemClicked.hasClass('selected');
    const syncView   = $('#toggle-sync-viewers').hasClass('toggle-on');
    const index      = elemClicked.index();
    const idBOMOther = (side === 'Left') ? idBOMRight : idBOMLeft;
    const fitLeft    = (side === 'Left')  || (!syncView);
    const fitRight   = (side === 'Right') || (!syncView);
    const usePaths   = common.viewer.cacheInstances || false;

    $('.tree-item').removeClass('selected');

    if(isSelected) {

        let elemOther = $('#' + idBOMOther).find('.content-item:eq(' + index + ')');
        let linkLeft  = link;
        let linkRight = link;
        let pathLeft  = (usePaths) ? elemClicked.attr('data-number-path') : elemClicked.attr('data-part-number');
        let pathRight = (usePaths) ? elemClicked.attr('data-number-path') : elemClicked.attr('data-part-number');

        elemClicked.addClass('selected');

        if(elemOther.length === 0) {

            viewerSelectModel(pathLeft, {
                id      : idViewerLeft,
                usePath : usePaths
            });   

        } else {

            if(side === 'Left') {
                linkRight = elemOther.attr('data-link');
                pathRight = (usePaths) ? elemOther.attr('data-number-path') : elemOther.attr('data-part-number');
            } else {
                linkLeft = elemOther.attr('data-link');
                pathLeft = (usePaths) ? elemOther.attr('data-number-path') : elemOther.attr('data-part-number');
            }

            elemOther.addClass('selected');
            treeUpdatePath(elemOther);

            if(typeof pathLeft === 'undefined') {
                viewerHideAll({ id : idViewerLeft });
            } else {
                viewerSelectModel(pathLeft, {
                    id        : idViewerLeft,
                    fitToView : fitLeft,
                    usePath   : usePaths,
                });
            }

            if(typeof pathRight === 'undefined') {
                viewerHideAll({ id : idViewerRight });
            } else {
                viewerSelectModel(pathRight, {
                    id        : idViewerRight,
                    fitToView : fitRight,
                    usePath   : usePaths,
                });
                if(typeof pathLeft !== 'undefined') {
                    $('#compare-selected').removeClass('hidden');
                }
            }

            insertDetails(linkLeft , paramsDetailsLeft);
            insertDetails(linkRight, paramsDetailsRight);

        }

    } else {
        $('#compare-selected').addClass('hidden');
        insertDetails(links.left , paramsDetailsLeft);
        insertDetails(links.right, paramsDetailsRight);
        viewerResetSelection({ id : idViewerLeft  });
        viewerResetSelection({ id : idViewerRight });
        applyViewerColors();
    }

}


// Counters
function setBOMComparionsCounters() {

    let counters = {
        matches   : 0,
        quantity  : 0,
        revision  : 0,
        different : 0,
        missing   : 0
    }

    $('#bomLeft-tbody').children('.content-item').each(function() {

        let elemRow = $(this);

             if(elemRow.hasClass(classNames.match            )) counters.matches++;
        else if(elemRow.hasClass(classNames.differentQuantity)) counters.quantity++;
        else if(elemRow.hasClass(classNames.differentRevision)) counters.revision++;
        else if(elemRow.hasClass(classNames.differentNumber  )) counters.different++;
        else if(elemRow.hasClass(classNames.missing          )) counters.missing++;

    })

    $('#matchingItemsCounter'    ).html(counters.matches  );
    $('#differentQuantityCounter').html(counters.quantity );
    $('#differentRevisionCounter').html(counters.revision );
    $('#differentNumberCounter'  ).html(counters.different);
    $('#missingItemCounter'      ).html(counters.missing  );

}
function clickCounter(elemClicked) {

    viewerResetSelection({ id : idViewerLeft  });
    viewerResetSelection({ id : idViewerRight });    

    elemClicked.toggleClass('active');
    elemClicked.siblings().removeClass('active');

    let isActive         = elemClicked.hasClass('active');
    let classActive      = elemClicked.attr('data-class-name');
    let partNumbersLeft  = [];
    let partNumbersRight = [];

    if(isActive) {

        $('.content-item').hide();
        $('.' + classActive).each(function() {

            $(this).show();
            treeUnhideParents($(this));
            let isLeft = ($(this).closest('.panel-top').attr('id') === idBOMLeft);

            if(isLeft) partNumbersLeft.push($(this).attr('data-number-path'));
            else      partNumbersRight.push($(this).attr('data-number-path'));

        })

        viewerSelectModels(partNumbersLeft, {
            id          : idViewerLeft,
            usePath     : true,
            resetColors : false
        });

        viewerSelectModels(partNumbersRight, {
            id          : idViewerRight,
            fitToView   : false,
            usePath     : true,
            resetColors : false
        });

    } else {

        $('.content-item').show()

    }

}
function clickPrevNext(e, elemClicked) {

    e.preventDefault();
    e.stopPropagation();

    let classActive  = elemClicked.parent().attr('data-class-name');
    let selectNext   = elemClicked.hasClass('icon-next');
    let elemBOMLeft  = $('#' + idBOMLeft);
    let elemSelected = elemBOMLeft.find('.selected');
    let elemResult   = [];
    
    if(elemSelected.length > 0) {

        elemSelected.siblings().removeClass('selected');
        if(!elemSelected.hasClass(classActive)) {
            elemSelected.removeClass('selected');
            elemSelected = [];
        }
    }

    if(elemSelected.length === 0) {

        if(selectNext) elemResult = elemBOMLeft.find('.' + classActive).first();
        else           elemResult = elemBOMLeft.find('.' + classActive).last();

    } else {

        elemSelected.removeClass('selected');

        if(selectNext) {

            elemResult = elemSelected.nextAll('.' + classActive).first();
            if(elemResult.length === 0) elemResult = elemBOMLeft.find('.' + classActive).first().addClass('selected');

        } else {

            elemResult = elemSelected.prevAll('.' + classActive).first();
            if(elemResult.length === 0) elemResult = elemBOMLeft.find('.' + classActive).last().addClass('selected');

        }

    }

    if(elemResult.length > 0) {
        elemResult.addClass('selected');
        let side = (elemResult.closest('.panel-top').hasClass(idBOMLeft)) ?  'Right' : 'Left' ;
        treeScrollToItem(elemResult, 200);
        clickBOMItem(elemResult, side)
    }

}
function applyViewerColors() {

    if($('#apply-colors').hasClass('toggle-off')) return;

    let pathsLeft  = { green : [], yellow : [], red : [] }
    let pathsRight = { green : [], yellow : [], red : [] }

    $('#' + idBOMLeft).find('.leaf').each(function() {
        let elemRow = $(this);
        let path = elemRow.attr('data-number-path');
             if(elemRow.hasClass(classNames.match            )) pathsLeft.green.push(path);
        else if(elemRow.hasClass(classNames.differentQuantity)) pathsLeft.yellow.push(path);
        else if(elemRow.hasClass(classNames.differentRevision)) pathsLeft.yellow.push(path);
        else if(elemRow.hasClass(classNames.differentNumber  )) pathsLeft.red.push(path);
        else if(elemRow.hasClass(classNames.missing          )) pathsLeft.red.push(path);
    });

    $('#' + idBOMRight).find('.leaf').each(function() {
        let elemRow = $(this);
        let path = elemRow.attr('data-number-path');
             if(elemRow.hasClass(classNames.match            )) pathsRight.green.push(path);
        else if(elemRow.hasClass(classNames.differentQuantity)) pathsRight.yellow.push(path);
        else if(elemRow.hasClass(classNames.differentRevision)) pathsRight.yellow.push(path);
        else if(elemRow.hasClass(classNames.differentNumber  )) pathsRight.red.push(path);
        else if(elemRow.hasClass(classNames.missing          )) pathsRight.red.push(path);
    });

    viewerSetColors(pathsLeft.green, {
        id          : idViewerLeft,
        usePath     : true,
        color       : colors.vectors.green,
        resetColors : true
    });
    viewerSetColors(pathsLeft.yellow, {
        id          : idViewerLeft,
        usePath     : true,
        color       : colors.vectors.yellow,
        resetColors : false
    });
    viewerSetColors(pathsLeft.red, {
        id          : idViewerLeft,
        usePath     : true,
        color       : colors.vectors.red,
        resetColors : false
    });

    viewerSetColors(pathsRight.green, {
        id          : idViewerRight,
        usePath     : true,
        color       : colors.vectors.green,
        resetColors : true
    });
    viewerSetColors(pathsRight.yellow, {
        id          : idViewerRight,
        usePath     : true,
        color       : colors.vectors.yellow,
        resetColors : false
    });
    viewerSetColors(pathsRight.red, {
        id          : idViewerRight,
        usePath     : true,
        color       : colors.vectors.red,
        resetColors : false
    });

}


// Toggle comparison mode (number or part number)
function toggleComparisonMode() {

    const elemToggle = $('#compare-by-number');

    if(elemToggle.hasClass('toggle-on')) {
        compareBy         = 'number';
        comparisonKey     = 'data-level-path';
        comparisonSplitBy = '.';
        paramsBOMLeft.treeSortByPartNumber  = false;
        paramsBOMRight.treeSortByPartNumber = false;
    } else {
        compareBy         = 'partnumber';
        comparisonKey     = 'data-number-path';
        comparisonSplitBy = '|';
        paramsBOMLeft.treeSortByPartNumber  = true;
        paramsBOMRight.treeSortByPartNumber = true;
    }

    redrawBOM(idBOMLeft,  idViewerLeft );
    redrawBOM(idBOMRight, idViewerRight);

    compareBOMs();
    setBOMComparisonEvents();

}
function redrawBOM(idBOM, idViewer) {

    if(compareBy === 'partnumber') {
        sortArray(settings[idBOM].bomPartsList, 'path');
    } else {
        sortArray(settings[idBOM].bomPartsList, 'numberPath', 'level');
    }

    let elemTableLeft = $('#' + idBOM + '-table');
        elemTableLeft.html('');

    genBOMHeaders(idBOM, elemTableLeft);
     genTreeTBody(idBOM, elemTableLeft);
      genTreeRows(idBOM, null, settings[idBOM].bomPartsList);

    viewerResetSelection({ id : idViewer });

}
import { Controller } from '@hotwired/stimulus'

// This controller handles the node-selection modal tree (used for the Move
// node operation). See ./app/views/nodes/modals/
const LINK_SELECTOR = '[data-behavior~=sidebar-node-link]:not(.invalid-selection)'

export default class extends Controller {
  static targets = ['currentSelection', 'destinationRadio', 'moveToRoot', 'moveUnder', 'nodeInput', 'nodeRadio', 'submit', 'tree']

  connect() {
    this.$el = $(this.element)
    this.$tree = $(this.treeTarget)

    this.$nodeHiddenInput = $(this.nodeInputTarget)
    this.allowDescendants = this.$el.data('allow-descendants')

    this.disableSubmitBtn()

    this.currentNodeContainer = `[data-node-tree-target~=node][data-node-id='${this.$el.data('node-id')}']`

    this.$destinationRadios = $(this.destinationRadioTargets)
    this.$destinationRadios.on('click', this.selectMoveDestination)

    // When the user selects a node to move to...
    // Bind to $tree rather than to the individual links, because not all
    // links will be present on page load (most are lazy-loaded)
    this.$tree.on('click', LINK_SELECTOR, this.selectNode)
  }

  disconnect() {
    this.$destinationRadios.off('click', this.selectMoveDestination)
    this.$tree.off('click', LINK_SELECTOR, this.selectNode)
  }

  isDescendedFromCurrentNode($nodeLink) {
    return $nodeLink.parents(this.currentNodeContainer).length > 0
  }

  isCurrentNode($nodeLink) {
    return $nodeLink.parent().data('node-id') === this.$el.data('node-id')
  }

  markAsInvalid($nodeLink) {
    // This will prevent the click handler from being called again for this
    // particular link:
    $nodeLink.addClass('invalid-selection').attr('href', 'javascript:void(0)')
  }

  makeActiveSelection($nodeLink) {
    this.$el.find('.active-selection').removeClass('active-selection')
    $nodeLink.addClass('active-selection')
  }

  selectNode = (e) => {
    e.preventDefault()

    // Select the right radio button and run what its click handler runs.
    if (this.hasNodeRadioTarget) {
      this.nodeRadioTarget.checked = true
      this.prepareForMoveToNode()
      this.disableSubmitBtn()
    }

    const $nodeLink = $(e.currentTarget)

    // Nodes can't be moved underneath one of their own descendants:
    if (this.isDescendedFromCurrentNode($nodeLink)) {
      if (!this.allowDescendants || (this.allowDescendants && this.isCurrentNode($nodeLink))) {
        this.markAsInvalid($nodeLink)
        return false
      }
    }

    this.makeActiveSelection($nodeLink)

    const selectedNodeId = $nodeLink.parent().data('node-id')
    this.$nodeHiddenInput.val(selectedNodeId)

    $(this.currentSelectionTarget).text($nodeLink.text())
    this.enableSubmitBtn()
  }

  selectMoveDestination = (e) => {
    const $radio = $(e.currentTarget)
    if ($radio.val() === 'root') {
      // Use 'visibility' instead of hide() so the modal's height doesn't
      // change
      this.prepareForMoveToRoot()
    } else {
      this.prepareForMoveToNode()
      this.disableSubmitBtn()
    }
  }

  prepareForMoveToRoot() {
    $(this.moveUnderTarget).hide()
    $(this.moveToRootTarget).show()
    this.$nodeHiddenInput.val(null)
    this.enableSubmitBtn()
    $(this.currentSelectionTarget).text('')
    this.$el.find('.active-selection').removeClass('active-selection')
  }

  prepareForMoveToNode() {
    $(this.moveUnderTarget).show()
    $(this.moveToRootTarget).hide()
  }

  disableSubmitBtn() {
    $(this.submitTarget).prop('disabled', true)
  }

  enableSubmitBtn() {
    $(this.submitTarget).prop('disabled', false)
  }
}

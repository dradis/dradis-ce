import { Controller } from '@hotwired/stimulus'

// This controller handles the node-selection modal tree (used for the Move
// node operation). See ./app/views/nodes/modals/
const LINK_SELECTOR = "a:not('.invalid-selection'):not('.toggle')"

export default class extends Controller {
  connect() {
    this.$el = $(this.element)
    this.$tree = this.$el.find('.tree-modal-box')

    this.$nodeHiddenInput = this.$el.find(this.$el.data('hidden-field'))
    this.allowDescendants = this.$el.data('allow-descendants')

    this.disableSubmitBtn()

    this.currentNodeContainer = `#node_${this.$el.data('node-id')}`

    this.$destinationRadios = this.$el.find("input[name='node_move_destination']")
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

    // Select the right radio button. Use 'click' instead of setting the
    // 'checked' property directly so that the associated actions get
    // triggered as well.
    this.$el.find('#node_move_destination_node').click()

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

    this.$el.find('#current-selection').text($nodeLink.text())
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
    this.$el.find('#move-under').hide()
    this.$el.find('#move-to-root').show()
    this.$el.find('#node_parent_id').val(null)
    this.enableSubmitBtn()
    this.$el.find('#current-selection').text('')
    this.$el.find('.active-selection').removeClass('active-selection')
  }

  prepareForMoveToNode() {
    this.$el.find('#move-under').show()
    this.$el.find('#move-to-root').hide()
  }

  disableSubmitBtn() {
    this.$el.find('.btn-primary').prop('disabled', true)
  }

  enableSubmitBtn() {
    this.$el.find('.btn-primary').prop('disabled', false)
  }
}

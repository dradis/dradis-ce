import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  static targets = ['node']

  connect() {
    const nodeId = window.location.pathname.match(/^(\/pro)?\/projects\/\d+\/nodes\/(\d+)/)?.[2]
    let node = this.nodeTargets.find(element => element.dataset.nodeId === nodeId)

    while (node?.parentElement.matches('[data-node-tree-target~=children]')) {
      const children = node.parentElement
      $(children).show().addClass('opened')
      node = children.parentElement
      this.showExpandedCaret(node, true)
    }
  }

  toggleChildren(event) {
    event.preventDefault()
    event.stopPropagation()

    const toggle = event.currentTarget
    const node = toggle.parentElement
    const $children = $(node).children('[data-node-tree-target~=children]')
    const expanded = !$children.hasClass('opened')

    if (expanded) {
      $children.slideDown(200, () => {
        if (!this.element.isConnected || $children.children('[data-node-tree-target~=node]').length) return

        $.get(toggle.href).fail(() => {
          $children.children('[data-node-tree-target~=loading]').hide()
          $children.children('[data-node-tree-target~=error]').show()
        })
      })
    } else {
      $children.slideUp(200)
    }

    $children.toggleClass('opened', expanded)
    this.showExpandedCaret(node, expanded)
  }

  showExpandedCaret(node, expanded) {
    $(node).children('[data-node-tree-target~=toggle]').find('[data-node-tree-target~=caret]')
      .toggleClass('fa-caret-right', !expanded)
      .toggleClass('fa-caret-down', expanded)
  }
}

import { Controller } from '@hotwired/stimulus'

// This controller handles the showing/hiding behaviour of the nodes in the
// tree along with the 'Add node' and 'add subnode' forms.
const NODE_ID_REGEX = /^(\/pro)?\/projects\/\d+\/nodes\/(\d+)/

// The node rows are lazy loaded and the lookups below are relative to a row,
// so they select the target attributes directly.
const selector = (name) => `[data-node-tree-target~=${name}]`

export default class extends Controller {
  static targets = ['caret', 'children', 'error', 'loading', 'node', 'toggle']

  connect() {
    this.$el = $(this.element)
    this.$el.on('click', selector('toggle'), this.toggleChildren)
    const path = window.location.pathname
    if (NODE_ID_REGEX.test(path)) {
      const nodeId = this.getNodeIdFromPath(path)
      this.openNode(nodeId)
    }
  }

  disconnect() {
    this.$el.off('click', selector('toggle'), this.toggleChildren)
  }

  loadChildren(target) {
    if (!target.siblings(selector('children')).first().has(selector('node')).length) {
      const $menu = target.siblings(selector('children'))
      $.get(target.attr('href'))
        .fail(() => {
          $menu.find(selector('loading')).hide()
          $menu.find(selector('error')).show()
        })
    }
  }

  openNode(nodeId) {
    const node = this.$el.find(`${selector('node')}[data-node-id=${nodeId}]`)
    const siblings = node.parent(selector('children'))
    if (siblings.length) {
      siblings.show().addClass('opened')
    }
    const parent = siblings.parent()
    const parentNodeId = parent.data('node-id')
    parent.children(selector('toggle')).find(selector('caret')).addClass('fa-caret-down').removeClass('fa-caret-right')

    if (parentNodeId) this.openNode(parentNodeId)
  }

  toggleChildren = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const target = $(e.currentTarget)
    const children = target.siblings(selector('children')).first()

    if (children.hasClass('opened')) {
      children.slideUp(200)
    } else {
      children.slideDown(200, () => this.loadChildren(target))
    }

    children.toggleClass('opened')

    target.find(selector('caret'))
      .toggleClass('fa-caret-right')
      .toggleClass('fa-caret-down')
  }

  getNodeIdFromPath(path) {
    return parseInt(path.match(NODE_ID_REGEX)[2], 10)
  }
}

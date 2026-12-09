import { Controller } from '@hotwired/stimulus'

// This controller handles the showing/hiding behaviour of the nodes in the
// tree along with the 'Add node' and 'add subnode' forms.
const NODE_ID_REGEX = /^(\/pro)?\/projects\/\d+\/nodes\/(\d+)/

export default class extends Controller {
  connect() {
    this.$el = $(this.element)
    this.$el.on('click', 'a.toggle', this.toggleChildren)
    const path = window.location.pathname
    if (NODE_ID_REGEX.test(path)) {
      const nodeId = this.getNodeIdFromPath(path)
      this.openNode(nodeId)
    }
  }

  disconnect() {
    this.$el.off('click', 'a.toggle', this.toggleChildren)
  }

  loadChildren(target) {
    if (!target.siblings('.children').first().has('li.node').length) {
      const $menu = target.siblings('.children')
      $.get(target.attr('href'))
        .fail(() => {
          $menu.find('li.loading').hide()
          $menu.find('li.error').show()
        })
    }
  }

  openNode(nodeId) {
    const node = this.$el.find(`li[data-node-id=${nodeId}]`)
    const siblings = node.parent('ul.children')
    if (siblings.length) {
      siblings.show().addClass('opened')
    }
    const parent = siblings.parent()
    const parentNodeId = parent.data('node-id')
    parent.children('a.toggle').find('i').addClass('fa-caret-down').removeClass('fa-caret-right')

    if (parentNodeId) this.openNode(parentNodeId)
  }

  toggleChildren = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const target = $(e.currentTarget)
    const children = target.siblings('.children').first()

    if (children.hasClass('opened')) {
      children.slideUp(200)
    } else {
      children.slideDown(200, () => this.loadChildren(target))
    }

    children.toggleClass('opened')

    target.find('i')
      .toggleClass('fa-caret-right')
      .toggleClass('fa-caret-down')
  }

  getNodeIdFromPath(path) {
    return parseInt(path.match(NODE_ID_REGEX)[2], 10)
  }
}

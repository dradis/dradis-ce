import { Controller } from '@hotwired/stimulus'

// This controller reads the node ancestors from the tree and outputs them on
// the breadcrumbs.
export default class extends Controller {
  static targets = ['node', 'project']

  connect() {
    this.$el = $(this.element)
    const nodeId = $(this.nodeTarget).data('node-id')
    const $treeNode = $('[data-behavior~=main-sidebar] [data-controller~=node-tree]').find(`[data-node-id='${nodeId}']`)
    $treeNode.parents('[data-node-id]').each(this.insertElement)
  }

  insertElement = (index, element) => {
    const $parent = $(element)
    const parentLabel = $parent.data('label')
    const parentHref = $parent.data('url')
    const $newLi = $(`<li class='breadcrumb-item'><a href="${parentHref}"></a></li>`)
      .insertAfter(this.projectTarget)
    $newLi.children().text(parentLabel)
  }
}

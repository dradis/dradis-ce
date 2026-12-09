import { Controller } from '@hotwired/stimulus'

// This controller reads the node ancestors from the tree and outputs them on
// the breadcrumbs.
export default class extends Controller {
  connect() {
    this.$el = $(this.element)
    const nodeId = this.$el.find('li:last').data('node-id')
    const $treeNode = $('.main-sidebar .tree-navigation').find(`[data-node-id='${nodeId}']`)
    $treeNode.parents('[data-node-id]').each(this.insertElement)
  }

  insertElement = (index, element) => {
    const $parent = $(element)
    const parentLabel = $parent.data('label')
    const parentHref = $parent.data('url')
    const $newLi = $(`<li class='breadcrumb-item'><a href="${parentHref}"></a></li>`)
      .insertAfter(this.$el.find('li:first'))
    $newLi.find('a:last').text(parentLabel)
  }
}

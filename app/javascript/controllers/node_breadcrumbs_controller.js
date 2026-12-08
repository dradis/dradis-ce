import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  static targets = ['project']
  static values = { nodeId: Number }

  connect() {
    this.removeAncestors()
    const tree = document.querySelector('[data-behavior~=sidebar-node-tree]')
    let node = tree?.querySelector(`[data-node-id="${this.nodeIdValue}"]`)

    while ((node = node?.parentElement.closest('[data-node-id]'))) {
      const item = document.createElement('li')
      item.className = 'breadcrumb-item'
      item.dataset.behavior = 'node-ancestor-breadcrumb'

      const link = document.createElement('a')
      link.href = node.dataset.url
      link.textContent = node.dataset.label
      item.append(link)
      this.projectTarget.after(item)
    }
  }

  disconnect() {
    this.removeAncestors()
  }

  removeAncestors() {
    this.element.querySelectorAll('[data-behavior~=node-ancestor-breadcrumb]').forEach(item => item.remove())
  }
}

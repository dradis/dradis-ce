import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  static targets = ['destination', 'moveToNode', 'moveToRoot', 'moveUnder', 'root', 'selection', 'submit']
  static values = { allowDescendants: Boolean, nodeId: Number }

  connect() {
    this.submitTarget.disabled = this.hasRootTarget
      ? !this.rootTarget.checked && !this.selectionTarget.textContent
      : !this.selectionTarget.textContent
  }

  selectNode(event) {
    event.preventDefault()
    const link = event.currentTarget
    // An invalid link stays inert on later clicks.
    if (link.classList.contains('invalid-selection')) return

    const node = link.parentElement
    const nodeId = Number(node.dataset.nodeId)
    const ancestor = node.closest(`[data-node-id="${this.nodeIdValue}"]`)

    if (this.hasRootTarget) this.moveToNodeTarget.click()

    if (ancestor && (!this.allowDescendantsValue || nodeId === this.nodeIdValue)) {
      link.classList.add('invalid-selection')
      link.setAttribute('href', 'javascript:void(0)')
      return
    }

    this.clearSelection()
    link.dataset.nodeSelectionActive = ''
    link.classList.add('active-selection')
    this.destinationTarget.value = nodeId
    this.selectionTarget.textContent = link.textContent
    this.submitTarget.disabled = false
  }

  selectDestination(event) {
    const moveToRoot = event.currentTarget === this.rootTarget
    this.showDestination(moveToRoot)
    this.submitTarget.disabled = !moveToRoot

    if (moveToRoot) {
      this.destinationTarget.value = ''
      this.selectionTarget.textContent = ''
      this.clearSelection()
    }
  }

  clearSelection() {
    const link = this.element.querySelector('[data-node-selection-active]')
    if (!link) return

    link.removeAttribute('data-node-selection-active')
    link.classList.remove('active-selection')
  }

  showDestination(moveToRoot) {
    $(this.moveToRootTarget).toggle(moveToRoot)
    $(this.moveUnderTarget).toggle(!moveToRoot)
  }
}

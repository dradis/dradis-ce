import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  static targets = ['input', 'label', 'link']

  connect() {
    this.updateLabel()
  }

  select({ currentTarget }) {
    this.inputTarget.value = currentTarget.dataset.tag
    this.inputTarget.dispatchEvent(new Event('change', { bubbles: true }))
  }

  updateLabel() {
    const link = this.linkTargets.find(link => link.dataset.tag === this.inputTarget.value)
    if (!link) return

    this.labelTarget.style.color = link.style.color
    this.labelTarget.innerHTML = link.innerHTML
  }
}

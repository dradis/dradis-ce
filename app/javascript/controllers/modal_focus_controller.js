import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  connect() {
    this.listeners = new AbortController()
    // Bootstrap sends shown.bs.modal as a native event after its jQuery event.
    this.element.addEventListener('shown.bs.modal', (event) => this.focus(event), { signal: this.listeners.signal })
  }

  disconnect() {
    this.listeners?.abort()
  }

  focus(event) {
    $(event.target).find('input:text:visible:first').focus()
  }
}

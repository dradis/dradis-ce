import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  connect() {
    this.listeners = new AbortController()
    this.element.addEventListener('submit', (event) => this.disable(event), { signal: this.listeners.signal })
  }

  disconnect() {
    this.listeners?.abort()
  }

  // Disable form buttons after submitting them.
  disable(event) {
    const $submit = $('input[type=submit]', event.target)
    if (!$submit.is('[data-behavior~=skip-auto-disable]')) {
      $submit.attr('disabled', 'disabled').val('Processing...')
    }
  }
}

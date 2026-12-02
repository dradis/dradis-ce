import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  connect() {
    this.textile ??= $(this.element).textile().data('plugin_textile')
  }

  disconnect() {
    // The Textile plugin moves its source textarea into the editor.
    if (this.element.isConnected && this.element.matches('[data-controller~=textile]')) return

    this.textile?.destroy()
    this.textile = null
  }
}

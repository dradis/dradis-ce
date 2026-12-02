import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  static values = { buttons: String, uploader: String }

  connect() {
    this.toolbar ??= new EditorToolbar($(this.element), {
      include: this.buttonsValue.split(' '),
      uploader: this.hasUploaderValue ? this.uploaderValue : undefined,
    })
  }

  disconnect() {
    // Wrapping a textarea makes Stimulus disconnect and reconnect it.
    if (this.element.isConnected && this.element.matches('[data-controller~=editor-toolbar]')) return

    this.toolbar?.destroy()
    this.toolbar = null
  }
}

import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  static values = { url: String }

  connect() {
    this.request = $.ajax(this.urlValue)
    this.request
      .always(() => {
        this.request = null
      })
      .done(html => {
        $(this.element).html(html).trigger('dradis:fetch')
        // Let the first page-wide pass handle early responses. Remove this check and call in slice 12.
        if ($(document.body).data('behaviorsInitialized')) {
          window.initBehaviors(this.element)
        }
      })
  }

  disconnect() {
    this.request?.abort()
  }
}

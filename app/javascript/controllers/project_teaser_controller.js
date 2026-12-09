import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  connect() {
    // If project id is changed in project path
    if (/^\/projects\/(?!1(\/|$))\d+(\/|$)/.test(window.location.pathname)) {
      $(this.element).removeClass('d-none')
    }
  }
}

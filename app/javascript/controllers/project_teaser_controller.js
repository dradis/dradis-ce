import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  connect() {
    this.element.classList.toggle('d-none', !/^\/projects\/(?!1(\/|$))\d+(\/|$)/.test(window.location.pathname))
  }
}

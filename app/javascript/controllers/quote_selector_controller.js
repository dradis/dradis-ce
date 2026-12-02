import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  connect() {
    this.quoteSelector = new QuoteSelector(this.element)
  }

  disconnect() {
    this.quoteSelector.destroy()
  }
}

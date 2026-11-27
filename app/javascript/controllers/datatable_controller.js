import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  connect() {
    if (this.datatable) return

    this.datatable = new DradisDatatable(this.element)
  }
}

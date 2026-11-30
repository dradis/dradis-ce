import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  connect() {
    if (this.datatable || $.fn.dataTable.isDataTable(this.element)) return

    this.datatable = new DradisDatatable(this.element)
  }

  disconnect() {
    // DataTables wraps the table, which makes Stimulus disconnect and reconnect it.
    if (this.element.isConnected && this.datatable?.wrapper.contains(this.element) &&
        this.element.matches('[data-controller~=datatable]')) return

    this.datatable?.destroy()
    this.datatable = null
  }
}

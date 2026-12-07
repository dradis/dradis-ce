import { Controller } from '@hotwired/stimulus'
import checkbox from 'datatable/checkbox'
import columnFilters from 'datatable/column_filters'
import bulkDelete from 'datatable/delete'
import merge from 'datatable/merge'
import state from 'datatable/state'
import tag from 'datatable/tag'
import validate from 'datatable/validate'

class DradisDatatable {
  constructor(tableElement) {
    this.$table = $(tableElement);
    this.$paths = this.$table.closest('[data-behavior~=datatable-paths]');

    this.dataTable = null;
    this.itemName = this.$table.data('item-name');
    this.localStorageKey = this.$table.data('local-storage-key');
    this.tableHeaders = Array.from(this.$table[0].querySelectorAll('thead th'));

    const defaultColumns = this.$table.data('default-columns') || [];
    this.defaultColumns = defaultColumns.concat(['Select', 'Actions']);

    this.init();
  }

  init() {
    const that = this;

    // Columns with data-column-visible="false" cannot be toggled.
    const columnVisibleIndexes = [];
    this.tableHeaders.forEach(function (column, index) {
      if (column.dataset.columnVisible != 'false') {
        columnVisibleIndexes.push(index);
      }
    });

    // Only show default columns on first load
    const hiddenColumnIndexes = [];
    if (localStorage.getItem(this.localStorageKey) === null) {
      this.tableHeaders.forEach(function (column, index) {
        const columnName = column.textContent.trim();

        if (!that.defaultColumns.includes(columnName)) {
          hiddenColumnIndexes.push(index);
        }
      });
    }

    this.buildColumnFilters();

    this.dataTable = this.$table.DataTable({
      autoWidth: false,
      buttons: {
        dom: {
          button: {
            tag: 'button',
            className: 'btn',
          },
        },
        buttons: [
          {
            available: function () {
              return that.$table.find('[data-behavior~=select-checkbox]')
                .length;
            },
            attr: {
              id: 'select-all',
            },
            name: 'selectAll',
            text: '<label for="select-all-checkbox" class="visually-hidden">Select all"</label><input type="checkbox" id="select-all-checkbox" />',
            titleAttr: 'Select all',
          },
          {
            attr: {
              'data-behavior': 'table-action',
            },
            text: '<i class="fa-solid fa-trash fa-fw"></i>Delete',
            className: 'text-danger d-none',
            name: 'bulkDeleteBtn',
            action: this.bulkDelete.bind(this),
          },
          {
            attr: {
              'data-behavior': 'table-action',
            },
            available: function () {
              return that.$paths.data('table-merge-url') !== undefined;
            },
            text: '<i class="fa-solid fa-compress fa-fw"></i> Merge',
            name: 'mergeBtn',
            className: 'd-none',
            action: this.mergeSelected.bind(this),
          },
          {
            attr: {
              'data-behavior': 'table-action',
            },
            autoClose: true,
            available: function () {
              return that.$table.data('tags') !== undefined;
            },
            className: 'd-none tag-btn',
            extend: 'collection',
            name: 'tagBtn',
            text: '<i class="fa-solid fa-tags fa-fw"></i>Tag</i>',
            buttons: this.setupTagButtons(),
          },
          {
            extend: 'colvis',
            text: '<i class="fa-solid fa-columns me-1 fa-fw"></i>Columns</i>',
            titleAttr: 'Choose columns to show',
            className: 'btn',
            columns: columnVisibleIndexes,
          },
          {
            action: () => this.setColumnFiltersVisibility(this.$columnFilters.hasClass('d-none')),
            attr: {
              'aria-pressed': false,
            },
            name: 'columnFiltersBtn',
            text: '<i class="fa-solid fa-filter me-1 fa-fw"></i>Filters: Off',
            titleAttr: 'Filter rows by column',
          },
        ],
      },
      columnDefs: [
        {
          targets: hiddenColumnIndexes,
          visible: false,
        },
      ],
      dom:
        "<'row sticky-toolbar'<'col-sm-6'B>\
        <'col-sm-6'f>>" +
        "<'row'<'col-lg-12'tr>>" +
        "<'dataTables_footer_content'lip>",
      initComplete: function (settings) {
        settings.oInstance.wrap("<div class='table-wrapper'></div>");

        const wrapper = settings.oInstance.closest('.dataTables_wrapper')[0];
        wrapper.dataset.behavior = 'datatable-wrapper';
        const toolbar = wrapper.querySelector('.sticky-toolbar');
        const sentinel = document.createElement('div');
        toolbar.before(sentinel);

        that.stickyObserver = new IntersectionObserver(function (entries) {
          toolbar.classList.toggle('is-sticky', !entries[0].isIntersecting);
        });
        that.stickyObserver.observe(sentinel);
      },
      lengthMenu: [
        [25, 50, 100, -1],
        ['25', '50', '100', 'All'],
      ],
      // Keep sorting on the headings row, not the column filters row below it
      orderCellsTop: true,
      pageLength: 25,
      stateSave: true,
      stateDuration: 0, // https://datatables.net/reference/option/stateDuration#Default
      // https://datatables.net/reference/option/stateSaveCallback
      // Stores the state in localStorage, with the column headers added.
      stateSaveCallback: function (_settings, savedStateData) {
        const newSavedStateData =
          that.addTableHeadersToSavedStateData(savedStateData);
        localStorage.setItem(
          that.localStorageKey,
          JSON.stringify(newSavedStateData)
        );
      },
      // https://datatables.net/reference/option/stateLoadCallback
      // The saved column count must match the page, or DataTables resets the saved state.
      stateLoadCallback: function (_settings) {
        const localStorageData = JSON.parse(
          localStorage.getItem(that.localStorageKey)
        );

        if (localStorageData !== null) {
          return that.rebuildSavedStateColumnsFromLocalStorage(
            localStorageData
          );
        } else {
          return null;
        }
      },
      select: {
        selector: 'td.select-checkbox',
        style: 'multi',
      },
    });

    this.behaviors();
  }

  behaviors() {
    this.setupCheckboxListeners();
    this.setupColumnFilters();
    this.setupMergeButtonToggle();
    this.setupTagButtonToggle();
    this.setupBulkDeleteButtonToggle();
    this.setupValidation();

    this.$table.trigger('dradis:datatable:load');
  }

  // Saved state only has column indexes, so we store each header with it to
  // match columns after the table changes.
  addTableHeadersToSavedStateData(data) {
    this.tableHeaders.forEach(function (th, index) {
      data.columns[index].header = th.textContent;
    });

    return data;
  }

  toggleLoadingState(rows, isLoading) {
    const buttons = this.dataTable
      .buttons('[data-behavior~=table-action]')
      .nodes();

    $(buttons).toggleClass('disabled', isLoading);

    rows
      .nodes()
      .toArray()
      .forEach(function (tr) {
        if (isLoading) {
          $(tr).find('[data-behavior~=error-loading]').remove();
          $(tr)
            .find('[data-behavior~=select-checkbox]')
            .append(
              '<div class="spinner-border spinner-border-sm text-primary" data-behavior="spinner"><span class="visually-hidden">Loading</div>'
            );
        } else {
          $(tr).find('[data-behavior~=spinner]').remove();
        }
      });
  }

  rowIds(rows) {
    const ids = rows
      .ids()
      .toArray()
      .map(function (id) {
        // Row ids look like "item_name-id".
        return id.split('-')[1];
      });
    return ids;
  }

  destroy() {
    this.stickyObserver?.disconnect();
    // Select clears selected rows during teardown, after Buttons removes its controls.
    this.dataTable.rows({ selected: true }).deselect();
    this.dataTable.destroy();
    this.$columnFilters.remove();
  }

  // Compares the saved column headers with the page, so new columns start hidden
  // and removed columns are dropped.
  rebuildSavedStateColumnsFromLocalStorage(localStorageData) {
    const containsHeader = localStorageData.columns.some(function (column) {
      return 'header' in column;
    });

    // Old saved state has no headers, so keep it as is.
    if (!containsHeader) {
      return localStorageData;
    }

    const newColumns = [];

    this.tableHeaders.forEach(function (th, _index) {
      let columnData = { visible: false };

      const column = localStorageData.columns.find(function (column) {
        if (column.header == th.textContent) {
          columnData = column;
          return true;
        }
      });

      newColumns.push(columnData);
    });

    localStorageData.columns = newColumns;
    return localStorageData;
  }
}

checkbox(DradisDatatable)
columnFilters(DradisDatatable)
bulkDelete(DradisDatatable)
merge(DradisDatatable)
state(DradisDatatable)
tag(DradisDatatable)
validate(DradisDatatable)

export default class extends Controller {
  connect() {
    if (this.datatable || $.fn.dataTable.isDataTable(this.element)) return

    // Turbo snapshots can contain the wrapper from the previous page.
    const wrapper = this.element.closest('[data-behavior~=datatable-wrapper]')
    if (wrapper) {
      this.element.querySelectorAll('[data-behavior~=select-checkbox]').forEach((cell) => {
        cell.parentElement.classList.remove('selected')
        cell.parentElement.removeAttribute('aria-selected')
      })
      this.element.querySelector('[data-behavior~=column-filters]')?.remove()
      wrapper.replaceWith(this.element)
    }
    this.datatable = new DradisDatatable(this.element)
  }

  disconnect() {
    // DataTables wraps the table, which makes Stimulus disconnect and reconnect it.
    if (this.element.isConnected) return

    this.datatable?.destroy()
    this.datatable = null
  }
}

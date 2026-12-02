import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  static values = {
    addOptions: Boolean,
    filter: { type: Boolean, default: true },
    placeholder: String,
    remoteUrl: String,
  }

  connect() {
    const select = this.element
    const config = (select.dataset.comboboxConfig || '').split(/\s+/)
    if (config.includes('no-combobox')) return

    // Turbo snapshots can contain a copy of the generated control and menu.
    const previousControl = select.nextElementSibling
    if (previousControl?.matches('[data-behavior~=combobox]')) {
      const previousMenu = previousControl.nextElementSibling
      if (previousMenu?.matches('[data-behavior~=combobox-menu]')) previousMenu.remove()
      previousControl.remove()
    }

    this.addOptions = this.hasAddOptionsValue ? this.addOptionsValue : config.includes('add-options')
    this.remoteUrl = this.remoteUrlValue || (config.includes('remote-filter') ? select.dataset.url : '')
    this.buildControl()
    if (this.filterValue && !config.includes('no-filter')) this.buildFilter()
    this.options = this.createElement('div')
    this.menu.append(this.options)
    select.after(this.control, this.menu)

    this.renderOptions()
    this.renderSelection()

    this.listeners = new AbortController()
    const { signal } = this.listeners
    for (const type of ['click', 'keydown']) {
      this.control.addEventListener(type, (event) => this.handleControl(event), { signal })
      this.menu.addEventListener(type, (event) => this.handleMenu(event), { signal })
    }
    for (const element of [this.control, this.menu]) {
      element.addEventListener('focusout', ({ relatedTarget }) => {
        if (!this.control.contains(relatedTarget) && !this.menu.contains(relatedTarget)) this.close()
      }, { signal })
    }
    this.filter?.addEventListener('input', () => this.scheduleFilter(), { signal })
    select.addEventListener('change', () => {
      // Read the final value after other change handlers run.
      clearTimeout(this.refreshTimeout)
      this.refreshTimeout = setTimeout(() => this.renderSelection(), 0)
    }, { signal })

    this.observer = new MutationObserver((mutations) => {
      if (mutations.some(({ target, type }) => type === 'childList' || target !== select)) {
        this.renderOptions()
      }
      this.renderSelection()
    })
    this.observer.observe(select, {
      attributeFilter: ['class', 'disabled'],
      childList: true,
      subtree: true,
    })

    this.dispatch('ready')
  }

  disconnect() {
    this.listeners?.abort()
    this.observer?.disconnect()
    this.popper?.destroy()
    this.popper = null
    this.remoteRequest?.abort()
    clearTimeout(this.filterTimeout)
    clearTimeout(this.refreshTimeout)
    this.control?.remove()
    this.menu?.remove()
    this.filter = this.empty = this.addOption = null
  }

  buildControl() {
    const suffix = Math.random().toString(36).slice(2)
    this.control = this.createElement('div', 'combobox')
    this.control.dataset.behavior = 'combobox'
    this.control.setAttribute('role', 'combobox')
    this.control.setAttribute('aria-expanded', 'false')
    this.control.setAttribute('aria-controls', `combobox-menu-${suffix}`)
    this.control.setAttribute('aria-haspopup', 'listbox')

    this.menu = this.createElement('div', 'combobox-menu')
    this.menu.dataset.behavior = 'combobox-menu'
    this.menu.id = `combobox-menu-${suffix}`
    this.menu.setAttribute('role', 'listbox')
    if (this.element.multiple) this.menu.setAttribute('aria-multiselectable', 'true')
  }

  buildFilter() {
    const wrapper = this.createElement('div', 'd-flex flex-column pt-1')
    this.filter = this.createElement('input', 'form-control mx-2 mb-2 w-auto')
    this.filter.type = 'search'
    this.filter.dataset.behavior = 'combobox-filter'
    this.filter.setAttribute('aria-label', 'Filter options')
    this.filter.placeholder = this.placeholderValue ||
      (this.addOptions ? 'Filter or create options...' : 'Filter options...')

    this.empty = this.createElement('span', 'd-block text-secondary text-center d-none pe-none', 'No results.')
    wrapper.append(this.filter, this.empty)
    if (this.addOptions) {
      this.addOption = this.createElement('span', 'combobox-option d-none')
      this.addOption.dataset.behavior = 'add-option'
      this.addOption.tabIndex = 0
      this.addOptionLabel = this.createElement('strong')
      this.addOption.append(this.createElement('i', 'fa-solid fa-plus me-1'), 'Create ', this.addOptionLabel, ' option')
      wrapper.append(this.addOption)
    }
    this.menu.append(wrapper)
  }

  createElement(tag, className = '', label = '') {
    const element = document.createElement(tag)
    element.className = className
    element.textContent = label
    return element
  }

  renderOptions() {
    const children = Array.from(this.element.children, (child) => {
      if (child instanceof HTMLOptionElement) return this.optionRow(child)
      if (!(child instanceof HTMLOptGroupElement)) return null

      const group = this.createElement('div', 'combobox-optgroup')
      group.append(this.createElement('span', 'd-block px-2 py-1', child.label))
      group.append(...Array.from(child.children, (option) => this.optionRow(option, child.disabled)))
      return group
    })
    this.options.replaceChildren(...children.filter(Boolean))
    this.filterRows()
  }

  optionRow(option, groupDisabled = false) {
    // Normalize prompts so the browser submits a blank value.
    if (!option.hasAttribute('value')) option.value = ''

    const row = this.createElement('span', 'combobox-option')
    row.dataset.behavior = 'combobox-option'
    row.dataset.value = option.value
    row.setAttribute('role', 'option')
    this.setOptionContent(row, option)
    const disabled = option.disabled || groupDisabled
    row.tabIndex = disabled ? -1 : 0
    if (disabled) {
      row.classList.add('disabled')
      row.setAttribute('aria-disabled', 'true')
    }
    return row
  }

  setOptionContent(element, option) {
    const { comboboxOptionIcon, comboboxOptionIconColor, comboboxOptionColor } = option?.dataset || {}
    element.textContent = option?.text || ''
    element.style.color = comboboxOptionColor || ''
    if (comboboxOptionIcon) {
      const icon = this.createElement('i', `${comboboxOptionIcon} fa-fw me-1`)
      icon.style.color = comboboxOptionIconColor || ''
      element.prepend(icon)
    }
  }

  get rows() {
    return Array.from(this.options.querySelectorAll('[data-behavior~=combobox-option]'))
  }

  renderSelection() {
    const select = this.element
    this.control.classList.toggle('is-invalid', select.classList.contains('is-invalid'))
    this.control.classList.toggle('disabled', select.disabled)
    this.control.tabIndex = select.disabled ? -1 : 0
    this.control.setAttribute('aria-disabled', select.disabled)
    if (select.disabled) this.close()

    const selected = Array.from(select.selectedOptions).filter((option) => !select.multiple || !option.matches(':disabled'))
    const values = new Set(selected.map((option) => option.value))
    for (const row of this.rows) {
      const isSelected = values.has(row.dataset.value) && row.getAttribute('aria-disabled') !== 'true'
      row.classList.toggle('selected', isSelected)
      row.setAttribute('aria-selected', isSelected)
    }

    if (select.multiple) {
      this.control.replaceChildren(...selected.map((option) => {
        const chip = this.createElement('div', 'combobox-multi-option')
        const remove = this.createElement('div', 'unselect-multi-option')
        remove.dataset.removeValue = option.value
        remove.append(this.createElement('i', 'fa-solid fa-xmark'),
          this.createElement('span', 'visually-hidden', 'Unselect option'))
        chip.append(this.createElement('span', '', option.text), remove)
        return chip
      }))
    } else {
      this.setOptionContent(this.control, selected[0] || select.options[0])
    }
    this.popper?.update()
  }

  handleControl(event) {
    if (this.element.disabled || !this.activates(event)) return

    event.preventDefault()
    const remove = event.target.closest('[data-remove-value]')
    if (remove) {
      for (const option of this.element.options) {
        if (option.value === remove.dataset.removeValue) option.selected = false
      }
      this.control.blur()
      this.selectionChanged()
    } else if (!this.popper) {
      this.menu.style.display = 'block'
      this.popper = Popper.createPopper(this.control, this.menu, {
        placement: 'bottom-end',
        modifiers: [{
          name: 'comboboxWidth',
          enabled: true,
          phase: 'beforeWrite',
          requires: ['computeStyles'],
          fn: ({ state }) => { state.styles.popper.minWidth = `${state.rects.reference.width}px` },
        }],
      })
      this.control.setAttribute('aria-expanded', 'true')
      this.filter?.focus()
    }
  }

  handleMenu(event) {
    if (this.element.disabled) return

    if (this.addOption?.contains(event.target) && this.activates(event)) {
      event.preventDefault()
      const value = this.filter.value
      this.element.add(new Option(value, value, false, true))
      if (this.element.multiple) {
        this.filter.value = ''
        this.filter.focus()
      }
      this.selectionChanged()
      return
    }

    const row = event.target.closest('[data-behavior~=combobox-option]')
    if (!row || row.getAttribute('aria-disabled') === 'true') return

    if (this.activates(event)) {
      event.preventDefault()
      const { value } = row.dataset
      const select = this.element
      const options = Array.from(select.options).filter((option) => option.value === value)
      if (this.remoteUrl && !options.length) {
        select.add(new Option(row.textContent, value, false, true))
      } else if (select.multiple) {
        const selected = options.some((option) => option.selected)
        for (const option of options) option.selected = !selected
      } else {
        select.value = value
      }
      this.selectionChanged()
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const rows = this.rows.filter((item) => item.getAttribute('aria-disabled') !== 'true' &&
        !item.classList.contains('d-none'))
      const direction = event.key === 'ArrowDown' ? 1 : -1
      rows[(rows.indexOf(row) + direction + rows.length) % rows.length]?.focus()
    }
  }

  activates(event) {
    return event.type === 'click' || event.key === 'Enter' || event.key === ' '
  }

  selectionChanged() {
    if (!this.element.multiple) this.close()
    this.element.dispatchEvent(new Event('change', { bubbles: true }))
  }

  close() {
    if (!this.popper) return

    this.popper.destroy()
    this.popper = null
    this.menu.style.display = 'none'
    this.control.setAttribute('aria-expanded', 'false')
    clearTimeout(this.filterTimeout)
    this.remoteRequest?.abort()
    if (this.filter) {
      this.filter.value = ''
      if (this.remoteUrl) this.renderOptions()
      else this.filterRows()
    }
  }

  scheduleFilter() {
    clearTimeout(this.filterTimeout)
    this.remoteRequest?.abort()
    this.filterTimeout = setTimeout(() => {
      if (this.remoteUrl) this.fetchOptions()
      else this.filterRows()
    }, 250)
  }

  filterRows() {
    if (!this.filter) return

    const query = this.filter.value.toLowerCase()
    let matches = false
    for (const row of this.rows) {
      const match = row.textContent.toLowerCase().includes(query)
      row.classList.toggle('d-none', !match)
      matches ||= match
    }
    this.empty.classList.toggle('d-none', matches || Boolean(this.addOption && query))
    if (this.addOption) {
      this.addOptionLabel.textContent = this.filter.value
      this.addOption.classList.toggle('d-none', matches || !query)
    }
    this.popper?.update()
  }

  async fetchOptions() {
    this.remoteRequest = new AbortController()
    const { signal } = this.remoteRequest
    const url = new URL(this.remoteUrl, window.location.href)
    url.searchParams.set('query', this.filter.value.toLowerCase())
    const spinner = this.createElement('div', 'spinner-border text-primary d-block mx-auto my-2')
    spinner.setAttribute('role', 'status')
    spinner.setAttribute('aria-label', 'Loading')
    this.options.replaceChildren(spinner)
    this.empty.classList.add('d-none')

    try {
      const response = await fetch(url, { signal })
      if (!response.ok) throw new Error(`Combobox request failed (${response.status})`)
      const options = await response.json()
      if (signal.aborted) return

      this.options.replaceChildren(...options.map(([label, value]) => this.optionRow(new Option(label, value))))
      this.empty.classList.toggle('d-none', options.length > 0)
      this.renderSelection()
    } catch (error) {
      if (!signal.aborted) {
        this.empty.classList.remove('d-none')
        console.error(error)
      }
    } finally {
      spinner.remove()
    }
  }
}

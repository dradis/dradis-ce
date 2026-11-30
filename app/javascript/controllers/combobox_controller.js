import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  static targets = [
    'select', 'control', 'menu', 'options', 'option', 'filter', 'empty',
    'addOption', 'addOptionLabel', 'optionTemplate', 'groupTemplate',
    'chipTemplate', 'spinnerTemplate',
  ]

  static values = {
    addOptions: Boolean,
    remoteUrl: String,
  }

  connect() {
    this.connected = true
    if (this.hasSelectTarget) this.setup()
  }

  disconnect() {
    this.connected = false
    this.resetMenu()
  }

  selectTargetConnected() {
    if (this.connected) this.setup()
  }

  selectTargetDisconnected() {
    if (this.connected) this.resetMenu()
  }

  setup() {
    this.resetMenu()
    this.renderOptions()
    this.renderSelection(true)
    this.dispatch('ready', { target: this.selectTarget })
  }

  syncFromSelect(event) {
    if (event.target !== this.selectTarget) return

    this.renderOptions()
    this.renderSelection()
    if (this.hasFilterTarget && this.filterTarget.value) this.filterOptions()
  }

  syncSelection(event) {
    if (event.target === this.selectTarget) this.renderSelection()
  }

  renderOptions() {
    const nodes = Array.from(this.selectTarget.children, (item) => {
      if (item instanceof HTMLOptGroupElement) {
        const group = this.groupTemplateTarget.content.firstElementChild.cloneNode(true)
        group.firstElementChild.textContent = item.label
        group.append(...Array.from(item.children, (option) => this.optionRow(option)))
        return group
      }

      return this.optionRow(item)
    })

    this.optionsTarget.replaceChildren(...nodes)
  }

  optionRow(option) {
    const row = this.optionTemplateTarget.content.firstElementChild.cloneNode(true)
    const icon = row.firstElementChild
    const { comboboxOptionIcon, comboboxOptionIconColor, comboboxOptionColor } = option.dataset

    if (comboboxOptionIcon) {
      icon.classList.add(...comboboxOptionIcon.trim().split(/\s+/))
      icon.style.color = comboboxOptionIconColor || ''
    } else {
      icon.remove()
    }

    row.append(option.text)
    row.style.color = comboboxOptionColor || ''
    if (option.hasAttribute('value')) row.dataset.value = option.value

    if (option.disabled) {
      row.classList.add('disabled')
      row.setAttribute('aria-disabled', 'true')
      row.tabIndex = -1
    }

    return row
  }

  renderSelection(initial = false) {
    const select = this.selectTarget
    const isInvalid = select.classList.contains('is-invalid')

    this.element.classList.toggle('is-invalid', isInvalid)
    this.controlTarget.classList.toggle('is-invalid', isInvalid)
    this.controlTarget.classList.toggle('disabled', select.disabled)

    // Upload keeps the last displayed state while the select is disabled.
    if (select.disabled && !initial) return

    const selected = Array.from(select.selectedOptions)
      .filter((option) => !option.disabled && !option.parentElement.matches('optgroup[disabled]'))
      .map((option) => option.value)
    const selectedRows = this.optionTargets.filter((row) => selected.includes(row.dataset.value))

    for (const row of this.optionTargets) {
      const isSelected = selectedRows.includes(row)
      row.classList.toggle('selected', isSelected)
      row.setAttribute('aria-selected', isSelected)
    }

    if (select.multiple) {
      const chips = new Map()
      for (const row of selectedRows) {
        if (chips.has(row.dataset.value)) continue

        const chip = this.chipTemplateTarget.content.firstElementChild.cloneNode(true)
        chip.firstElementChild.textContent = row.textContent
        chip.lastElementChild.dataset.comboboxValueParam = JSON.stringify(row.dataset.value)
        chips.set(row.dataset.value, chip)
      }
      this.controlTarget.replaceChildren(...chips.values())
    } else {
      const row = selectedRows[0] || (initial ? this.optionTargets[0] : null)
      if (row) {
        this.controlTarget.replaceChildren(...Array.from(row.childNodes, (node) => node.cloneNode(true)))
        if (initial) {
          row.classList.add('selected')
          row.setAttribute('aria-selected', 'true')
        }
      }
      this.controlTarget.style.color = row?.style.color || ''
    }

    this.popper?.update()
  }

  open(event) {
    if (event.type === 'keydown') event.preventDefault()

    this.menuTarget.style.display = 'block'
    this.popper?.destroy()
    this.popper = Popper.createPopper(this.controlTarget, this.menuTarget, { placement: 'bottom-end' })
    this.controlTarget.setAttribute('aria-expanded', 'true')
    if (this.hasFilterTarget) this.filterTarget.focus()
  }

  leave(event) {
    if (!this.element.contains(event.relatedTarget)) this.close()
  }

  close() {
    this.popper?.destroy()
    this.popper = null
    this.menuTarget.style.display = 'none'
    this.controlTarget.setAttribute('aria-expanded', 'false')
    if (this.hasFilterTarget) {
      this.filterTarget.value = ''
      this.filterOptions()
    }
  }

  resetMenu() {
    clearTimeout(this.filterTimeout)
    this.remoteRequest?.abort()
    this.remoteRequest = null
    this.spinner?.remove()
    this.popper?.destroy()
    this.popper = null
    this.menuTarget.removeAttribute('style')
    this.menuTarget.removeAttribute('data-popper-placement')
    this.controlTarget.setAttribute('aria-expanded', 'false')
    if (this.hasFilterTarget) this.filterTarget.value = ''
    if (this.hasEmptyTarget) this.emptyTarget.classList.add('d-none')
    if (this.hasAddOptionTarget) this.addOptionTarget.classList.add('d-none')
  }

  choose(event) {
    const row = event.currentTarget
    if (row.getAttribute('aria-disabled') === 'true') return

    event.preventDefault()
    const select = this.selectTarget
    const value = row.dataset.value ?? ''
    if (select.multiple) {
      for (const option of select.options) {
        if (option.value === value) option.selected = !row.classList.contains('selected')
      }
    } else {
      select.value = value
      this.close()
    }
    this.selectionChanged()
  }

  moveFocus(event) {
    event.preventDefault()
    const options = this.optionTargets.filter((row) => row.getAttribute('aria-disabled') !== 'true')
    if (!options.length) return

    const index = options.indexOf(event.currentTarget)
    const next = event.key === 'ArrowDown'
      ? (index + 1) % options.length
      : (index <= 0 ? options.length - 1 : index - 1)
    options[next].focus()
  }

  createOption(event) {
    event.preventDefault()
    const value = this.filterTarget.value
    const select = this.selectTarget
    select.add(new Option(value, value, false, true))
    this.renderOptions()
    if (select.multiple) {
      this.filterTarget.value = ''
      this.filterOptions()
    } else {
      this.close()
    }
    this.selectionChanged()
  }

  removeChip(event) {
    for (const option of this.selectTarget.selectedOptions) {
      if (option.value !== event.params.value) continue

      option.selected = false
      break
    }
    this.controlTarget.blur()
    this.selectionChanged()
  }

  selectionChanged() {
    this.selectTarget.dispatchEvent(new Event('change', { bubbles: true }))
  }

  filterOptions() {
    clearTimeout(this.filterTimeout)
    this.filterTimeout = setTimeout(() => {
      const query = this.filterTarget.value.toLowerCase()
      if (this.remoteUrlValue) {
        this.fetchOptions(query)
      } else {
        this.filterRows(query)
      }
    }, 250)
  }

  filterRows(query) {
    let matches = false
    for (const row of this.optionTargets) {
      const match = row.textContent.toLowerCase().includes(query)
      row.classList.toggle('d-none', !match)
      matches ||= match
    }

    if (this.addOptionsValue) {
      this.addOptionLabelTarget.textContent = this.filterTarget.value
      this.addOptionTarget.classList.toggle('d-none', matches)
    } else {
      this.emptyTarget.classList.toggle('d-none', matches)
    }
  }

  async fetchOptions(query) {
    this.optionsTarget.replaceChildren()
    this.spinner?.remove()
    this.spinner = this.spinnerTemplateTarget.content.firstElementChild.cloneNode(true)
    this.optionsTarget.append(this.spinner)

    this.remoteRequest ??= new AbortController()
    const { signal } = this.remoteRequest
    try {
      const response = await fetch(`${this.remoteUrlValue}?query=${query}`, { signal })
      const options = await response.json()
      if (signal.aborted) return

      this.optionsTarget.append(...options.map(([label, value]) => this.optionRow(new Option(label, value))))
      if (!options.length) this.emptyTarget.classList.add('d-none')
      this.spinner?.remove()
    } catch (error) {
      if (error.name !== 'AbortError') throw error
    }
  }
}

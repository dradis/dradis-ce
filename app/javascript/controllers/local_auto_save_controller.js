import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  static values = { key: String }

  connect() {
    if (!this.keyValue) { return }

    this.cancelled = false
    this.debounceTimer = 500
    this.submitted = false

    // Don't store authenticity_token and utf8
    this.excludedInputNames = ['utf8', 'authenticity_token', '_method']

    this.listeners = new AbortController()
    this.element.addEventListener('submit', () => {
      this.submitted = true
      localStorage.removeItem(this.keyValue)
    }, { signal: this.listeners.signal })

    // Don't add event handler for submit button
    this.inputs = Array.from(this.element.querySelectorAll('input, textarea, select'))
      .filter(input => input.type !== 'button')

    // we're using a jQuery plugin for :textchange event, so need to use $()
    $(this.inputs).on('textchange.localAutoSave change.localAutoSave', this.handleTextChange.bind(this))

    this.restoreData()
  }

  disconnect() {
    this.listeners?.abort()
    $(this.inputs).off('.localAutoSave')
  }

  clear() {
    if (!this.keyValue) { return }

    this.cancelled = true
    localStorage.removeItem(this.keyValue)
  }

  handleTextChange() {
    clearTimeout(this.debounceTimeout)

    if (document.body.dataset.env === 'test') {
      this.setData()
    } else {
      this.debounceTimeout = setTimeout(() => this.setData(), this.debounceTimer)
    }
  }

  getData() {
    const data = new FormData(this.element)

    return Array.from(data).filter(dataElement => !this.excludedInputNames.includes(dataElement[0]))
  }

  restoreData() {
    const data = JSON.parse(localStorage.getItem(this.keyValue))

    if (data !== null) {
      // Deserialization of form data
      // Reference: https://wildwolf.name/store-formdata-object-in-localstorage/
      for (const item of data) {
        const name = item[0]
        const element = this.element.elements[name]

        // Skip loop if element is undefined
        if (!element) { continue }

        // RadioNodeList is an array of checkboxes or radio buttons
        if (element instanceof RadioNodeList) {
          element.forEach(radioNodeListElement => {
            if (['checkbox', 'radio'].includes(radioNodeListElement.type)) {
              if (radioNodeListElement.value === item[1]) {
                radioNodeListElement.checked = true
              }
            }
          })
        } else if (element.type === 'checkbox') {
          if (element.value === item[1]) {
            element.checked = true
          }
        } else if (element.type === 'file') {
          element.value = ''
        } else if (element.name === 'issue[tag_list]') {
          const tagExists = Array.from(this.element.querySelectorAll('[data-tag-input-target~="link"]'))
            .some(link => link.dataset.tag === item[1])
          element.value = tagExists ? item[1] : ''
          element.dispatchEvent(new Event('change', { bubbles: true }))
        } else {
          element.value = item[1]
          if (element instanceof HTMLSelectElement && element.matches('[data-controller~=combobox]')) {
            element.dispatchEvent(new Event('change', { bubbles: true }))
          }
        }

        $(element).trigger('load-preview')
      }
    }
  }

  setData() {
    if (!this.cancelled && !this.submitted) {
      localStorage.setItem(this.keyValue, JSON.stringify(this.getData()))
    } else {
      // Reset the submit state, needed for comment form
      this.submitted = false
    }
  }
}

import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  connect() {
    this.listeners = new AbortController()
    this.buttons = new Map()
  }

  disconnect() {
    this.listeners.abort()
    this.restore()
  }

  submit(event) {
    if (event.defaultPrevented) return

    const form = event.target
    const buttons = Array.from(form.elements).filter(element => element.matches('input[type="submit"]'))
    if (!buttons.length || buttons.some(button => button.matches('[data-behavior~=skip-auto-disable]'))) return

    // The browser has already collected the submitter's name and value at this point.
    form.addEventListener('formdata', () => {
      buttons.filter(button => !button.disabled).forEach(button => {
        this.buttons.set(button, button.value)
        button.disabled = true
        button.value = 'Processing...'
      })
    }, { once: true, signal: this.listeners.signal })
  }

  restore() {
    this.buttons.forEach((value, button) => {
      button.disabled = false
      button.value = value
    })
    this.buttons.clear()
  }
}

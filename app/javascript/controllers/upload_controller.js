import { Controller } from '@hotwired/stimulus'
import { Turbo } from '@hotwired/turbo-rails'

// Sends the file with XMLHttpRequest instead of a Turbo form submission on
// purpose: Turbo submits with fetch, which can't report upload progress, and
// the progress bar matters for larger files and remote uploads, where a
// spinner alone gives no sense of how long is left.
//
// The response renders the console, then the import starts once the console
// is listening, so it can't miss the final status.
export default class extends Controller {
  static targets = [
    'bar', 'console', 'failed', 'filename', 'filesize', 'form', 'label',
    'output', 'percent', 'spinner'
  ]

  consoleTargetConnected() {
    this.started = false
    // Start anyway if the console can't connect
    this.timeout = setTimeout(() => this.start(), 5000)
  }

  consoleTargetDisconnected() {
    clearTimeout(this.timeout)
  }

  // Plugins listen for job-done (e.g. CSV opens its column mapper)
  finish({ detail: { state } }) {
    if (state !== 'completed') return

    window.dispatchEvent(new CustomEvent('job-done', { detail: { state: 'end' } }))
  }

  setProgress(percent) {
    this.barTarget.style.width = `${percent}%`
    this.percentTarget.textContent = `${percent}%`
  }

  showFailed() {
    this.spinnerTarget.classList.add('d-none')
    this.barTarget.classList.replace('bg-primary', 'bg-danger')
    this.outputTarget.replaceChildren(this.failedTarget.content.cloneNode(true))
  }

  async start() {
    if (this.started) return
    this.started = true
    clearTimeout(this.timeout)

    const { params, url } = this.consoleTarget.dataset
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content
    try {
      const response = await fetch(url, {
        body: new URLSearchParams(JSON.parse(params)),
        headers: { 'X-CSRF-Token': csrfToken },
        method: 'POST'
      })
      if (response.ok && !response.redirected) return
    } catch {
      // Network errors fall through to the failed console below
    }

    // An inline import may already have reported its final state
    if (!this.consoleTarget.querySelector('[data-state=completed], [data-state=failed]')) this.showFailed()
  }

  submit({ target }) {
    // Clearing the file input fires change too
    if (!target.files.length) return

    const fileName = target.files[0].name
    this.filenameTarget.textContent = fileName
    this.labelTarget.textContent = fileName
    this.filesizeTarget.textContent = ''
    this.spinnerTarget.classList.remove('d-none')
    this.barTarget.classList.remove('bg-danger', 'bg-success')
    this.barTarget.classList.add('bg-primary')
    this.setProgress(0)

    const request = new XMLHttpRequest()
    request.open('POST', this.formTarget.action)
    request.setRequestHeader('Accept', 'text/vnd.turbo-stream.html')
    request.upload.addEventListener('progress', ({ loaded, total }) => {
      this.setProgress(Math.ceil((loaded / total) * 100))
    })
    request.addEventListener('error', () => this.showFailed())
    request.addEventListener('load', () => {
      // Errors and redirects (which XHR follows to a full HTML page) aren't streams
      const isStream = request.getResponseHeader('Content-Type')?.startsWith('text/vnd.turbo-stream.html')
      if (request.status !== 200 || !isStream) return this.showFailed()

      Turbo.renderStreamMessage(request.responseText)
      this.spinnerTarget.classList.add('d-none')
      this.barTarget.classList.replace('bg-primary', 'bg-success')
      this.setProgress(100)
    })
    request.send(new FormData(this.formTarget))
  }
}

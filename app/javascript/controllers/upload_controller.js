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
    'bar', 'console', 'failedLine', 'failedStatus', 'filename', 'filesize',
    'form', 'label', 'percent', 'spinner'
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
    const status = this.consoleTarget.querySelector('[data-console-target~=status]')
    if (status.dataset.state !== 'running') return

    this.consoleTarget.querySelector('[data-console-target~=lines]').append(this.failedLineTarget.content.cloneNode(true))
    status.replaceWith(this.failedStatusTarget.content.cloneNode(true))
  }

  async start() {
    if (this.started) return
    this.started = true
    clearTimeout(this.timeout)

    const { params, url } = this.consoleTarget.dataset
    try {
      const response = await fetch(url, {
        body: new URLSearchParams(JSON.parse(params)),
        headers: { 'X-CSRF-Token': document.querySelector('meta[name="csrf-token"]')?.content },
        method: 'POST'
      })
      if (!response.ok || response.redirected) this.showFailed()
    } catch {
      this.showFailed()
    }
  }

  submit({ target }) {
    const fileName = target.value.split('\\').pop()
    this.filenameTarget.textContent = fileName
    this.labelTarget.textContent = fileName
    this.filesizeTarget.textContent = ''
    this.spinnerTarget.classList.remove('d-none')
    this.barTarget.classList.add('bg-primary')
    this.setProgress(0)

    const request = new XMLHttpRequest()
    request.open('POST', this.formTarget.action)
    request.setRequestHeader('Accept', 'text/vnd.turbo-stream.html')
    request.upload.addEventListener('progress', ({ loaded, total }) => {
      this.setProgress(Math.ceil((loaded / total) * 100))
    })
    request.addEventListener('load', () => {
      if (request.status !== 200) return

      Turbo.renderStreamMessage(request.responseText)
      this.spinnerTarget.classList.add('d-none')
      this.barTarget.classList.replace('bg-primary', 'bg-success')
      this.setProgress(100)
    })
    request.send(new FormData(this.formTarget))
  }
}

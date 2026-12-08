import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  connect() {
    const fragment = window.location.hash.slice(1)
    if (!fragment) return

    let id = fragment
    try {
      id = decodeURIComponent(fragment)
    } catch (error) {
      if (!(error instanceof URIError)) throw error
    }

    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  useNativeAnchor(event) {
    const link = event.target.closest('a[href^="#"]')
    if (link && !link.hasAttribute('data-turbo')) link.dataset.turbo = 'false'
  }
}

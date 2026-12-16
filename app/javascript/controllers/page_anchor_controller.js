import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  connect() {
    // Disable Turbo for on-page anchor links (prevents page from jumping to top and allows smooth-scrolling)
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      if (!$(link).data('turbo')) {
        $(link).attr('data-turbo', 'false')
      }
    })

    // Smooth Scrolling - scroll to element on page load if hash present in current browser url
    if (window.location.hash) {
      const target = window.location.hash
      $(target)[0].scrollIntoView({ behavior: 'smooth' })
    }
  }
}

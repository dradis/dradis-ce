import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  static values = { resizable: Boolean, storageKey: { type: String, default: 'sidebar-expanded' } }

  connect() {
    this.$sidebar = $(this.element)
    this.mobileBreakpoint = 992
    this.desktopBreakpoint = 1510
    this.widthStorageKey = `${this.storageKeyValue}-width`
    this.isResizing = false
    this.minWidth = 224 // must match $sidebar-width in variables.scss
    this.updateMaxWidth()

    this.isSidebarOpen() ? this.open() : this.close()

    if (
      $('[data-controller~=local-auto-save]').length &&
      $(window).width() < this.desktopBreakpoint
    ) {
      if (this.storageKeyValue === 'secondary-sidebar-expanded') {
        this.closeOnValidationSuccess()
      } else {
        this.close(true)
      }
    }

    this.listeners = new AbortController()
    const { signal } = this.listeners

    window.addEventListener('resize', () => this.windowResize(), { signal })

    if (this.resizableValue) {
      this.applySavedWidth()

      document.addEventListener('mousemove', (event) => this.resize(event), { signal })
      document.addEventListener('mouseup', () => this.stopResize(), { signal })
    }
  }

  disconnect() {
    this.listeners?.abort()
  }

  toggle() {
    this.isSidebarOpen() ? this.close() : this.open()
  }

  windowResize() {
    this.updateMaxWidth()
    this.constrainSidebarWidth()

    if ($(window).width() < this.mobileBreakpoint) this.close()
  }

  updateMaxWidth() {
    this.windowWidth = $(window).width()
    this.maxWidth = Math.min(this.windowWidth * 0.3, 475)
  }

  updateViewContentWidth(width) {
    document.documentElement.style.setProperty(
      '--main-sidebar-width',
      `${width}px`
    )
  }

  updateSidebarWidth(width) {
    this.$sidebar.css('width', `${width}px`)
    this.updateViewContentWidth(width)
  }

  constrainSidebarWidth() {
    if (!this.resizableValue) return
    if ($(window).width() < this.mobileBreakpoint) return

    const savedWidth = localStorage.getItem(this.widthStorageKey)
    if (!savedWidth) return

    const currentWidth = parseInt(savedWidth, 10)
    const constrainedWidth = Math.min(
      Math.max(currentWidth, this.minWidth),
      this.maxWidth
    )

    if (currentWidth !== constrainedWidth) {
      localStorage.setItem(this.widthStorageKey, constrainedWidth)
      this.updateSidebarWidth(constrainedWidth)
    }
  }

  startResize(e) {
    if ($(window).width() < this.mobileBreakpoint) return

    this.isResizing = true
    this.startX = e.clientX
    this.startWidth = this.$sidebar.outerWidth()

    e.preventDefault()
    $('body').addClass('user-select-none')
    this.$sidebar.addClass('resizing')
  }

  resize(e) {
    if (!this.isResizing) return
    if ($(window).width() < this.mobileBreakpoint) {
      this.stopResize()
      return
    }

    const width = this.startWidth + (e.clientX - this.startX)
    const constrainedWidth = Math.min(
      Math.max(width, this.minWidth),
      this.maxWidth
    )
    this.updateSidebarWidth(constrainedWidth)
  }

  stopResize() {
    if (!this.isResizing) return

    this.isResizing = false
    $('body').removeClass('user-select-none')
    this.$sidebar.removeClass('resizing')

    const currentWidth = this.$sidebar.outerWidth()
    localStorage.setItem(this.widthStorageKey, currentWidth)
  }

  applySavedWidth() {
    if ($(window).width() < this.mobileBreakpoint) {
      return
    }

    const savedWidth = localStorage.getItem(this.widthStorageKey)
    const width = savedWidth || this.minWidth
    const constrainedWidth = Math.min(
      Math.max(width, this.minWidth),
      this.maxWidth
    )

    this.updateSidebarWidth(constrainedWidth)
  }

  changeState(key, state) {
    localStorage.setItem(key, state)
    Turbo.cache.clear()
  }

  close(skipChangeState = false) {
    this.$sidebar.removeClass('sidebar-expanded').addClass('sidebar-collapsed')
    if (skipChangeState) return
    this.changeState(this.storageKeyValue, false)
  }

  isSidebarOpen() {
    if (JSON.parse(localStorage.getItem(this.storageKeyValue)) === null) {
      return true
    } else {
      return JSON.parse(localStorage.getItem(this.storageKeyValue))
    }
  }

  open() {
    this.$sidebar.removeClass('sidebar-collapsed').addClass('sidebar-expanded')
    this.changeState(this.storageKeyValue, true)
  }

  closeOnValidationSuccess() {
    const $validationFeed = $('[data-behavior~=validation-feed]')
    if ($validationFeed.length === 0) {
      this.close(true)
      return
    }
    $validationFeed.one('dradis:validation-loaded', () => {
      const $validationResult = $(
        '[data-behavior~=validation-result-icon]:first'
      )

      if ($validationResult.hasClass('fa-check')) {
        this.close(true)
      }
    })
  }
}

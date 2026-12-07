import { Controller } from '@hotwired/stimulus'

const BUTTON_SELECTOR = '[data-behavior~=selection-quote-button]'
const QUOTEABLE_SELECTOR = '[data-behavior~=content-textile]'

// Pseudo-element downward chevron under quote button
const CHEVRON_OFFSET_Y = 8
// Pseudo-element downward chevron left offset from button left side
const CHEVRON_OFFSET_X = 15

export default class extends Controller {
  connect() {
    // Remove the button copied into a Turbo snapshot.
    this.element.querySelectorAll(`:scope > ${BUTTON_SELECTOR}`).forEach((button) => button.remove())

    this.button = this.buildButton()
    this.element.append(this.button)

    this.listeners = new AbortController()
    const { signal } = this.listeners

    // Async liquid render replaces the content, including the quote button, so
    // we append the quote button to record's content after rendering liquid.
    this.element.addEventListener('dradis:liquid-rendered', () => this.element.append(this.button), { signal })

    // The button is replaced by the liquid render, so listen on the content.
    this.element.addEventListener('click', (event) => {
      if (event.target.closest(BUTTON_SELECTOR)) this.quote()
    }, { signal })

    // Get the selected text positions so we can place the quote box above it
    document.addEventListener('mouseup', () => this.showButton(), { signal })

    // Clear the quote box and selection
    document.addEventListener('mousedown', (event) => {
      if (!event.target.parentElement?.matches(BUTTON_SELECTOR) && !event.shiftKey) this.clear()
    }, { signal })
  }

  disconnect() {
    this.listeners?.abort()
    this.button?.remove()
  }

  buildButton() {
    const button = document.createElement('div')
    button.className = 'selection-quote-button d-none'
    button.dataset.behavior = 'selection-quote-button'
    button.setAttribute('aria-label', 'quote text')
    button.innerHTML = '<i class="fa-solid fa-quote-left fa-fw me-1"></i><span>Quote Text</span>'
    return button
  }

  clear() {
    this.button.classList.add('d-none')
    document.getSelection().removeAllRanges()
  }

  editor() {
    const editor = window.lastActiveEditor
    if (editor?.$target.is(':visible')) return editor

    return $('[data-controller~=editor-toolbar]:visible').data('editorToolbar')
  }

  quote() {
    const editor = this.editor()
    const affix = editor.affixesLibrary('quote', document.getSelection().toString())
    editor.injectSyntax(affix)

    editor.$target[0].scrollIntoView({ behavior: 'smooth' })

    this.clear()
  }

  showButton() {
    const selection = document.getSelection()
    if (!this.validSelection(selection) || !this.editor()) return

    const range = selection.getRangeAt(0)
    const parentPosition = this.element.getBoundingClientRect()

    // Collapse a copy of the range to measure only the first line. Collapsing
    // the original would unselect the content the user has highlighted.
    const firstLine = range.cloneRange()
    firstLine.collapse(true)

    this.button.classList.remove('d-none')
    const top = range.getBoundingClientRect().y - parentPosition.y
    const left = firstLine.getBoundingClientRect().x - parentPosition.x
    this.button.style.top = `${top - (this.button.offsetHeight + CHEVRON_OFFSET_Y)}px`
    this.button.style.left = `${left - CHEVRON_OFFSET_X}px`
  }

  // Only show a quote button if:
  //  - there is a selection
  //  - the selection starts and ends within a content-textile container
  //  - show the quote button for only the selection start container
  validSelection(selection) {
    if (selection.isCollapsed) return false

    const start = this.quoteableContainer(selection.anchorNode)
    const end = this.quoteableContainer(selection.focusNode)
    return start === this.element && !!end
  }

  // The content-textile container of a node, unless it is nested in another one.
  quoteableContainer(node) {
    const container = node.parentElement?.closest(QUOTEABLE_SELECTOR)
    if (!container || container.parentElement?.closest(QUOTEABLE_SELECTOR)) return null

    return container
  }
}

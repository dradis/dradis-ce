import { Controller } from '@hotwired/stimulus';

// Remembers whether a main sidebar section (Nodes, Report Content) was left
// open or closed, so the choice survives page loads. Usage:
//   data: { controller: 'sidebar-section', sidebar_section_key_value: 'nodes' }
// with a `content` target (the .collapse element) and `toggle` targets (the
// links that open and close it).
export default class extends Controller {
  static targets = ['content', 'toggle'];
  static values = { key: String };

  initialize() {
    this.hidden = this.hidden.bind(this);
    this.shown = this.shown.bind(this);
  }

  connect() {
    this.storageKey = `dradis:sidebar-section:${this.keyValue}`;
    if (this.read() === 'collapsed') this.collapse();

    this.contentTarget.addEventListener('hidden.bs.collapse', this.hidden);
    this.contentTarget.addEventListener('shown.bs.collapse', this.shown);
  }

  disconnect() {
    this.contentTarget.removeEventListener('hidden.bs.collapse', this.hidden);
    this.contentTarget.removeEventListener('shown.bs.collapse', this.shown);
  }

  // Closes the section without the Bootstrap transition, so it doesn't
  // animate shut on every page load.
  collapse() {
    this.contentTarget.classList.remove('show');
    this.toggleTargets.forEach((toggle) => {
      toggle.classList.add('collapsed');
      toggle.setAttribute('aria-expanded', 'false');
    });
  }

  hidden(event) {
    if (event.target !== this.contentTarget) return;
    this.write('collapsed');
  }

  read() {
    try {
      return localStorage.getItem(this.storageKey);
    } catch {
      // Storage can be unavailable. The section then always starts open.
      return null;
    }
  }

  shown(event) {
    if (event.target !== this.contentTarget) return;
    this.write(null);
  }

  write(state) {
    try {
      if (state) {
        localStorage.setItem(this.storageKey, state);
      } else {
        localStorage.removeItem(this.storageKey);
      }
    } catch {
      // A blocked or full localStorage must not stop the section toggling.
    }
  }
}

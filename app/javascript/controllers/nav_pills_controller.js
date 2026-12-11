import { Controller } from '@hotwired/stimulus';

// Slides the active pill's chip (its ::before, see .nav-pills in hera/base.scss)
// from the previous pill to the new one.
export default class extends Controller {
  connect() {
    // Skip tabs switched while connecting, e.g. tab-memory restoring the last one.
    requestAnimationFrame(() => {
      this.ready = true;
    });
    this.element.addEventListener('shown.bs.tab', this.slide);
  }

  disconnect() {
    this.element.removeEventListener('shown.bs.tab', this.slide);
  }

  slide = ({ target, relatedTarget }) => {
    if (!this.ready || !relatedTarget) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const from = relatedTarget.getBoundingClientRect();
    const to = target.getBoundingClientRect();

    target.animate(
      [
        { transform: `translateX(${from.left - to.left}px)`, width: `${from.width}px` },
        { transform: 'none', width: `${to.width}px` },
      ],
      { duration: 300, easing: 'ease-out', pseudoElement: '::before' }
    );
  };
}

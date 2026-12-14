// Configure your import map in config/importmap.rb. Read more: https://github.com/rails/importmap-rails
import '@hotwired/turbo-rails'

import 'datatables'
import 'stupidtable'

import 'controllers'

Turbo.session.drive = false; // Do not enable Turbo Drive globally

// Event delegation, registered once, as the Turbo handbook recommends. <html> is
// never replaced, so this also covers tooltips added later by frames and streams.
new bootstrap.Tooltip(document.documentElement, {
  selector: '[data-bs-toggle="tooltip"]',
});

// Attach on initial load and after Turbo or Ajax inserts a select.
// DataTables marks its native page-length select with custom-select.
const comboboxSelector = 'select:not(.custom-select, [data-combobox-config~=no-combobox], [data-controller~=combobox])';
const attachComboboxes = (root) => {
  const selects = [...root.querySelectorAll(comboboxSelector)];
  if (root instanceof HTMLSelectElement && root.matches(comboboxSelector)) {
    selects.push(root);
  }

  for (const select of selects) {
    select.dataset.controller = `${select.dataset.controller || ''} combobox`.trim();
  }
};

attachComboboxes(document);
new MutationObserver((mutations) => {
  for (const { addedNodes } of mutations) {
    for (const node of addedNodes) {
      if (node instanceof Element && node.isConnected) attachComboboxes(node);
    }
  }
}).observe(document.documentElement, { childList: true, subtree: true });

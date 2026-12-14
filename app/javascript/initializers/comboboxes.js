// Every select is a combobox unless it opts out with data-combobox-config="no-combobox".
// DataTables page-length selects have .custom-select and stay native.
// The last :not skips selects that already have the controller.
const selector = 'select:not(.custom-select, [data-combobox-config~=no-combobox], [data-controller~=combobox])';

const attach = () => {
  document.querySelectorAll(selector).forEach((select) => {
    select.dataset.controller = `${select.dataset.controller || ''} combobox`.trim();
  });
};

attach();
new MutationObserver(attach).observe(document.documentElement, { childList: true, subtree: true });

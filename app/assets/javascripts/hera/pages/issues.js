$(document).on('dradis:datatable:bulkDelete', '[data-behavior~=issue-evidence-table]', (event) => {
  const count = $(event.currentTarget).DataTable().rows().count();
  $('[data-behavior~=evidence-count]').text(count);
});

document.addEventListener('turbo:load', function () {
  if ($('body.issues.index').length) {
    $('[data-behavior~=issues-dropdown-toggle]').on('click', function (e) {
      e.stopPropagation();
      new bootstrap.Dropdown($('[data-name~=issues]')).show();
    });

    $('[data-behavior~=import-dropdown-toggle]').on('click', function (e) {
      e.stopPropagation();
      $(
        '[data-behavior~=import-box-header] [data-behavior~=toggle-chevron]'
      ).toggleClass('fa-chevron-down fa-chevron-up');
      $('[data-behavior~=import-box]').toggle();
    });
  }
});

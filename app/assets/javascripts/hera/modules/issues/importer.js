$(document).on('dradis:datatable:load', '[data-behavior~=import-issues-results] [data-controller~=datatable]', (event) => {
  if (!$('[data-behavior~=import-box]').length) return;

  const $table = $(event.currentTarget);
  const table = $table.DataTable();
  const query = $table.closest('[data-behavior~=import-issues-results]').attr('data-query') || '';
  table.search(query).draw();
  table.table().container().querySelector('[type=search]').focus();
});

document.addEventListener('turbo:load', () => {
  if ($('[data-behavior~=import-box]').length) {
    // Clicking on 'add-issue' triggers a call to Issues#create
    $('[data-behavior~=import-issues-results]').on('click', '[data-behavior~=add-issue]', function (e) {
      const issueTitle = $(this).parents('tr').find('td:first-child').text();

      e.preventDefault();
      $.post($(this).attr('href'), {
        entry_id: $(this).data('entry-id'),
        issue: {
          text: $(this).data('text'),
          state: $(this).data('state')
        }
      });
      $(this).parents('tr').remove();

      // Show confirmation
      $('[data-behavior~=success-alert]').remove();
      $("<div class='alert alert-success mt-0' data-behavior='success-alert'></div>")
        .text(`${issueTitle} issue added.`)
        .insertAfter($('[data-behavior~=import-issues-breadcrumb]'));
    });
  }
});

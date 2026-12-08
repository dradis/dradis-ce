document.addEventListener('turbo:load', function () {
  // Disable form buttons after submitting them.
  $('form').submit(function (ev) {
    if (
      !$('input[type=submit]', this).is('[data-behavior~=skip-auto-disable]')
    ) {
      $('input[type=submit]', this)
        .attr('disabled', 'disabled')
        .val('Processing...');
    }
  });

});

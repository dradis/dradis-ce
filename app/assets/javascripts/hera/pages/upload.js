document.addEventListener('turbo:load', function () {
  if ($('body.upload.index').length) {
    $('[data-behavior~=tool-select]').on('change', function () {
      const toolsWithInheritedState = [
        'Dradis::Plugins::Projects::Upload::Package',
        'Dradis::Plugins::Projects::Upload::Template',
      ];
      const $stateSelect = $('[data-behavior~=state-select]');

      if (toolsWithInheritedState.includes($(this).val())) {
        $stateSelect
          .attr('disabled', true)
          .addClass('disabled')
          .find('option:selected')
          .text('Imported from file');
      } else {
        const $option = $stateSelect.find('option:selected');
        const state = $option.val().replaceAll('_', ' ');

        $stateSelect
          .attr('disabled', false)
          .removeClass('disabled');

        $option.text(state.charAt(0).toUpperCase() + state.slice(1));
      }

      $stateSelect[0]?.dispatchEvent(new Event('combobox:select-updated', { bubbles: true }));
    });
  }
});

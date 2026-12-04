document.addEventListener('turbo:load', function () {
  if ($('body.upload').length) {
    const $uploader = $('[data-behavior~=tool-select]');
    $uploader.change(function () {
      const uploader = $(this).val();
      new RTPValidation({
        rtpId: $('[data-behavior~=rtp-validation]').data('rtp-id'),
        uploader: uploader,
      });
    });
  }
});

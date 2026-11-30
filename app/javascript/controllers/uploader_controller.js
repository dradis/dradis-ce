import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  connect() {
    $(this.element)
      .fileupload({
        autoUpload: true,
        dropZone: () => {
          return $('[data-behavior~=drop-zone]')
        },
        pasteZone: () => {
          return $('[data-behavior~=drop-zone]')
        },
        singleFileUploads: true,
        destroy: function (e, data) {
          if (
            confirm(
              'Are you sure?\n\nProceeding will delete this attachment from the associated node.'
            )
          ) {
            $.blueimp.fileupload.prototype.options.destroy.call(this, e, data)
          }
        },
      })
      .on('fileuploadadd.uploader', (e, data) => {
        // data.$textarea is added to the input field owned by the editor and is
        // only present when the image button is clicked. Copying, or dragging does
        // not append the attribute.
        const $textarea =
          e.originalEvent !== undefined
            ? $(e.originalEvent.target)
            : data.$textarea

        if ($textarea.is('[data-behavior~=rich-toolbar]')) {
          const editorToolbar = $textarea.data('editorToolbar')
          data.replaceImagePlaceholder =
            editorToolbar.replaceImagePlaceholder.bind(editorToolbar)

          $.each(
            data.files,
            editorToolbar.insertImagePlaceholder.bind(editorToolbar)
          )
        }
      })
      .on('fileuploaddone.uploader', (e, data) => {
        if (data.replaceImagePlaceholder !== undefined) {
          $.each(data.files, data.replaceImagePlaceholder.bind(null, data))
        }
      })
  }

  disconnect() {
    const $uploader = $(this.element)
    $uploader.off('.uploader')

    if ($uploader.fileupload('instance')) {
      $uploader.fileupload('destroy')
    }
  }
}

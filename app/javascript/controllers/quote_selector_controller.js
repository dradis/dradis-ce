import { Controller } from '@hotwired/stimulus'

class QuoteSelector {
  constructor(content) {
    this.$content = $(content);

    // Only ever assign a single quote selector to a container
    if (this.$content.data('quoteSelector') !== undefined) {
      return;
    }

    // Remove the button copied into a Turbo snapshot.
    this.$content.children('[data-behavior~=selection-quote-button]').remove();

    this.init();
  }

  init() {
    this.$quoteBtn = $(
      '\
      <div class="selection-quote-button d-none" data-behavior="selection-quote-button" aria-label="quote text">\
          <i class="fa-solid fa-quote-left fa-fw me-1"></i>\
          <span>Quote Text</span>\
      </div>'
    );

    // Append the quote button to the comments feed on load
    this.appendQuoteBtn();

    // Async liquid render replaces the content, including the quote button, so
    // we append the quote button to record's content after rendering liquid.
    this.$content.on('dradis:liquid-rendered.quote-selector', () => {
      this.appendQuoteBtn();
    });

    this.behaviors();
  }

  appendQuoteBtn() {
    this.$content.append(this.$quoteBtn);
    this.$content.data('quoteSelector', this);
  }

  destroy() {
    this.listeners?.abort();
    this.$content.off('.quote-selector').removeData('quoteSelector');
    this.$quoteBtn?.remove();
  }

  behaviors() {
    var that = this;
    this.listeners = new AbortController();
    const { signal } = this.listeners;

    // Get the selected text positions so we can place the quote box above it
    document.addEventListener('mouseup', function () {
      var selectionObj = document.getSelection(),
        quoteableSelector = '[data-behavior~=content-textile]';

      if (isValidSelection(selectionObj, quoteableSelector) && that.editor()) {
        var selectionPosition = selectionObj
            .getRangeAt(0)
            .getBoundingClientRect(),
          parentPosition = that.$content[0].getBoundingClientRect(),
          boundingBoxY = selectionPosition.y - parentPosition.y,
          chevronOffsetY = 8, // Psuedo element downward chevron under quote button
          chevronOffsetX = 15, // Psuedo element downward chevron left offset from button left side
          clonedRange = selectionObj.getRangeAt(0).cloneRange();

        // Clone the range and collapse it so we can take measurement of only
        // the first line. We make a clone because calling `collapse` will
        // unselect the content the user has highlighted if we call it on the
        // original element.
        clonedRange.collapse(true);
        var boundingBoxX =
          clonedRange.getBoundingClientRect().x - parentPosition.x;

        that.$quoteBtn.removeClass('d-none').css({
          top: boundingBoxY - (that.$quoteBtn.outerHeight() + chevronOffsetY),
          left: boundingBoxX - chevronOffsetX,
        });
      }

      // Only show a quote button if:
      //  - there is a selection
      //  - the selection starts and ends within a content-textile container
      //  - show the quote button for only the selection container
      function isValidSelection(obj, selector) {
        if (
          !obj.isCollapsed &&
          $(obj.anchorNode).parents(selector).length == 1 &&
          $(obj.focusNode).parents(selector).length == 1 &&
          $(obj.anchorNode).parents(selector).is(that.$content)
        ) {
          return true;
        } else {
          return false;
        }
      }
    }, { signal });

    // Clear the quote box and selection
    document.addEventListener('mousedown', function (e) {
      if (
        !$(e.target).parent().is('[data-behavior~=selection-quote-button]') &&
        !e.shiftKey
      ) {
        that.clear();
      }
    }, { signal });

    // Use event delegation on $content rather than direct binding on the
    // button element. jQuery's .html() (used by liquid_async.js) calls
    // cleanData() on child elements, stripping any directly-bound handlers.
    // Delegated handlers survive because they live on the parent.
    this.$content.on('click.quote-selector', '[data-behavior~=selection-quote-button]', function () {
      const selectionText = document.getSelection().toString();
      const editor = that.editor();

      const affix = editor.affixesLibrary('quote', selectionText);
      editor.injectSyntax(affix);

      editor.$target[0].scrollIntoView({ behavior: 'smooth' });

      that.clear();
    });
  }

  editor() {
    const editor = window.lastActiveEditor;
    if (editor?.$target.is(':visible')) return editor;

    return $('[data-controller~=editor-toolbar]:visible').data('editorToolbar');
  }

  clear() {
    this.$quoteBtn.addClass('d-none');

    if (document.getSelection().empty) {
      // Chrome
      document.getSelection().empty();
    } else if (document.getSelection().removeAllRanges) {
      // Firefox
      document.getSelection().removeAllRanges();
    }
  }
}

export default class extends Controller {
  connect() {
    this.quoteSelector = new QuoteSelector(this.element)
  }

  disconnect() {
    this.quoteSelector.destroy()
  }
}

// Textile editor plugin with Write/Preview/Fullscreen functionality
//
// References:
//   jQuery boilerplate - http://jqueryboilerplate.com/
//   Inspired in redactor.js - http://redactorjs.com/

// the semi-colon before function invocation is a safety net against concatenated
// scripts and/or other plugins which may not be closed properly.
;(function ( $, window, undefined ) {

  // undefined is used here as the undefined global variable in ECMAScript 3 is
  // mutable (ie. it can be changed by someone else). undefined isn't really being
  // passed in so we can ensure the value of it is truly undefined. In ES5, undefined
  // can no longer be modified.

  // window and document are passed through as local variables rather than globals
  // as this (slightly) quickens the resolution process and can be more efficiently
  // minified (especially when both are regularly referenced in your plugin).

  // Create the defaults once
  var pluginName = 'textile',
      document = window.document,
      editorCount = 0,
      defaults = {
        defaultViewKey: 'editor.view',
        // Start fullscreen?
        fullscreen: false,
        // Add a resizer bar at the bottom of the editor
        resize: true,
        // HTML templates
        tpl: {
          fields: '<div class="textile-form h-100 col-12 col-lg-6"></div>',
          wrap: '<div class="textile-wrap" data-behavior="textile-wrap"><ul class="textile-toolbar"></ul><div class="textile-inner row" data-behavior="textile-inner"></div></div>',
          preview: '<div class="col-12 col-lg-6"><div class="textile-preview loading-indicator">Loading...</div></div>',
          help: '<div class="textile-help col-12 loading-indicator">Loading...</div>'
        }
      };

  // The actual plugin constructor
  function Plugin( element, options ) {
    this.$element = $(element);

    // jQuery has an extend method which merges the contents of two or
    // more objects, storing the result in the first object. The first object
    // is generally empty as we don't want to alter the default options for
    // future instances of the plugin
    this.options = $.extend( {}, defaults, options) ;

    this._defaults = defaults;
    this._name = pluginName;

    this.init();
  }

  Plugin.prototype = {
    init: function () {
      // Place initialization logic here
      // You already have access to the DOM element and the options via the instance,
      // e.g., this.element and this.options
      this._fieldValues = this.$element.data('field-values');
      this._fieldsDirty = false;

      // Identifies this editor when a page has several, so a field added from
      // its Fields form (fields/field.js.erb) is added to this editor only.
      this._editorId = ++editorCount;
      this.$element.attr('data-textile-editor-id', this._editorId);

      this._buildContainer();

      this._previousContent = this.$element.val();
      this._previewRendered = false;
      this._helpRendered = false;
      this._doneTypingInterval = 500;
    },
    _buildContainer: function() {
      // Add wrapper div with toolbar and inner container (see defaults.tpl)

      // The toolbar may already have wrapped the source textarea.
      const sourceContent = this.$element.closest('[data-behavior~=editor-field]')[0] || this.$element[0];
      const previousWrap = sourceContent.closest('[data-behavior~=textile-wrap]');
      if (previousWrap) {
        this.resetFullscreen($(previousWrap));
        previousWrap.replaceWith(sourceContent);
      }

      this.options.$wrap = $(this.options.tpl.wrap);
      $(sourceContent).before(this.options.$wrap);
      const inner = this.options.$wrap.find('[data-behavior~=textile-inner]');
      this.$source = $('<div class="col-12 col-lg-6"></div>').append(sourceContent).hide();
      inner.append(this.$source);

      // add Form
      this.options.$fields = $(this.options.tpl.fields);
      inner.append(this.options.$fields);
      this._loadFields(this.$element.val(), this._fieldValues);

      // add Preview to container and load
      this.options.$preview = $(this.options.tpl.preview);
      inner.append(this.options.$preview);
      this.options.$preview.children(':first').addClass('textile-preview');
      this._loadPreview({ text: this.$element.val() });

      // add Help to container and hide
      this.options.$help = $(this.options.tpl.help);
      inner.append(this.options.$help);
      this.options.$help.hide();

      // toolbar
      this._buildToolbar();

      // Event bindings
      this._bindBehaviors();

      this._setDefaultView();
    },
    destroy: function() {
      clearTimeout(this._typingTimer);
      this.$element.off('.textile').removeData('plugin_textile').removeAttr('data-textile-editor-id');
      this.$form.off('submit', this.submitHandler);
      this.resetFullscreen(this.options.$wrap);

      // A stream can replace the source textarea inside the editor.
      this.options.$wrap[0].replaceWith(...this.$source[0].childNodes);
      this.options.$wrap.remove();
    },
    resetFullscreen: function($wrap) {
      if ($wrap.is('[data-behavior~=textile-fullscreen]')) {
        $('[data-behavior~=view-content]').css('z-index', 'auto');
      }
    },
    _bindBehaviors: function() {
      // Sync preview
      // on keyup, start the countdown
      this.$element.on('textchange.textile load-preview.textile', function() {
        clearTimeout(this._typingTimer);
        this._typingTimer = setTimeout(this._onKeyPressPreview.bind(this, 'text'), this._doneTypingInterval);
      }.bind(this));

      // When auto-save populates data into source view refresh the form
      this.$element.on('load-preview.textile', function() {
        this._loadFields(this.$element.val(), this._fieldValues);
      }.bind(this));

      // The Fields view only syncs to the submitted source textarea on a
      // debounce. Flush it on submit, or a save within _doneTypingInterval
      // silently drops the edit.
      this.$form = this.$element.closest('form');
      this.submitHandler = (event) => this._onSubmit(event);
      this.$form.on('submit', this.submitHandler);

      // Bind all form element actions within container
      this.bindFieldGroup(this.options.$fields);
    },
    _onSubmit(evt) {
      // Second pass, after the source has been flushed: let it through.
      if (this._sourceFlushed) {
        this._sourceFlushed = false;
        return;
      }

      // Nothing to flush when the user is editing the source directly, or
      // when the Fields form has no edit still waiting on the debounce.
      if (!this.options.$fields.is(':visible')) { return; }
      if (!this._fieldsDirty) { return; }

      const form = evt.currentTarget;
      const submitter = evt.originalEvent && evt.originalEvent.submitter;

      evt.preventDefault();
      clearTimeout(this._typingTimer);

      this._loadSource(() => {
        this._sourceFlushed = true;

        if (form.requestSubmit) {
          form.requestSubmit(submitter);
        } else {
          $(form).submit();
        }
      });
    },
    bindFieldGroup: function($parent) {
      var that = this;

      $parent.find('[data-behavior~=delete-field]').click(function(){
        $(this).closest('[data-behavior~=textile-form-field]').remove();
        that._timedPreview.bind(that)();
      });

      $parent.find('[data-behavior~=edit-field]').click(function(){
        $parent.find($(this).data('edit-field')).focus();
      });

      // Handler for triggering the preview on keyboard input
      $parent.find('[data-behavior~=preview-enabled]').on('textchange load-preview', this._timedPreview.bind(this));
    },
    _timedPreview: function(view) {
      this._fieldsDirty = true;

      clearTimeout(this._typingTimer);
      this._typingTimer = setTimeout(function() {
        this._onKeyPressPreview.bind(this, view)

        this._loadSource();
      }.bind(this), this._doneTypingInterval);
    },
    _buildToolbar: function() {
      var button;

      // Form
      button = $('<a class="btn-form active" href="javascript:void(null);"><span>Fields</span></a>');
      button.click( $.proxy( function(evt) { this._onBtnFields(evt); }, this));
      $('.textile-toolbar', this.options.$wrap).append( $('<li>').append(button) );

      // Source
      button = $('<a class="btn-write" href="javascript:void(null);"><span>Source</span></a>');
      button.click( $.proxy( function(evt) { this._onBtnSource(evt); }, this));
      $('.textile-toolbar', this.options.$wrap).append( $('<li>').append(button) );

      // Full screen
      // button = $('<a class="btn btn-fullscreen" href="javascript:void(null);"><span>&nbsp;</span></a>');
      button = $('<a class="btn-fullscreen fa fa-expand" href="javascript:void(null);"><span>&nbsp;</span><span class="sr-only">Toggle Fullscreen</span></a>');
      button.click( $.proxy( function(evt) { this._onBtnFullScreen(evt); }, this));
      $('.textile-toolbar', this.options.$wrap).append( $('<li class="right">').append(button) );

      // Help
      button = $('<a class="btn-help fa fa-question" href="javascript:void(null);"><span>&nbsp;</span><span class="sr-only">Toggle Help</span></a>');
      button.click( $.proxy( function(evt) { this._onBtnHelp(evt); }, this));
      $('.textile-toolbar', this.options.$wrap).append( $('<li class="right">').append(button) );
    },
    _buildResizer: function() {
      if (this.options.resize === false) return false;

    },

    _contentHasFields: function() {
      // Match the first instance of a field header.
      var regex = /#\[.+?\]#/;

      // Returns an array of matches (truthy) or null (falsey) if there's no match.
      return this.$element.val().match(regex);
    },

    _initReorderableFields() {
      $('[data-behavior~=textile-form-body]', this.options.$fields).sortable({
        axis: 'y',
        containment: 'parent',
        cursor: 'grabbing',
        handle: '[data-behavior~=reorder-handle]',
        tolerance: 'pointer',
        update: () => this._timedPreview(),
      });
    },
    // Ajax form
    _loadFields: function(data, fieldValues) {
      $.post({
        url: this.$element.data('paths').form_url,
        data: {source: data, field_values: fieldValues, editor_id: this._editorId},
        beforeSend: function(){
          this.options.$fields.addClass('loading-indicator').text('Loading...');
        }.bind(this),
        success: function(result) {
          this.options.$fields.removeClass('loading-indicator')
            .html(result);
          this.bindFieldGroup(this.options.$fields);
          this._initReorderableFields();
          this.options.$fields.trigger('textile:formLoaded');
        }.bind(this)
      });
    },
    // Ajax help
    _loadHelp: function() {
      var that = this;
      $.get( this.$element.data('paths').help_url, function(result){
        that.options.$help.removeClass('loading-indicator')
          .html(result);
        this._helpRendered = true;
      });
    },
    // Ajax preview
    _loadPreview: function(data) {
      this._previousContent = this.$element.val();

      $.post({
        url: this.$element.data('paths').preview_url,
        data: JSON.stringify(data),
        contentType: 'application/json',
        success: function(result) {
          this.options.$preview.removeClass('loading-indicator').html(result);
          if (result == '\n') {
            this.options.$preview.append('<div class="preview-placeholder"><h5>Add some fields to see a live preview here</h5></div>')
          }
          this.options.$preview.children(':first').addClass('textile-preview');
          this._previewRendered = true;
        }.bind(this)
      });
    },
    // Ajax write
    _loadSource(done) {
      $.post({
        url: this.$element.data('paths').source_url,
        data: JSON.stringify({ form: this._serializedFormData() }),
        contentType: 'application/json',
        success: function(result){
          this.$element.val(result);
          this.$element.trigger('textchange');
          this._fieldsDirty = false;
        }.bind(this)
      }).always(() => {
        if (done) { done(); }
      });
    },
    _onKeyPressPreview: function(type) {
      if (type == 'fields') {
        this._loadPreview({ fields: this._serializedFormData() });
      }
      else if (type == 'text') {
        // If the text hasn't changed, do nothing.
        if (this._previousContent == this.$element.val()) {
          if (!this._previewRendered) {
            this._loadPreview({ text: this.$element.val() });
          }
        } else {
          this._loadPreview({ text: this.$element.val() });
        }
      }
    },
    _onBtnFields: function() {
      localStorage.setItem(this.options.defaultViewKey, 'fields');
      // Activate toolbar button
      var scope = this.options.$wrap;
      $('.textile-toolbar a', scope).removeClass('active');
      $('.textile-toolbar .btn-form', scope).addClass('active');

      $('.textile-form', scope).empty();

      this._loadFields(this.$element.val(), this._fieldValues);

      // Show Form pane
      this.options.$help.hide();
      this.$source.hide();
      this.options.$preview.show();
      this.options.$fields.show();
    },
    _onBtnFullScreen: function() {
      $btnFS = $('.btn-fullscreen', this.options.$wrap);

      if (this.options.fullscreen === false ) {
        this.options.fullscreen = true;

        this.options.$wrap.addClass('textile-fullscreen');
        this.options.$wrap.attr('data-behavior', 'textile-wrap textile-fullscreen');

        $('[data-behavior~=view-content]').css('z-index', 5);

        // update button icon
        $btnFS.removeClass('fa-expand').addClass('fa-compress');

        // back to top for good measure
        $(document).scrollTop(0,0);
      }
      else
      {
        this.options.fullscreen = false;

        this.options.$wrap.removeClass('textile-fullscreen').attr('data-behavior', 'textile-wrap');

        $('[data-behavior~=view-content]').css('z-index', 'auto');

        // update button icon
        $btnFS.removeClass('fa-compress').addClass('fa-expand');
      }
    },
    _onBtnHelp: function() {
      var scope = this.options.$wrap;
      $('.textile-toolbar a', scope).removeClass('active');
      $('.textile-toolbar .btn-help', scope).addClass('active');

      // Show Help pane
      this.$source.hide();
      this.options.$fields.hide();
      this.options.$preview.hide();
      this.options.$help.show();

      if (!this._helpRendered) {
        this._loadHelp();
      }
    },
    // Toolbar button handlers
    _onBtnSource: function() {
      localStorage.setItem(this.options.defaultViewKey, 'source');
      // Activate toolbar button
      var scope = this.options.$wrap;
      $('.textile-toolbar a', scope).removeClass('active');
      $('.textile-toolbar .btn-write', scope).addClass('active');

      // Clear out the form
      this.options.$fields.empty();

      // Show Source pane
      this.options.$fields.hide();
      this.options.$help.hide();
      this.options.$preview.show();
      this.$source.show();
      this.$source.find('textarea').focus();
    },

    // --------------------------------------------------- Other event handlers

    _serializedFormData: function() {
      const data = $('[name^=item_form]', this.options.$fields).serializeArray();

      // A blank select (no value chosen yet) should still serialize as the
      // pipe-separated list of its options, not an empty string, so the
      // source view keeps showing the available choices until one is picked.
      $('select[name^=item_form]', this.options.$fields).each((_, select) => {
        const $select = $(select);

        if ($select.val() !== '') return;

        const options = $select.find('option[value!=""]').map((_, option) => option.value).get();

        if (options.length < 2) return;

        const entry = data.find((item) => item.name === $select.attr('name'));
        if (entry) entry.value = options.join(' | ');
      });

      return data;
    },

    _setDefaultView: function() {
      if (localStorage.getItem(this.options.defaultViewKey) == 'source' || !this._contentHasFields) {
        this._onBtnSource();
      }
    }
  };

  // A really lightweight plugin wrapper around the constructor,
  // preventing against multiple instantiations
  $.fn[pluginName] = function ( options ) {
    return this.each(function () {
      if (!$.data(this, 'plugin_' + pluginName)) {
        $.data(this, 'plugin_' + pluginName, new Plugin( this, options ));
      }
    });
  };
}(jQuery, window));

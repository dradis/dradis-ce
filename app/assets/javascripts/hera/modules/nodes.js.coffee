document.addEventListener "turbo:load", ->
  $(".add_node_radio").click ->
    $this  = $(this)
    $modal = $this.closest(".modal")
    isOne  = $this.val() == "one"
    $modal.find(".add_one_node_form").toggle(isOne)
    $modal.find(".add_multiple_nodes_form").toggle(!isOne)

  $('[data-behavior~=add-node-submit]').click ->
    Rails.disableElement(this)
    $(this).closest(".modal").find("form:visible").submit()

  $(".add_multiple_nodes_form").submit (e) ->
    $modal = $(this).closest(".modal")
    unless $modal.find(".nodes_list").val().trim()
      e.preventDefault()
      Rails.enableElement($modal.find('[data-behavior~=add-node-submit]')[0])
      $(".add_multiple_nodes_error").show()

  if $('body.nodes.show').length
    $('[data-behavior~=services-extras-link]').first().addClass('active')
    $('[data-behavior~=services-extras-tab-pane]').first().addClass('active')

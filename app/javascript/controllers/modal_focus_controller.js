import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  focus(event) {
    $(event.target).find('input:text:visible:first').focus()
  }
}

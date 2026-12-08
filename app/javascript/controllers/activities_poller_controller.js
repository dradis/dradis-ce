import { Controller } from '@hotwired/stimulus'

export default class extends Controller {
  connect() {
    ActivitiesPoller.init($(this.element))
    ActivitiesPoller.poll()
  }

  disconnect() {
    ActivitiesPoller.stop(this.element)
  }
}

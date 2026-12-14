# Pin npm packages by running ./bin/importmap

pin 'application', preload: true
pin '@hotwired/turbo-rails', to: 'turbo.min.js', preload: true
pin '@hotwired/stimulus', to: 'stimulus.min.js'
pin '@hotwired/stimulus-loading', to: 'stimulus-loading.js'

pin 'datatables'
pin 'stupidtable'

pin_all_from 'app/javascript/controllers', under: 'controllers'
pin_all_from 'app/javascript/datatable', under: 'datatable'
pin_all_from 'app/javascript/initializers', under: 'initializers'

module Dradis::Plugins::MCP
  # Keep browser authentication, CSRF and JSON parameter parsing out of the
  # transport. The SDK owns the protocol body and HTTP responses.
  class BaseController < ActionController::Metal
    include AbstractController::Callbacks

    before_action :authenticate

    private

    def authenticate
      request.session_options[:skip] = true
      warden = request.env['warden']
      # Clear only this request's cached user, without logging out the browser session.
      warden.set_user(nil, store: false, run_callbacks: false)
      # Accept Basic credentials only, without session persistence or browser timeout/activity callbacks.
      @current_user = warden.authenticate(:shared_password_basic, store: false, run_callbacks: false)
      return if @current_user

      # Preserve this JSON 401 instead of invoking Warden's browser failure app.
      warden.custom_failure!
      self.status = 401
      response.headers['Content-Type'] = 'application/json'
      response.headers['WWW-Authenticate'] = 'Basic realm="Dradis MCP"'
      self.response_body = [{ error: 'Invalid credentials.' }.to_json]
    end
  end
end

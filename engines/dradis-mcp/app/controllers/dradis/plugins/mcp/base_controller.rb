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
      scheme, strategy = warden_strategy
      # Accept one strategy only, without session persistence or browser timeout/activity callbacks.
      @current_user = warden.authenticate(strategy, store: false, run_callbacks: false)
      return if @current_user

      # Preserve this JSON 401 instead of invoking Warden's browser failure app.
      warden.custom_failure!
      self.status = 401
      response.headers['Content-Type'] = 'application/json'
      response.headers['WWW-Authenticate'] = "#{scheme} realm=\"Dradis MCP\""
      self.response_body = [{ error: 'Invalid credentials.' }.to_json]
    end

    def current_ability
      @current_ability ||= AgentAbility.new(current_credential)
    end

    # Authorizes tool calls and narrows rows: the user in CE, the PAT in Pro.
    def current_credential
      defined?(Dradis::Pro) ? current_credential_pro : current_credential_ce
    end

    def current_credential_ce
      @current_user
    end

    def current_credential_pro
    end

    def warden_strategy
      defined?(Dradis::Pro) ? warden_strategy_pro : warden_strategy_ce
    end

    def warden_strategy_ce
      ['Basic', :shared_password_basic]
    end

    def warden_strategy_pro
    end
  end
end

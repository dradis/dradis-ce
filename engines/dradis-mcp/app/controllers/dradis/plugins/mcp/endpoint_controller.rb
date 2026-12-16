module Dradis::Plugins::MCP
  class EndpointController < BaseController
    def create
      server = ::MCP::Server.new(
        name: 'dradis',
        version: '0.1.0',
        tools: [Tools::ListProjects, Tools::SearchProject, Tools::GetIssue].select { |tool| tool.permitted?(current_credential) },
        server_context: { credential: current_credential }
      )
      transport = ::MCP::Server::Transports::StreamableHTTPTransport.new(
        server,
        allowed_hosts: allowed_hosts,
        enable_json_response: true,
        serve_subscriptions_listen: false,
        stateless: true
      )
      status, headers, body = transport.call(request.env)
      self.status = status
      headers.each { |name, value| response.headers[name] = value }
      self.response_body = body
    end

    private

    def allowed_hosts
      Engine.settings.allowed_hosts.to_s.split(',').map(&:strip).reject(&:blank?)
    end
  end
end

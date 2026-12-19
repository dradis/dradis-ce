Dradis::Plugins::MCP::Engine.routes.draw do
  match '/api/mcp', to: 'endpoint#create', via: [:get, :post, :delete]
end

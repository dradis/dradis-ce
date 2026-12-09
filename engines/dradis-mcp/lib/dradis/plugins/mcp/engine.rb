module Dradis::Plugins::MCP
  class Engine < ::Rails::Engine
    isolate_namespace Dradis::Plugins::MCP

    include Dradis::Plugins::Base
    provides :addon
    description 'Read-only MCP tools'
    settings.default_allowed_hosts = ''
    settings.default_enabled = false

    initializer 'dradis-mcp.inflections' do
      ActiveSupport::Inflector.inflections do |inflect|
        inflect.acronym('MCP')
      end
    end

    initializer 'dradis-mcp.mount_engine' do
      Rails.application.routes.append do
        # Integrations reload routes when enabled or disabled.
        mount Engine, at: '/', as: :mcp if Engine.enabled?
      end
    end
  end
end

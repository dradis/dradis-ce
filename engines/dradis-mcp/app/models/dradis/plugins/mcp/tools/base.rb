module Dradis::Plugins::MCP
  module Tools
    class Base < ::MCP::Tool
      PAGINATION_PROPERTIES = {
        page: { type: 'integer', minimum: 1, default: 1 },
        per_page: { type: 'integer', minimum: 1, maximum: 100, default: 25 }
      }.freeze

      def self.render(template, **locals)
        ActionController::Base.render(
          template: "dradis/plugins/mcp/tools/#{template}",
          formats: [:json],
          layout: false,
          locals: locals
        )
      end

      def self.respond
        data = yield
        ::MCP::Tool::Response.new([{ type: 'text', text: data }])
      rescue ActiveRecord::RecordNotFound
        ::MCP::Tool::Response.new([{ type: 'text', text: 'Project or issue not found.' }], error: true)
      end
    end
  end
end

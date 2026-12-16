module Dradis::Plugins::MCP
  module Tools
    class Base < ::MCP::Tool
      PAGINATION_PROPERTIES = {
        page: { type: 'integer', minimum: 1, default: 1 },
        per_page: { type: 'integer', minimum: 1, maximum: 100, default: 25 }
      }.freeze

      # Paginatable, ordered collection of the projects the credential can read.
      def self.accessible_projects(credential)
        defined?(Dradis::Pro) ? accessible_projects_pro(credential) : accessible_projects_ce(credential)
      end

      def self.accessible_projects_ce(_credential)
        Kaminari.paginate_array(Project.all)
      end

      def self.accessible_projects_pro(credential)
      end

      def self.find_project(credential, id)
        defined?(Dradis::Pro) ? find_project_pro(credential, id) : find_project_ce(credential, id)
      end

      def self.find_project_ce(_credential, id)
        Project.find!(id)
      end

      def self.find_project_pro(credential, id)
      end

      def self.permitted?(credential)
        defined?(Dradis::Pro) ? permitted_pro?(credential) : permitted_ce?(credential)
      end

      def self.permitted_ce?(_credential)
        true
      end

      def self.permitted_pro?(credential)
      end

      def self.render(template, **locals)
        ActionController::Base.render(
          template: "dradis/plugins/mcp/tools/#{template}",
          formats: [:json],
          layout: false,
          locals: locals
        )
      end

      def self.respond(server_context:)
        unless permitted?(server_context[:credential])
          return ::MCP::Tool::Response.new([{ type: 'text', text: 'Permission denied.' }], error: true)
        end

        data = yield
        ::MCP::Tool::Response.new([{ type: 'text', text: data }])
      rescue ActiveRecord::RecordNotFound
        ::MCP::Tool::Response.new([{ type: 'text', text: 'Project or issue not found.' }], error: true)
      end
    end
  end
end

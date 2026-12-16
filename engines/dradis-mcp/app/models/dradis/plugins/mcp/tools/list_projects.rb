module Dradis::Plugins::MCP
  module Tools
    class ListProjects < Base
      REQUIRED_SCOPES = %w[projects:read].freeze

      tool_name 'dradis_list_projects'
      description 'List accessible project IDs and names.'
      annotations read_only_hint: true, destructive_hint: false
      input_schema properties: PAGINATION_PROPERTIES, additionalProperties: false

      def self.call(server_context:, page: 1, per_page: 25)
        respond(server_context: server_context) do
          projects = accessible_projects(server_context[:credential]).page(page).per(per_page)
          render('list_projects', projects: projects)
        end
      end
    end
  end
end

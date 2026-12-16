module Dradis::Plugins::MCP
  module Tools
    class SearchProject < Base
      REQUIRED_SCOPES = %w[issues:read].freeze

      tool_name 'dradis_search_project'
      description 'Search project issues using Dradis search; omit query to list all issues.'
      annotations read_only_hint: true, destructive_hint: false
      input_schema(
        properties: PAGINATION_PROPERTIES.merge(
          project_id: { type: 'integer' },
          query: { type: 'string' }
        ),
        required: ['project_id'],
        additionalProperties: false
      )

      def self.call(project_id:, server_context:, query: nil, page: 1, per_page: 25)
        respond(server_context: server_context) do
          project = find_project(server_context[:credential], project_id)
          issues = Search.new(scope: :issues, project: project, query: query, page: page)
            .results.order(id: :asc).per(per_page)
          render('search_project', issues: issues)
        end
      end
    end
  end
end

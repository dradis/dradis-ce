module Dradis::Plugins::MCP
  module Tools
    class GetIssue < Base
      REQUIRED_SCOPES = %w[issues:read evidence:read nodes:read].freeze

      tool_name 'dradis_get_issue'
      description 'Read parsed issue fields and a page of evidence with node IDs and names.'
      annotations read_only_hint: true, destructive_hint: false
      input_schema(
        properties: PAGINATION_PROPERTIES.merge(
          project_id: { type: 'integer' },
          issue_id: { type: 'integer' }
        ),
        required: ['project_id', 'issue_id'],
        additionalProperties: false
      )

      def self.call(project_id:, issue_id:, server_context:, page: 1, per_page: 25)
        respond(server_context: server_context) do
          project = find_project(server_context[:credential], project_id)
          issue = project.issues.find(issue_id)
          evidence = issue.evidence.includes(:node).order(id: :asc).page(page).per(per_page)
          render('get_issue', issue: issue, evidence: evidence)
        end
      end
    end
  end
end

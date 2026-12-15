require 'rails_helper'

describe 'Issue merge' do
  before { login_to_project_as_user }

  let(:issue) { create(:issue, node: current_project.issue_library) }
  let(:other_issue) { create(:issue, node: current_project.issue_library) }
  let(:outside_issue) { create(:issue, node: create(:node)) }

  describe 'GET /projects/:project_id/issues/merge/new' do
    it 'lists only issues from the current project' do
      get new_project_merge_path(current_project, ids: [issue.id, other_issue.id, outside_issue.id].join(','))

      expect(response.body).to include(issue.title, other_issue.title)
      expect(response.body).not_to include(outside_issue.title)
    end

    it 'lists the most recently updated issue first and selects it' do
      older = issue
      newer = other_issue
      newer.update_columns(updated_at: 1.hour.from_now)

      get new_project_merge_path(current_project, ids: [older.id, newer.id].join(','))

      page = Capybara.string(response.body)
      expect(page.first('input[name=target_id]')[:id]).to eq("target_id_#{newer.id}")
      expect(page).to have_checked_field("target_id_#{newer.id}")
    end
  end

  describe 'POST /projects/:project_id/issues/merge' do
    it 'merges only issues from the current project' do
      post project_merge_index_path(current_project),
        params: { target_id: issue.id, sources: [other_issue.id, outside_issue.id] }

      expect(Issue.exists?(other_issue.id)).to be false
      expect(Issue.exists?(outside_issue.id)).to be true
    end
  end
end

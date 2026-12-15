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

    it "doesn't merge into an issue from another project" do
      expect do
        post project_merge_index_path(current_project),
          params: { target_id: outside_issue.id, sources: [issue.id, other_issue.id] }
      end.to raise_error(ActiveRecord::RecordNotFound)

      expect(Issue.where(id: [issue.id, other_issue.id]).count).to eq(2)
    end

    context 'when the user is not a reviewer' do
      before do
        other_user = create(:user)
        allow_any_instance_of(Project).to receive(:reviewers).and_return(User.where(id: other_user.id))
      end

      it 'merges into a draft issue' do
        issue.update!(state: :draft)

        post project_merge_index_path(current_project),
          params: { target_id: issue.id, sources: [other_issue.id], issue: { text: '' } }

        expect(response).to redirect_to(project_issue_path(current_project, issue))
        expect(Issue.exists?(other_issue.id)).to be false
      end

      it "doesn't publish a new issue" do
        sources = [issue.id, other_issue.id]

        expect do
          post project_merge_index_path(current_project),
            params: { target_id: '', sources: sources, issue: { text: "#[Title]#\nNew", state: 'published' } }
        end.not_to change(Issue, :count)

        expect(flash[:alert]).to eq('Unable to publish record!')
      end
    end
  end
end

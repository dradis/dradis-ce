require 'rails_helper'

describe 'the editor toolbar', js: true do
  before { login_to_project_as_user }

  let(:issue) { create(:issue, node: current_project.issue_library) }

  it 'inserts bold syntax from the comment toolbar' do
    visit project_issue_path(current_project, issue)
    expect(page).to have_css('[data-behavior~=add-comment] [data-behavior~=editor-toolbar]', visible: :all)

    comment_box = find('[data-behavior~=add-comment] textarea')
    comment_box.click
    find('[data-behavior~=add-comment] [data-btn~=bold]').execute_script('this.click()')

    expect(comment_box.value).to include('*Bold text*')
  end
end

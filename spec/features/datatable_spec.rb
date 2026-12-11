require 'rails_helper'

describe 'DataTable', :js do
  before { login_to_project_as_user }

  it 'restores a copied table with one set of controls' do
    create(:issue, node: current_project.issue_library)
    visit project_issues_path(current_project)
    expect(page).to have_css('[data-behavior~=datatable-wrapper]', count: 1)
    find('[data-behavior~=select-checkbox]', match: :first).click
    expect(page).to have_button('Delete')

    page.execute_script <<~JS
      const wrapper = document.querySelector('[data-behavior~=datatable-wrapper]')
      const copiedWrapper = wrapper.cloneNode(true)
      wrapper.replaceWith(copiedWrapper)
    JS

    expect(page).to have_css('[data-behavior~=datatable-wrapper]', count: 1)
    expect(page).to have_button('Columns', count: 1)
    expect(page).to have_no_css('[data-controller~=datatable] tr.selected')
    find('[data-behavior~=select-checkbox]', match: :first).click
    expect(page).to have_button('Delete')
  end
end

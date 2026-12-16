require 'rails_helper'

describe 'Edit locking multi-actor flow' do
  let(:project) { create(:project) }
  let(:issue) { create(:issue, node: project.issue_library) }
  let(:password) { 'spec-password' }

  before do
    Configuration.find_or_create_by(name: 'admin:password').update!(value: BCrypt::Password.create(password))
  end

  def sign_in_as(username)
    visit login_path
    fill_in 'Username', with: username
    fill_in 'Password', with: password
    click_button 'Log in'
  end

  it 'locks the record for a second editor, lets them bypass it, and releases the lock on save' do
    Capybara.using_session(:user_a) { sign_in_as('user-a@example.com') }
    Capybara.using_session(:user_b) { sign_in_as('user-b@example.com') }

    Capybara.using_session(:user_a) do
      visit edit_project_issue_path(project, issue)
      expect(page).to have_content('Edit issue')
    end

    Capybara.using_session(:user_b) do
      visit edit_project_issue_path(project, issue)
      expect(page).to have_content('currently being edited')
      expect(page).to have_content('user-a@example.com')

      click_link 'Go back'
      expect(page).not_to have_content('currently being edited')
    end

    Capybara.using_session(:user_b) do
      visit edit_project_issue_path(project, issue)
      click_link 'Edit anyway'
      expect(page).to have_content('Edit issue')
    end

    Capybara.using_session(:user_a) do
      find('.btn-states button[type="submit"]').click
      expect(page).to have_content('Issue updated.')
    end

    expect(EditingSession.for_record(issue)).to be_nil
  end

  it 'wires the Cancel link to release the lock' do
    Capybara.using_session(:user_a) do
      sign_in_as('user-a@example.com')
      visit edit_project_issue_path(project, issue)

      cancel_link = find_link('Cancel')
      expect(cancel_link['data-action'].split).to contain_exactly('local-auto-save#clear', 'record-locking#release')
      expect(cancel_link['data-controller']).to eq('record-locking')
      expect(cancel_link['data-record-locking-path-value']).to eq(project_issue_editing_session_path(project, issue))
    end
  end
end

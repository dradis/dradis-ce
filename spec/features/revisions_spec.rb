require 'rails_helper'

describe 'Revisions#show:' do
  describe 'when the record has 2 revisions' do
    let(:record) do
      with_versioning do
        create(:issue, node: current_project.issue_library, state: :draft)
      end
    end

    before do
      login_to_project_as_user

      with_versioning do
        record.update(state: :published, text: 'updated text')
      end

      # Saved in the same second, so the order can't rely on created_at alone
      record.versions.update_all(created_at: Time.current.change(usec: 0))

      visit project_issue_revisions_path(current_project, record)
    end

    it 'lists the revisions in the sidebar, newest first' do
      within '.secondary-sidebar ol' do
        expect(page).to have_selector('li', count: 2)
        expect(page.all('li').first).to have_content('Updated')
        expect(page.all('li').first).to have_content('Current version')
        expect(page).to have_css('[aria-current=page]', text: 'Updated')
        expect(page).to have_css("time[datetime='#{record.versions.first.created_at.utc.iso8601}']", count: 2)
      end
    end

    it 'shows the state change' do
      expect(page).to have_content('State:')
      expect(page).to have_css('del', text: 'Draft')
      expect(page).to have_css('ins', text: 'Published')
    end

    it 'steps between the revisions with the Newer and Older links' do
      within 'nav[aria-label=Versions]' do
        expect(page).to have_content('Version 2 of 2')
        expect(page).to have_no_link('Newer')
        click_link 'Older'
      end

      within 'nav[aria-label=Versions]' do
        expect(page).to have_content('Version 1 of 2')
        expect(page).to have_no_link('Older')
      end
      expect(page).to have_content('Created by')
    end
  end
end

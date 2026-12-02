require 'rails_helper'

describe 'Restoring project files' do
  before { login_to_project_as_user }

  context 'with v1 methodologies data' do
    before do
      visit project_upload_path(current_project)
    end

    it 'shows the inherited state when a package is selected', js: true do
      find('#uploader + .combobox').click
      find('.combobox-option', text: 'Dradis::Plugins::Projects::Upload::Package').click

      expect(page).to have_css('#state + .combobox.disabled', text: 'Imported from file')
    end

    it 'transforms methodologies into boards', js: true do
      find('.combobox', match: :first).click
      find('.combobox-option', text: 'Dradis::Plugins::Projects::Upload::Template').click
      attach_file \
        'file',
        Rails.root.join(
          'spec', 'fixtures', 'files', 'projects', 'with_v1_methodologies.xml'
        ),
        visible: false,
        disabled: false

      expect(page).to have_text('Processing V1 Methodologies...', wait: 120)
      expect(page).to have_text('Worker process completed', wait: 120)

      expect(current_project.boards.count).to eq 1
      expect(current_project.boards.first.name).to eq 'OWASPv4 Methodology'

      expect(current_project.boards.first.lists.map(&:name)).to eq ['Pending', 'Done']
    end
  end
end

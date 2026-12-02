require 'rails_helper'

describe 'Describe attachments' do
  it 'should require authenticated users' do
    node = create(:node)
    visit project_node_attachments_path(node.project, node)

    expect(current_path).to eq(login_path)
    expect(page).to have_content('Access denied.')
  end

  describe 'as authenticated user', :js do
    before do
      login_to_project_as_user
      @node = create(:node, project: current_project)
    end

    after do
      FileUtils.rm_rf(Attachment.pwd.join(@node.id.to_s))
    end

    it 'stores the file on disk' do
      visit project_node_path(current_project, @node)

      file_path = Rails.root.join('spec/fixtures/files/rails.png')
      attach_file('files[]', file_path, visible: false)
      wait_for_ajax
      expect(page).to have_content('rails.png')
      expect(File.exist?(Attachment.pwd.join(@node.id.to_s, 'rails.png'))).to be true
    end

    it 'inserts an image after streams replace the note editor and attachment box' do
      note = create(:note, node: @node)
      visit edit_project_node_note_path(current_project, @node, note)
      click_link 'Source'
      expect(page).to have_css('[data-behavior~=editor-field] [data-controller~=textile]')

      page.execute_script <<~JS
        const editor = document.querySelector('[data-controller~=textile]')
        const uploader = document.querySelector(editor.dataset.editorToolbarUploaderValue)
        uploader.id = 'attachment-box-stream-test'
        for (const element of [editor, uploader]) {
          const replacement = element.cloneNode(true)
          replacement.dataset.streamTest = ''
          Turbo.renderStreamMessage(
            `<turbo-stream action="replace" target="${element.id}"><template>${replacement.outerHTML}</template></turbo-stream>`
          )
        }
      JS

      expect(page).to have_css('[data-stream-test]', count: 2, visible: :all)
      expect(page).to have_css('[data-behavior~=textile-wrap]', count: 1, visible: :all)
      expect(page).to have_no_css('[data-behavior~=editor-field] [data-behavior~=editor-field]', visible: :all)
      editor = find_field('Note source input').ancestor('[data-behavior~=editor-field]')
      within(editor) do
        expect(page).to have_css('[data-behavior~=editor-toolbar]', count: 1, visible: :all)
        find(:file_field, visible: :all).set(Rails.root.join('spec/fixtures/files/rails.png'))
      end

      expect(page).to have_field('Note source input', with: %r{/projects/\d+/nodes/#{@node.id}/attachments/rails\.png!}, wait: 10)
      expect(page).to have_css('.files a.filename[title="rails.png"]', count: 1, visible: :all)
      # Wait for the preview to request the image before the file is removed
      expect(page).to have_css('img[src$="/rails.png"]', visible: :all, wait: 10) { |image| image['complete'] == 'true' }
    end

    it 'auto-renames the upload if an attachment with the same name already exists' do
      node_attachments = Attachment.pwd.join(@node.id.to_s)
      FileUtils.rm_rf(node_attachments)
      FileUtils.mkdir_p(node_attachments)

      FileUtils.cp(Rails.root.join('spec/fixtures/files/rails.png'), node_attachments.join('rails.png'))
      expect(Dir["#{node_attachments}/*"].count).to eq(1)

      visit project_node_path(current_project, @node)

      file_path = Rails.root.join('spec/fixtures/files/rails.png')
      attach_file('files[]', file_path, visible: false)
      wait_for_ajax
      expect(Dir["#{node_attachments}/*"].count).to eq(2)
    end

    it 'builds a URL encoded link for attachments' do
      FileUtils.mkdir_p(Attachment.pwd.join(@node.id.to_s))

      filenames = ['attachment with space.png', 'attachmentwith&.png', 'attachmentwith+.png']

      filenames.each do |filename|
        attachment = Attachment.pwd.join(@node.id.to_s, filename)
        FileUtils.cp(Rails.root.join('spec/fixtures/files/rails.png'), attachment)
      end

      visit project_node_path(current_project, @node)

      filenames.each do |filename|
        url_encoded_filename = ERB::Util.url_encode(filename)
        expect(page).to have_css("button[data-clipboard-text-value='!/projects/#{current_project.id}/nodes/#{@node.id}/attachments/#{url_encoded_filename}!']")
      end
    end

    describe 'viewing the attachment' do
      before do
        visit project_node_path(current_project, @node)

        file_path = Rails.root.join('spec/fixtures/files/rails.png')
        attach_file('files[]', file_path)
        click_button 'Start'

        expect(page).to have_content('rails.png')
      end

      it 'does not render the attachment in the wrong project', skip: !defined?(Dradis::Pro) do
        new_project = create(:project)
        new_project.permissions << Permission.new(component: Dradis::Pro.permission_component_name, user: @logged_in_as, name: 'read-update')
        new_project.save!

        visit project_node_attachment_path(new_project, @node, 'rails.png')
        expect(page).to have_text('Node not found')
      end
    end
  end
end

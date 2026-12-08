require 'rails_helper'

describe 'Quote Text', js: true do
  before do
    login_to_project_as_user
    allow_any_instance_of(Project).to receive(:reviewers).and_return(User.all)
  end

  let(:issue) do
    create(:issue,
      node: current_project.issue_library,
      state: :ready_for_review,
      text: "#[Title]#\nQuoted issue\n\n#[Description]#\nText to quote"
    )
  end

  # Select the paragraph and release the mouse, as a user does.
  def select_text(text)
    paragraph = find('[data-behavior~=content-textile] p', text: text)
    paragraph.execute_script(<<~JS)
      const range = document.createRange()
      range.selectNodeContents(this)
      window.getSelection().removeAllRanges()
      window.getSelection().addRange(range)
      this.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    JS
  end

  it 'quotes the selected text in the comment box on the Issue page' do
    visit project_issue_path(current_project, issue)
    # Wait for the comment editor and Quote Text to connect.
    expect(page).to have_css('[data-behavior~=add-comment] [data-behavior~=editor-toolbar]', visible: :all)
    expect(page).to have_css('[data-behavior~=selection-quote-button]', visible: :all)
    select_text('Text to quote')
    find('[data-behavior~=selection-quote-button]').click

    # The quote affix starts with a line break.
    comment_box = find('[data-behavior~=add-comment] textarea')
    expect(comment_box.value.lstrip).to start_with('bq. Text to quote')
  end

  it 'inserts bold syntax from the comment toolbar' do
    # Keep the toolbar visible during its fade-out when the textarea loses focus.
    page.visit project_issue_path(current_project, issue)
    expect(page).to have_css('[data-behavior~=add-comment] [data-behavior~=editor-toolbar]', visible: :all)

    comment_box = find('[data-behavior~=add-comment] textarea')
    comment_box.click
    find('[data-behavior~=add-comment] [data-btn~=bold]').click

    expect(comment_box.value).to include('*Bold text*')
  end

  it 'shows Quote Text on the issue body when the selection ends in a comment' do
    create(:comment, commentable: issue, content: 'Comment text')
    visit project_issue_path(current_project, issue)
    expect(page).to have_css('[data-behavior~=add-comment] [data-behavior~=editor-toolbar]', visible: :all)
    expect(page).to have_css('[data-behavior~=selection-quote-button]', visible: :all)
    expect(page).to have_no_css('[data-behavior~=liquid-spinner]:not(.d-none)')
    body = find('[data-behavior~=content-textile] p', text: 'Text to quote')
    comment = find('[data-behavior~=content-textile] p', text: 'Comment text')
    body.execute_script(<<~JS, comment)
      const range = document.createRange()
      range.setStart(this.firstChild, 0)
      range.setEnd(arguments[0].firstChild, arguments[0].firstChild.length)
      window.getSelection().removeAllRanges()
      window.getSelection().addRange(range)
      this.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    JS

    expect(body.find(:xpath, 'ancestor::div[contains(concat(" ", normalize-space(@data-behavior), " "), " content-textile ")]')).to have_css('[data-behavior~=selection-quote-button]:not(.d-none)', text: 'Quote Text')
  end

  it 'does not offer Quote Text on the QA issue page' do
    visit project_qa_issue_path(current_project, issue)
    expect(page).to have_css('[data-behavior~=inline-threads-container]')
    select_text('Text to quote')

    expect(page).to have_no_css('[data-behavior~=selection-quote-button]', visible: :all)
  end
end

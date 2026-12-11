require 'rails_helper'

RSpec.describe RevisionPresenter do
  let(:issue) { with_versioning { create(:issue) } }

  def presenter_for(revision)
    described_class.new(revision, ActionView::Base.empty)
  end

  describe '#author_name' do
    let(:revision) { issue.versions.first }

    it "uses the author's name" do
      user = create(:user)
      revision.update!(whodunnit: user.email)

      expect(presenter_for(revision).author_name).to eq(user.name)
    end

    it "falls back to the email when the author's user is gone" do
      revision.update!(whodunnit: 'gone@example.com')

      expect(presenter_for(revision).author_name).to eq('gone@example.com')
    end

    it 'shows System when there is no author' do
      revision.update!(whodunnit: nil)
      expect(presenter_for(revision).author_name).to eq('System')

      revision.update!(whodunnit: '')
      expect(presenter_for(revision).author_name).to eq('System')
    end
  end
end

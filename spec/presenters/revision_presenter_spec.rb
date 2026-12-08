require 'rails_helper'

RSpec.describe RevisionPresenter do
  let(:issue) { with_versioning { create(:issue) } }

  def presenter_for(revision)
    described_class.new(revision, ActionView::Base.empty)
  end

  describe '#action' do
    it 'names each event, telling a recovery apart from the first create' do
      with_versioning do
        issue.update!(text: 'updated text')
        issue.destroy!
        PaperTrail::Version.where(event: 'destroy', item_id: issue.id).last.reify.save!
      end

      actions = PaperTrail::Version.where(item_id: issue.id).order(:id).map do |revision|
        presenter_for(revision).action
      end
      expect(actions).to eq(%w[Created Updated Destroyed Recovered])
    end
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

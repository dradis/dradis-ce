require 'rails_helper'

describe Dradis::Plugins::Echo::Prompt do
  describe 'validations' do
    subject do
      create(:user).prompts.create!(
        title: 'Summarize', prompt: 'Summarize {{ issue.title }}', scope: 'issue', visibility: :user
      )
    end

    it { should validate_presence_of(:title) }
    it { should validate_presence_of(:prompt) }
  end

  describe '#render' do
    it 'rejects unsupported prompt scopes' do
      prompt = described_class.new(scope: 'unsupported')

      expect { prompt.render(record: nil) }.to raise_error(ArgumentError, /Unsupported prompt scope/)
    end

    it 'uses each record context without changing the saved template' do
      project = create(:project)
      first_issue = create(:issue, node: project.issue_library, text: "#[Title]#\nFirst")
      second_issue = create(:issue, node: project.issue_library, text: "#[Title]#\nSecond")
      template = '  {{ issue.title }} / {{ project.name }}  '
      prompt = create(:user).prompts.create!(
        title: 'Summarize', prompt: template, scope: 'issue', visibility: :user
      )

      expect(prompt.render(record: first_issue)).to eq("First / #{project.name}")
      expect(prompt.render(record: second_issue)).to eq("Second / #{project.name}")
      expect(prompt.reload.prompt).to eq(template)
    end
  end

  describe '.defaults_for' do
    it 'returns only the defaults for the requested scope' do
      expect(described_class.defaults_for(:issue).map(&:scope).uniq).to eq(['issue'])
    end

    it 'returns an empty array for an unknown scope' do
      expect(described_class.defaults_for(:nonexistent)).to eq([])
    end
  end
end

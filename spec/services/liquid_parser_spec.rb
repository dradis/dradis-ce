require 'rails_helper'

RSpec.describe LiquidParser do
  let!(:project) { create(:project) }
  let(:text) do
    %{
      #[Title]#
      Test Issue

      #[Description]#
      {% if issue.fields['Title'] == 'Test Issue' %}
        Value1
      {% else %}
        Value2
      {% endif %}
    }
  end
  let(:issue) { create(:issue, text: text, node: project.issue_library) }

  context 'passing a template' do
    it 'renders the template with record and project assigns and strips whitespace' do
      parser = described_class.new(
        project: project,
        record: issue,
        template: "  {{ issue.title }} / {{ project.name }}\n"
      )

      expect(parser.parse).to eq("Test Issue / #{project.name}")
    end

    it 'does not fall back to record content for an empty template' do
      parser = described_class.new(project: project, record: issue, template: '')

      expect(parser.parse).to eq('')
    end
  end

  context 'passing a :field parameter' do
    it 'parses the liquid in a given field' do
      expect(parser.parse).to eq('Value1')
      issue.set_field('Title', 'Another Title')
      expect(parser.parse).to eq('Value2')
    end

    def parser
      LiquidParser.new(field: 'Description', project: project, record: issue)
    end
  end

  context 'without passing a :field parameter' do
    it 'parses the liquid from the full content' do
      output = parser.parse
      expect(output).to include('Test Issue')
      expect(output).to_not include('Value2')
      issue.set_field('Title', 'Another Title')

      output = parser.parse
      expect(output).to include('Another Title')
      expect(output).to_not include('Value1')
    end

    def parser
      LiquidParser.new(project: project, record: issue)
    end
  end
end

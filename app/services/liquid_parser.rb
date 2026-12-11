class LiquidParser
  attr_accessor :field, :project, :record, :template

  def initialize(field: nil, project:, record:, template: nil)
    @field = field
    @project = project
    @record = record
    @template = template
  end

  def parse
    @output ||= HTML::Pipeline::Dradis::LiquidFilter.call(
      value,
      liquid_assigns: liquid_assigns
    ).strip
  end

  private

  def liquid_assigns
    project_assigns = LiquidCachedAssigns.new(project: project)

    project_assigns.merge(record_assigns)
  end

  def record_assigns
    record_class = record.class.to_s
    drop_class = "#{record_class}Drop".constantize

    { record_class.underscore => drop_class.new(record) }
  end

  def value
    if !template.nil?
      template
    elsif field
      record.fields[field]
    else
      record.content
    end
  end
end

module Dradis::Plugins::Echo
  module Prompt::Renderer
    def render(record:)
      assigns = LiquidCachedAssigns.new(project: record.project).merge!(record_assigns(record))
      HTML::Pipeline::Dradis::LiquidFilter.call(prompt, liquid_assigns: assigns)
    end

    private

    def record_assigns(record)
      case scope
      when 'issue'
        { 'issue' => IssueDrop.new(record) }
      else
        raise ArgumentError, "Unsupported prompt scope: #{scope}"
      end
    end
  end
end

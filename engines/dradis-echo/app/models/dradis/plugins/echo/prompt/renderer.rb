module Dradis::Plugins::Echo
  module Prompt::Renderer
    def render(record:)
      unless self.class::SCOPES.include?(scope&.to_sym)
        raise ArgumentError, "Unsupported prompt scope: #{scope}"
      end

      LiquidParser.new(project: record.project, record: record, template: prompt).parse
    end
  end
end

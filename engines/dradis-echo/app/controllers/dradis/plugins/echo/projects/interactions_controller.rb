module Dradis::Plugins::Echo
  class Projects::InteractionsController < AuthenticatedController
    include ProjectScoped
    include TurboConfigCheck
    layout false

    before_action :check_turbo_config, only: [:index]
    before_action :set_type
    before_action :set_prompt, only: [:preview]
    before_action :set_record

    def index
      @prompts = Prompt.find_or_seed_for(current_user, @type)
      @sessions = Session.for_record(@record).order(updated_at: :desc)
    end

    def preview
      @rendered_prompt = LiquidParser.new(project: @record.project, record: @record, template: @prompt.prompt).parse
    end

    private

    def record_params
      params.permit(:id, :type, :project_id, :record)
    end

    def set_prompt
      @prompt = current_user.prompts.for(@type).find(params[:id])
    end

    def set_record
      raise ActiveRecord::RecordNotFound if @type.blank?

      @record = current_project.send(@type.to_s.pluralize).find(record_params[:record])
    end

    def set_type
      allowed = Prompt::SCOPES.map(&:to_s)
      @type = allowed.include?(record_params[:type]) ? record_params[:type].to_sym : nil
    end
  end
end

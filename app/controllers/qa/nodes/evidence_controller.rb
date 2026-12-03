class QA::Nodes::EvidenceController < AuthenticatedController
  include EventPublisher
  include ProjectScoped
  include Publishable

  before_action :validate_state

  def multiple_update
    @node = current_project.nodes.find(params[:node_id])
    @evidence = @node.evidence.where(id: params[:ids])
    @evidence.update(state: @state)

    @evidence.each do |evidence|
      publish_event('evidence.state_change', evidence.to_event_payload)
    end

    redirect_to project_node_path(current_project, @node, tab: 'evidence-tab'), notice: 'State updated successfully.'
  end

  private

  def event_action_payload
    super.merge(action: 'state_change')
  end

  def evidence_params
    params.permit(:state)
  end

  def validate_state
    if Evidence.states.keys.include?(params[:state])
      @state = params[:state]
    else
      redirect_to project_node_path(current_project, params[:node_id], tab: 'evidence-tab'), alert: 'Something fishy is going on...'
    end
  end
end

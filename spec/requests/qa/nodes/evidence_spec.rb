require 'rails_helper'

describe 'Node evidence state updates' do
  before do
    login_to_project_as_user
    @subscription = ActiveSupport::Notifications.subscribe('evidence.state_change') do |event|
      events << event
    end
  end

  after do
    ActiveSupport::Notifications.unsubscribe(@subscription)
  end

  let(:events) { [] }
  let(:node) { create(:node, project: current_project) }
  let!(:evidence) { create(:evidence, issue: create(:issue, node: current_project.issue_library), node: node, state: :draft) }
  let!(:other_evidence) { create(:evidence, issue: create(:issue, node: current_project.issue_library), node: node, state: :draft) }

  it 'updates the selected evidence across issues and publishes one state change per record' do
    patch multiple_update_project_qa_node_evidence_index_path(current_project, node), params: {
      ids: [evidence.id, other_evidence.id], state: 'ready_for_review'
    }

    expect(response).to redirect_to(project_node_path(current_project, node, tab: 'evidence-tab'))
    expect(evidence.reload).to be_ready_for_review
    expect(other_evidence.reload).to be_ready_for_review
    expect(events.map { |event| event.payload[:id] }).to match_array([evidence.id, other_evidence.id])
    expect(events.map { |event| event.payload[:action] }).to eq(['state_change', 'state_change'])
  end

  it 'ignores evidence that belongs to another node' do
    foreign_evidence = create(:evidence, node: create(:node, project: current_project), state: :draft)

    patch multiple_update_project_qa_node_evidence_index_path(current_project, node), params: {
      ids: [foreign_evidence.id], state: 'ready_for_review'
    }

    expect(foreign_evidence.reload).to be_draft
    expect(events).to be_empty
  end

  it 'rejects an invalid state' do
    patch multiple_update_project_qa_node_evidence_index_path(current_project, node), params: {
      ids: [evidence.id], state: 'unknown'
    }

    expect(response).to redirect_to(project_node_path(current_project, node, tab: 'evidence-tab'))
    expect(evidence.reload).to be_draft
    expect(events).to be_empty
  end

  it 'does not publish when the user is not a reviewer' do
    allow_any_instance_of(Project).to receive(:reviewers).and_return(User.where(id: create(:user).id))

    patch multiple_update_project_qa_node_evidence_index_path(current_project, node), params: {
      ids: [evidence.id], state: 'published'
    }

    expect(evidence.reload).to be_draft
    expect(events).to be_empty
  end
end

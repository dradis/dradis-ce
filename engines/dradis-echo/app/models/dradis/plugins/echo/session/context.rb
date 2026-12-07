module Dradis::Plugins::Echo
  module Session::Context
    extend ActiveSupport::Concern

    included do
      store :trigger, coder: JSON

      before_create :snapshot_initial_input
    end

    # The persisted prefix is replayed once per request. Only completed turns
    # follow it: streaming and failed messages may have nil or partial content.
    def to_provider_messages
      context = []
      context << { role: 'system', content: instructions_snapshot } if instructions_snapshot.present?
      context << { role: 'user', content: initial_input } if initial_input.present?
      context + messages.where(status: :complete).order(:created_at, :id).map do |message|
        { role: message.role, content: message.content }
      end
    end

    private

    # Capture the record independently of what the chosen Prompt happens to use.
    # Explicit input is already assembled by the caller; existing sessions are
    # never backfilled with a newer version of their record.
    def snapshot_initial_input
      return unless initial_input.nil? && record

      record_context = {
        type: self.class.record_type_for(record), id: record.id,
        project_id: record.project.id, title: record.title, content: record.content
      }
      self.initial_input = "Record context:\n#{JSON.pretty_generate(record_context)}"
    end
  end
end

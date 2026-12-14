module EventPublisher
  # Fires an event using ActiveSupport::Notifications and passes the payload,
  # action, user, and occurrence metadata as the event payloads.
  # Retain event_id and occurred_at when replaying an occurrence; a call without
  # them publishes a new occurrence. Delivery retries should reuse this payload.
  #
  # name: String. Name of the event
  # payload: Hash. Payload to publish along with the event
  #
  # Returns nil
  def publish_event(name, payload)
    ActiveSupport::Notifications.instrument(name, event_payload(payload))
  end

  def event_action_payload
    {
      action: action_name,
      user: {
        id: current_user.id,
        email: current_user.email,
        name: current_user.name
      }
    }
  end

  private

  def event_payload(payload)
    occurrence = {
      event_id: payload[:event_id].presence || SecureRandom.uuid,
      occurred_at: payload[:occurred_at].presence || Time.current.utc.iso8601(6)
    }

    payload.merge(event_action_payload, occurrence)
  end
end

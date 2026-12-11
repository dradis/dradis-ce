require 'rails_helper'

describe EventPublisher do
  let(:publisher) { Struct.new(:action_name, :current_user).new('update', user).extend(described_class) }
  let(:user) { build_stubbed(:user) }
  let(:events) { [] }

  before do
    @subscriber = ActiveSupport::Notifications.subscribe('publisher_test.updated') do |event|
      events << event.payload
    end
  end

  after { ActiveSupport::Notifications.unsubscribe(@subscriber) }

  it 'assigns distinct occurrence IDs with UTC timestamps without changing the input' do
    payload = { id: 42, class: 'Issue' }.freeze
    time = Time.iso8601('2026-12-07T10:11:12.123456+08:00')
    allow(Time).to receive(:current).and_return(time)
    allow(SecureRandom).to receive(:uuid).and_return('event-1', 'event-2')

    2.times { publisher.publish_event('publisher_test.updated', payload) }

    expect(events.map { |event| event[:event_id] }).to eq(%w(event-1 event-2))
    events.each do |event|
      expect(event).to include(
        id: 42, class: 'Issue', occurred_at: '2026-12-07T02:11:12.123456Z',
        action: 'update', user: { id: user.id, email: user.email, name: user.name }
      )
    end
  end

  it 'preserves occurrence identity and time when the published payload is replayed' do
    publisher.publish_event('publisher_test.updated', id: 42, class: 'Issue')
    original = events.first.deep_dup

    publisher.publish_event('publisher_test.updated', original)

    expect(events.last).to eq(original)
  end
end

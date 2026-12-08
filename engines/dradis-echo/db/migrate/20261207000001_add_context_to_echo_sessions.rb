class AddContextToEchoSessions < ActiveRecord::Migration[8.0]
  def change
    add_column :dradis_plugins_echo_sessions, :instructions_snapshot, :text
    # JSON escaping and context metadata can exceed the record's TEXT capacity.
    add_column :dradis_plugins_echo_sessions, :initial_input, :text, limit: 16.megabytes - 1
    add_column :dradis_plugins_echo_sessions, :trigger, :text
  end
end

require 'rails_helper'

describe Dradis::CE::Authentication, if: Dradis.edition == :ce do
  it 'installs Warden once' do
    managers = Rails.application.middleware.select { |middleware| middleware.klass == Warden::Manager }
    expect(managers.size).to eq(1)
  end

  it 'uses the edition default unless an integration selects a browser strategy chain' do
    expect(AuthenticationStrategies.strategies).to eq([:shared_password_form])

    AuthenticationStrategies.strategies = [:first, :second]
    expect(AuthenticationStrategies.strategies).to eq([:first, :second])
  ensure
    AuthenticationStrategies.strategies = nil
  end
end

require 'rails_helper'

describe Dradis::CE::Strategies::SharedPassword do
  let(:password) { 'shared-password' }
  let(:user) { build_stubbed(:user) }

  before do
    allow(Configuration).to receive(:shared_password).and_return(BCrypt::Password.create(password))
    allow(User).to receive(:find_or_create_by).with(email: user.email).and_return(user)
  end

  def strategy(type, params: {}, password: nil)
    env = Rack::MockRequest.env_for('/session', method: 'POST', params: params)
    if password
      env['HTTP_AUTHORIZATION'] = ActionController::HttpAuthentication::Basic.encode_credentials(user.email, password)
    end
    described_class.const_get(type).new(env)
  end

  it 'authenticates Form using params even when Basic credentials are wrong' do
    form = strategy(:Form, params: { login: user.email, password: password }, password: 'wrong')
    form.authenticate!
    expect(form.user).to eq(user)
  end

  it 'does not let Basic credentials satisfy Form' do
    expect(strategy(:Form, password: password)).not_to be_valid
  end

  it 'authenticates Basic using the header even when form credentials are wrong' do
    basic = strategy(:Basic, params: { login: 'someone-else', password: 'wrong' }, password: password)
    basic.authenticate!
    expect(basic.user).to eq(user)
  end

  it 'does not let form credentials satisfy Basic' do
    expect(strategy(:Basic, params: { login: user.email, password: password })).not_to be_valid
  end

  [nil, '', 'improvable_dradis'].each do |hash|
    it "fails cleanly with an invalid shared password hash (#{hash.inspect})" do
      allow(Configuration).to receive(:shared_password).and_return(hash)
      basic = strategy(:Basic, password: password)
      basic.authenticate!
      expect(basic.result).to eq(:failure)
      expect(User).not_to have_received(:find_or_create_by)
    end
  end
end

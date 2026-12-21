require 'rails_helper'

describe 'CE API authentication', type: :request, if: Dradis.edition == :ce do
  let(:password) { 'shared-password' }
  let(:browser_user) { create(:user) }
  let(:api_user) { create(:user) }

  before do
    create(:configuration, name: 'admin:password', value: BCrypt::Password.create(password))
    create(:configuration, name: 'admin:usage_sharing', value: '1')
    Project.new.issue_library
  end

  def basic_header(password)
    { 'HTTP_AUTHORIZATION' => ActionController::HttpAuthentication::Basic.encode_credentials(api_user.email, password) }
  end

  def browser_login
    post session_path, params: { login: browser_user.email, password: password }
    expect(response).to have_http_status(:redirect)
    expect(request.env['warden'].user).to eq(browser_user)
  end

  def expect_authentication_failure(status)
    expect(response).to have_http_status(status)
    expect(response.body).to eq('{"message":"Requires authentication"}')
    expect(response.headers['Content-Type']).to eq('application/json')
    expect(response.headers['WWW-Authenticate']).to eq('Basic realm="API"')
    expect(response.headers['Set-Cookie']).to be_nil
  end

  it 'identifies browser and stateless API logins in authentication callbacks' do
    # Register the observer on a copy so it only runs for this example.
    allow(Warden::Manager).to receive(:_after_set_user).and_return(Warden::Manager._after_set_user.dup)
    channels = []
    Warden::Manager.after_authentication do |_user, _warden, options|
      channels << options[:channel]
    end

    browser_login
    get '/api/issues', headers: basic_header(password)

    expect(channels).to eq([:browser, :api])
  end

  it 'rejects cookie and form credentials without logging the browser out' do
    browser_login
    get '/api/issues', params: { login: api_user.email, password: password }
    expect_authentication_failure(:unauthorized)

    get projects_path
    expect(request.env['warden'].user).to eq(browser_user)
  end

  it 'returns 401 for an unsupported authorization scheme' do
    get '/api/issues', headers: { 'HTTP_AUTHORIZATION' => 'Bearer unsupported' }
    expect_authentication_failure(:unauthorized)
  end

  it 'returns 403 for wrong Basic credentials even with a browser cookie and valid params' do
    browser_login
    get '/api/issues', params: { login: api_user.email, password: password }, headers: basic_header('wrong')
    expect_authentication_failure(:forbidden)
  end

  it 'uses the Basic identity without replacing or refreshing the browser session' do
    browser_login
    last_request_at = request.env['warden'].session['last_request_at']

    Timecop.freeze(1.minute.from_now) do
      get '/api/issues', headers: basic_header(password)
      expect(response).to have_http_status(:ok)
      expect(request.env['warden'].user).to eq(api_user)
      expect(request.session['warden.user.default.key']).to eq(browser_user.id)
      expect(request.session['warden.user.default.session']['last_request_at']).to eq(last_request_at)
      expect(response.headers['Set-Cookie']).to be_nil
    end
  end

  it 'accepts Basic credentials despite an expired browser session' do
    browser_login
    Timecop.freeze(1.hour.from_now) do
      get '/api/issues', headers: basic_header(password)
      expect(response).to have_http_status(:ok)
      expect(request.env['warden'].user).to eq(api_user)
    end
  end

  it 'does not persist Basic authentication into subsequent requests' do
    get '/api/issues', headers: basic_header(password)
    expect(response).to have_http_status(:ok)
    expect(response.headers['Set-Cookie']).to be_nil

    get '/api/issues'
    expect_authentication_failure(:unauthorized)
  end
end

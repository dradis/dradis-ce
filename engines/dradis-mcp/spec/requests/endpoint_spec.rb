require 'rails_helper'

RSpec.describe 'MCP endpoint', type: :request do
  include Warden::Test::Helpers

  let(:engine) { Dradis::Plugins::MCP::Engine }
  let(:password) { 'mcp-test-password' }
  let(:headers) do
    {
      'ACCEPT' => 'application/json, text/event-stream',
      'CONTENT_TYPE' => 'application/json',
      'HTTP_AUTHORIZATION' => ActionController::HttpAuthentication::Basic.encode_credentials('mcp@example.test', password)
    }
  end

  before do
    Configuration.find_or_initialize_by(name: 'admin:password').update!(value: BCrypt::Password.create(password))
    allow(engine).to receive(:enabled?).and_return(true)
    Rails.application.reload_routes!
    host! 'localhost'
  end

  after do
    Warden.test_reset!
    allow(engine).to receive(:enabled?).and_call_original
    Rails.application.reload_routes!
  end

  def rpc(method, params = {}, request_headers: headers)
    post '/api/mcp', params: { jsonrpc: '2.0', id: 1, method: method, params: params }.to_json, headers: request_headers
    JSON.parse(response.body)
  end

  def call_tool(name, arguments = {})
    rpc('tools/call', { name: name, arguments: arguments })
  end

  it 'requires Basic credentials on every request even with a browser login' do
    login_as(create(:user))
    rpc('tools/list', request_headers: headers.except('HTTP_AUTHORIZATION'))

    expect(response).to have_http_status(:unauthorized)
    expect(response.headers['WWW-Authenticate']).to eq('Basic realm="Dradis MCP"')
    expect(response.headers['Location']).to be_nil
    expect(response.headers['Set-Cookie']).to be_nil

    expect(rpc('tools/list').dig('result', 'tools').map { |tool| tool['name'] }).to contain_exactly(
      'dradis_list_projects', 'dradis_search_project', 'dradis_get_issue'
    )
    expect(response.headers['Set-Cookie']).to be_nil

    rpc('tools/list', request_headers: headers.except('HTTP_AUTHORIZATION'))
    expect(response).to have_http_status(:unauthorized)
  end

  it 'ignores an expired browser session without changing its identity or activity' do
    browser_user = create(:user)
    create(:configuration, name: 'admin:usage_sharing', value: '1')
    Project.new.issue_library
    post session_path, params: { login: browser_user.email, password: password }
    expect(request.env['warden'].user).to eq(browser_user)
    last_request_at = request.env['warden'].session['last_request_at']

    Timecop.freeze(1.hour.from_now) do
      rpc('tools/list')
      expect(response).to have_http_status(:ok)
      expect(request.env['warden'].user.email).to eq('mcp@example.test')
      expect(request.session['warden.user.default.key']).to eq(browser_user.id)
      expect(request.session['warden.user.default.session']['last_request_at']).to eq(last_request_at)
      expect(response.headers['Set-Cookie']).to be_nil
    end
  end

  it 'rejects incorrect passwords without creating a user' do
    login_as(create(:user))
    headers['HTTP_AUTHORIZATION'] = ActionController::HttpAuthentication::Basic.encode_credentials('new@example.test', 'wrong')
    expect { rpc('tools/list') }.not_to change(User, :count)
    expect(response).to have_http_status(:unauthorized)
  end

  it 'rejects an unset or uninitialized shared password cleanly' do
    Configuration.find_by!(name: 'admin:password').destroy!
    rpc('tools/list')
    expect(response).to have_http_status(:unauthorized)
    Configuration.find_by!(name: 'admin:password').update!(value: 'improvable_dradis')
    rpc('tools/list')
    expect(response).to have_http_status(:unauthorized)
  end

  it 'reads the single CE project regardless of the supplied project ID' do
    issue = create(:issue)

    result = call_tool('dradis_search_project', { project_id: 999 }).fetch('result')
    data = JSON.parse(result.fetch('content').first.fetch('text'))
    expect(data['issues'].map { |item| item['id'] }).to include(issue.id)

    result = call_tool('dradis_get_issue', { project_id: 999, issue_id: issue.id }).fetch('result')
    data = JSON.parse(result.fetch('content').first.fetch('text'))
    expect(data['id']).to eq(issue.id)
  end

  it 'reads issue fields and evidence with the shared password despite CE Ability rules' do
    issue = create(:issue)
    item = create(:evidence, issue: issue)
    expect(Ability.new(create(:user)).can?(:read, issue)).to be(false)

    result = call_tool('dradis_get_issue', { project_id: Project.all.first.id, issue_id: issue.id }).fetch('result')
    expect(result['isError']).to be(false)
    data = JSON.parse(result.fetch('content').first.fetch('text'))
    expect(data).to eq(
      'id' => issue.id,
      'fields' => issue.fields,
      'evidence' => [
        { 'id' => item.id, 'fields' => item.fields, 'node' => { 'id' => item.node.id, 'name' => item.node.label } }
      ],
      'pagination' => { 'page' => 1, 'per_page' => 25, 'total_count' => 1, 'total_pages' => 1 }
    )
  end

  it 'renders project lists including an empty page with pagination' do
    result = call_tool('dradis_list_projects').fetch('result')
    expect(JSON.parse(result.fetch('content').first.fetch('text'))).to eq(
      'projects' => [{ 'id' => 1, 'name' => 'Dradis Project' }],
      'pagination' => { 'page' => 1, 'per_page' => 25, 'total_count' => 1, 'total_pages' => 1 }
    )

    result = call_tool('dradis_list_projects', { page: 2 }).fetch('result')
    expect(JSON.parse(result.fetch('content').first.fetch('text'))).to eq(
      'projects' => [],
      'pagination' => { 'page' => 2, 'per_page' => 25, 'total_count' => 1, 'total_pages' => 1 }
    )
  end

  it 'keeps search ordering stable across pages with equal timestamps' do
    issues = create_list(:issue, 2, updated_at: Time.current.change(usec: 0))
    pages = [1, 2].map do |page|
      result = call_tool('dradis_search_project', { project_id: 1, page: page, per_page: 1 }).fetch('result')
      JSON.parse(result.fetch('content').first.fetch('text'))
    end
    expect(pages.map { |page| page['issues'].first['id'] }).to eq(issues.map(&:id).sort)
    expect(pages.last['pagination']).to eq('page' => 2, 'per_page' => 1, 'total_count' => 2, 'total_pages' => 2)
    expect(call_tool('dradis_search_project', { project_id: 1, per_page: 101 }).dig('result', 'isError')).to be(true)
  end

  it 'preserves SDK HTTP errors and rejects untrusted hosts and origins' do
    rpc('tools/list', request_headers: headers.merge('HTTP_ORIGIN' => 'https://untrusted.example'))
    expect(response).to have_http_status(:forbidden)

    host! 'untrusted.example'
    rpc('tools/list')
    expect(response).to have_http_status(:forbidden)

    host! 'localhost'
    post '/api/mcp', params: '{', headers: headers
    expect(response).to have_http_status(:bad_request)
    expect(JSON.parse(response.body).dig('error', 'code')).to eq(-32700)

    get '/api/mcp', headers: headers
    expect(response).to have_http_status(:method_not_allowed)
  end

  it 'uses addon hosts independently of mailer settings and retains SDK origin checks' do
    allow(ActionMailer::Base).to receive(:default_url_options).and_return(host: 'mailer.example')
    Configuration.create!(name: "#{engine.settings.namespace}:allowed_hosts", value: ' dradis.example, second.example:3000, ')

    host! 'mailer.example'
    rpc('tools/list')
    expect(response).to have_http_status(:forbidden)

    ['dradis.example', 'second.example:3000', 'localhost', '127.0.0.1'].each do |host|
      host! host
      rpc('tools/list', request_headers: headers.merge('HTTP_ORIGIN' => "http://#{host}"))
      expect(response).to have_http_status(:ok)
    end

    host! 'localhost'
    rpc('tools/list', request_headers: headers.merge('HTTP_HOST' => '[::1]', 'HTTP_ORIGIN' => 'http://[::1]'))
    expect(response).to have_http_status(:ok)

    host! 'dradis.example'
    rpc('tools/list', request_headers: headers.merge('HTTP_ORIGIN' => 'http://second.example:3000'))
    expect(response).to have_http_status(:forbidden)
  end

  it 'removes the endpoint when the integration is disabled' do
    allow(engine).to receive(:enabled?).and_return(false)
    Rails.application.reload_routes!
    expect { Rails.application.routes.recognize_path('/api/mcp', method: :post) }.to raise_error(ActionController::RoutingError)
  end
end

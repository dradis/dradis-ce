require 'rails_helper'

Dir[Dradis::Plugins::Echo::Engine.root.join('spec/factories/*.rb')].sort.each { |f| require f }

describe 'Provider standing instructions' do
  let(:messages) do
    [{ role: 'system', content: 'Be precise.' }, { role: 'user', content: 'Review this finding.' }]
  end

  it 'sends Anthropic instructions in the top-level system field' do
    body = build(:anthropic_provider).send(:build_body, messages: messages, model: 'test')
    expect(body[:system]).to eq('Be precise.')
    expect(body[:messages]).to eq([messages.last])
  end

  it 'sends Gemini instructions in systemInstruction' do
    body = build(:gemini_provider).send(:build_body, messages: messages, model: 'test')
    expect(body[:systemInstruction]).to eq(parts: [{ text: 'Be precise.' }])
    expect(body[:contents]).to eq([{ role: 'user', parts: [{ text: 'Review this finding.' }] }])
  end

  it 'retains OpenAI system messages in order' do
    body = build(:open_ai_provider).send(:build_body, messages: messages, model: 'test')
    expect(body[:messages]).to eq(messages)
  end

  it 'passes Ollama system messages through to chat' do
    provider = build(:provider)
    client = instance_double(::Ollama::Controllers::Client)
    allow(provider).to receive(:client).and_return(client)
    expect(client).to receive(:chat).with(hash_including(messages: messages))
    provider.generate(messages: messages)
  end

  it 'translates Ollama transport errors for ReplyJob failure handling' do
    provider = build(:provider)
    client = instance_double(::Ollama::Controllers::Client)
    allow(provider).to receive(:client).and_return(client)
    allow(client).to receive(:chat).and_raise(Faraday::ConnectionFailed, 'unreachable')
    expect { provider.generate(messages: messages) }.to raise_error(Dradis::Plugins::Echo::Provider::HttpStreaming::Error)
  end

  it 'translates streamed Ollama errors for ReplyJob failure handling' do
    provider = build(:provider)
    client = instance_double(::Ollama::Controllers::Client)
    allow(provider).to receive(:client).and_return(client)
    allow(client).to receive(:chat).and_yield({ 'error' => 'model missing' }, nil)
    expect { provider.generate(messages: messages) }.to raise_error(Dradis::Plugins::Echo::Provider::HttpStreaming::Error)
  end
end

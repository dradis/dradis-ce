module Dradis::Plugins::Echo
  class Provider::Ollama < Provider
    DEFAULT_ADDRESS = 'http://localhost:11434'.freeze
    DEFAULT_MODEL = 'qwen2.5:14b'.freeze

    def requires_api_key?
      false
    end

    def generate(messages:, model: nil, &block)
      resolved_model = model.presence || self.model
      buffer = block_given? ? nil : +''

      client.chat({ model: resolved_model, messages: messages }) do |event, _raw|
        raise Provider::HttpStreaming::Error, event['error'] if event['error'].present?
        next if event['done']

        chunk = event.dig('message', 'content').to_s
        next if chunk.empty?

        chunk = chunk.sub('<think>', '{thinking}').sub('</think>', '{/thinking}')

        if block_given?
          yield chunk
        else
          buffer << chunk
        end
      end

      buffer
    rescue Faraday::Error, ::Ollama::Errors::RequestError, *Provider::HttpStreaming::NETWORK_ERRORS => e
      raise Provider::HttpStreaming::Error, e.message
    end

    private

    def client
      @client ||= ::Ollama.new(
        credentials: { address: address },
        options: { server_sent_events: true }
      )
    end
  end
end

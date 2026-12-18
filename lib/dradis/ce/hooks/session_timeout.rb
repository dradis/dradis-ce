module Dradis::CE
  module Hooks
    module SessionTimeout
      def self.call(user, warden, options)
        return if !user || options[:store] == false

        session = warden.session(options[:scope])
        last_request_at = session['last_request_at']

        case last_request_at
        when Integer
          last_request_at = Time.at(last_request_at).utc
        when String
          last_request_at = Time.parse(last_request_at)
        end

        if last_request_at && last_request_at <= timeout.minutes.ago
          warden.raw_session.inspect
          warden.logout
          throw :warden, message: 'Session timed out!'
        end

        session['last_request_at'] = Time.now.utc.to_i
      end

      def self.timeout
        # The configuration table may not exist during initial setup.
        @timeout ||= ::Configuration.table_exists? ? ::Configuration.session_timeout : 15
      end
      private_class_method :timeout
    end
  end
end

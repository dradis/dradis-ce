module Dradis::CE::Strategies::SharedPassword
  class Basic < Base
    def valid?
      auth.provided? && auth.basic? && auth.credentials
    end

    private

    def auth
      @auth ||= Rack::Auth::Basic::Request.new(env)
    end

    def password
      auth.credentials.last
    end

    def username
      auth.credentials.first
    end
  end
end

Warden::Strategies.add(:shared_password_basic, Dradis::CE::Strategies::SharedPassword::Basic)

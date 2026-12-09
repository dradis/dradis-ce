module Dradis
  module CE
    module Strategies
      class SharedPassword < ::Warden::Strategies::Base
        def authenticate!
          username = params.fetch('login', nil)
          password = params.fetch('password', nil)

          if !(username.blank? || password.nil? || ::BCrypt::Password.new(::Configuration.shared_password) != password)
            user = User.find_or_create_by(email: username)
            success!(user)
          else
            fail 'Invalid credentials.'
          end
        end

        def valid?
          params['login'] || params['password']
        end
      end
    end
  end
end

Warden::Strategies.add(:shared_password, Dradis::CE::Strategies::SharedPassword)

module Dradis
  module CE
    module Strategies
      module SharedPassword
        class Base < ::Warden::Strategies::Base
          def authenticate!
            if username.present? && !password.nil? && ::BCrypt::Password.new(::Configuration.shared_password) == password
              success!(User.find_or_create_by(email: username))
            else
              fail 'Invalid credentials.'
            end
          rescue BCrypt::Errors::InvalidHash
            fail 'Invalid credentials.'
          end
        end
      end
    end
  end
end

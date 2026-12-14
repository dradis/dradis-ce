module Dradis::CE::Strategies::SharedPassword
  class Form < Base
    def valid?
      params['login'] || params['password']
    end

    private

    def password
      params['password']
    end

    def username
      params['login']
    end
  end
end

Warden::Strategies.add(:shared_password_form, Dradis::CE::Strategies::SharedPassword::Form)

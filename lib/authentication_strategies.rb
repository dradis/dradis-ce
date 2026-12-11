class AuthenticationStrategies
  @@strategies = [:shared_password_form]

  class << self
    attr_accessor :strategies
  end
end

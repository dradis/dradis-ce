class AuthenticationStrategies
  class << self
    attr_writer :strategies

    def strategies
      @strategies || [Dradis.authentication.default_strategy]
    end
  end
end

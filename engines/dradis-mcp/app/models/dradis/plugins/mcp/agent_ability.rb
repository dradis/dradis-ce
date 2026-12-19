module Dradis::Plugins::MCP
  # Which tools an MCP client may call. Kept apart from ::Ability so tool
  # rules never reach browser users. Rows are narrowed by the tools themselves.
  class AgentAbility
    include CanCan::Ability

    def initialize(credential)
      defined?(Dradis::Pro) ? rules_pro(credential) : rules_ce(credential)
    end

    private

    def rules_ce(_credential)
      can :call, Tools::Base
    end

    def rules_pro(credential)
    end
  end
end

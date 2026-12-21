module Dradis::CE
  class Authentication
    class << self
      def configure
        register_strategies
        configure_session
        configure_middleware
        register_hooks
      end

      def default_strategy
        :shared_password_form
      end

      private

      def configure_middleware
        Rails.configuration.middleware.use Warden::Manager do |manager|
          manager.default_strategies default_strategy
          manager.scope_defaults manager.default_scope, channel: :browser
          manager.failure_app = ->(env) { SessionsController.action(:failure).call(env) }
        end
      end

      def configure_session
        Warden::Manager.serialize_into_session { |user| user.id }
        Warden::Manager.serialize_from_session(&method(:find_user))
      end

      def find_user(id)
        User.find_by_id(id)
      end

      def register_hooks
        Warden::Manager.after_set_user(&Hooks::SessionTimeout.method(:call))
      end

      def register_strategies
        Warden::Strategies.add(:shared_password_basic, Strategies::SharedPassword::Basic)
        Warden::Strategies.add(:shared_password_form, Strategies::SharedPassword::Form)
      end
    end
  end
end

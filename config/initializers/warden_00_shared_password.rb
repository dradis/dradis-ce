# https://github.com/hassox/warden/wiki/Examples
# https://github.com/hassox/rails_warden
# http://team.skroutz.gr/posts/skroutz-warden/
# http://railscasts.com/episodes/305-authentication-with-warden

Warden::Manager.serialize_into_session do |user|
  user.id
end

Warden::Manager.serialize_from_session do |id|
  User.find_by_id(id)
end

Rails.configuration.middleware.use Warden::Manager do |manager|
  manager.default_strategies :shared_password_form
  manager.failure_app = ->(env) { SessionsController.action(:failure).call(env) }
end

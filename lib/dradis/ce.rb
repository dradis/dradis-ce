require_relative 'ce/version'

module Dradis
  module CE
    def self.version
      VERSION::STRING
    end
  end

  def self.authentication
    CE::Authentication
  end

  def self.edition
    :ce
  end
end

require 'html/ignore_liquid_in_textile_block_codes'
require 'html/liquid_safe_sanitizer'
require 'html/no_inline_code_textile_formatter'

require 'html/pipeline/dradis/code_highlight_filter'
require 'html/pipeline/dradis/fieldable_filter'
require 'html/pipeline/dradis/liquid_filter'
require 'html/pipeline/dradis/mentions_filter'
require 'html/pipeline/dradis/textile_filter'
require 'html/pipeline/dradis/sanitize'

require 'authentication_strategies'

require_relative 'ce/strategies/shared_password/base'
require_relative 'ce/strategies/shared_password/basic'
require_relative 'ce/strategies/shared_password/form'

require_relative 'ce/hooks/session_timeout'
require_relative 'ce/authentication'

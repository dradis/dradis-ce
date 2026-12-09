Gem::Specification.new do |spec|
  spec.name = 'dradis-mcp'
  spec.version = '0.1.0'
  spec.summary = 'Read-only MCP tools for Dradis'
  spec.authors = ['Dradis Framework']
  spec.license = 'GPL-2.0'
  spec.files = Dir['{app,config,lib}/**/*', 'README.md']

  spec.add_dependency 'dradis-plugins', '~> 5.5'
  spec.add_dependency 'mcp', '~> 1.13.1'
end

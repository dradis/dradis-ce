json.projects projects do |project|
  json.extract! project, :id, :name
end
json.pagination do
  json.partial! 'dradis/plugins/mcp/tools/pagination', records: projects
end

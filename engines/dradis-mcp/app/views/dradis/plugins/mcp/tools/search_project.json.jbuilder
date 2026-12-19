json.issues issues do |issue|
  json.extract! issue, :id, :title
end
json.pagination do
  json.partial! 'dradis/plugins/mcp/tools/pagination', records: issues
end

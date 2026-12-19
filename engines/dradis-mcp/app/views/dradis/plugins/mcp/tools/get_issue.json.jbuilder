json.extract! issue, :id, :fields
json.evidence evidence do |item|
  json.extract! item, :id, :fields
  json.node do
    json.id item.node.id
    json.name item.node.label
  end
end
json.pagination do
  json.partial! 'dradis/plugins/mcp/tools/pagination', records: evidence
end

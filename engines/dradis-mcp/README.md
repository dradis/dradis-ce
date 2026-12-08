# Dradis MCP

Optional CE addon exposing three read-only tools through stateless Streamable HTTP at `/api/mcp`:

- `dradis_list_projects`: accessible project IDs and names (one actual project in CE).
- `dradis_search_project`: issue IDs and titles; requires `project_id`. Optional `query` uses the existing case-insensitive Dradis search, including its wildcard semantics. Omit it to list all issues. Results sort by most recently updated, then ID.
- `dradis_get_issue`: parsed issue fields and evidence with node IDs and names; requires `project_id` and `issue_id`. Evidence sorts by ID.

All tools accept `page` (default 1) and `per_page` (default 25, maximum 100). JSON data is returned in the MCP text content, with `pagination` containing `page`, `per_page`, `total_count`, and `total_pages`. Missing issue IDs and invalid arguments produce MCP tool errors. As with the CE REST API, every project ID addresses the single CE project. There are no write tools, resources, prompts, or subscription streams.

## Enable

The addon is disabled by default. After `bundle install`, run `bin/rails console` in the application's environment:

```ruby
Dradis::Plugins::MCP::Engine.enable!
```

Restart the web application after changing settings from a separate console. To disable it, call `Dradis::Plugins::MCP::Engine.disable!` and restart. Within a running application process, `Rails.application.reload_routes!` applies either change without restarting, following the other addons' route behavior.

Host/Origin validation stays enabled. The SDK accepts loopback hosts (`localhost`, `127.0.0.1`, and `::1`) by default. For deployed instances, configure the addon's `allowed_hosts` setting with comma-separated public hostnames, optionally including ports, without a scheme or path:

```ruby
Dradis::Plugins::MCP::Engine.settings.update_settings(allowed_hosts: 'dradis.example.com, dradis.internal:3000')
```

An empty setting retains only the SDK loopback defaults. Mailer settings do not affect MCP access. An Origin header, when supplied, must match the request origin, even when another hostname is allowed. Remote clients should use HTTPS.

Tool input schemas live in the tool classes; JSON output is rendered by the engine's Jbuilder views under `app/views/dradis/plugins/mcp/tools`. CE project lookup retains the existing single-project behavior.

## Connect

Use an MCP client supporting Streamable HTTP and HTTP Basic authentication. Configure the endpoint as `https://your-dradis-host/api/mcp`, the username as your email, and the password as the instance's shared password. Clients supporting only custom headers can send `Authorization: Basic <base64(email:shared-password)>` on every request.

Browser login cookies do not authenticate MCP requests; MCP does not issue session cookies. An unset/uninitialized shared password returns HTTP 401. Successful credentials find or create the email's user record and grant access to all exposed tools. MCP and the CE REST API use the Basic-only Warden strategy; browser login uses the Form strategy. Both strategies share password verification. CE may also lazily initialize its internal issue-library container on first access, matching existing application behavior.

For a local smoke check, the following command prompts for the shared password and lists tools:

```sh
curl --user 'you@example.com' http://localhost:3000/api/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  --data '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Expect HTTP 200 and exactly the three tool names above. To discover the project ID, use:

```json
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"dradis_list_projects","arguments":{}}}
```

Use the returned ID for search and issue retrieval:

```json
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"dradis_search_project","arguments":{"project_id":1,"query":"SQL","page":1,"per_page":25}}}
{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"dradis_get_issue","arguments":{"project_id":1,"issue_id":42,"page":1,"per_page":25}}}
```

The transport supports MCP initialization but does not return or require an MCP session ID. GET streams and DELETE session requests return HTTP 405. Disabled addons have no MCP route.

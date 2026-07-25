# MCP API Demo

This project is a small demo for learning and comparing a traditional REST API call chain with an MCP Proxy call chain.

The project keeps the original Direct API path and adds an MCP Proxy path on top of it, so both approaches can query the same MySQL data and be compared side by side.

```text
Direct API:
client -> Express /api/profile -> MySQL

MCP Proxy API:
client -> Express /api/profile-via-mcp -> MCP client -> MCP MySQL tools server -> MySQL
```

## Recommended Repository Info

Recommended GitHub repository name:

```text
mcp-api-demo
```

Recommended project display name:

```text
MCP API Demo
```

Avoid repository names with spaces, such as `MCP server api demo`. For GitHub repositories, lowercase kebab-case is usually cleaner and easier to use.

## Project Structure

```text
C:\api-demo
  client\
    index.html          # Browser page with Direct API / MCP Proxy radio buttons
    script.js           # Calls different API endpoints based on the selected mode

  server\
    server.js           # Express API server + Swagger
    dbConfig.js         # MySQL connection config, loaded from server\.env
    mcpClient.js        # MCP client on the Express side; starts and calls the MCP server
    mcpProxy.js         # Express router that converts HTTP API requests into MCP tool calls
    .env                # Local MySQL config; do not upload this file to GitHub
    package.json
    package-lock.json

  mcp-server\
    mysqlToolsServer.js # MCP stdio server that exposes MySQL tools
    package.json
    package-lock.json

  .env.example          # MySQL config template; safe to upload to GitHub
  .gitignore
  README.md
```

## Core Files

### client/index.html

The frontend page provides:

- An input box for a user name, for example `Jackie`
- Radio buttons for `Direct API` / `MCP Proxy`
- A query button that calls the backend API
- A result area that displays the profile query result

### client/script.js

This file chooses which endpoint to call based on the selected radio button:

```js
const endpoint = useMcpProxy
    ? 'http://localhost:3000/api/profile-via-mcp'
    : 'http://localhost:3000/api/profile';

fetch(`${endpoint}?name=${encodeURIComponent(name)}`)
```

### server/server.js

The main Express entry file includes:

- CORS
- JSON middleware
- Swagger UI
- Direct API: `GET /api/profile`
- MCP Proxy router: `app.use('/api', mcpProxy)`

Main routes:

```text
GET /api/profile
GET /api/profile-via-mcp
GET /api/mcp/health
GET /api-docs
GET /api-docs.json
```

### server/dbConfig.js

This file exports the shared MySQL pool configuration. Both the Express server and the MCP server reuse this config.

Config source:

```text
C:\api-demo\server\.env
```

Example:

```env
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your_password_here
MYSQL_DATABASE=demo_db
MYSQL_PORT=3306
```

### server/mcpClient.js

The MCP client on the Express side is responsible for:

- Starting `mcp-server/mysqlToolsServer.js`
- Connecting to the MCP server through stdio
- Calling MCP tools
- Parsing the JSON text returned by MCP tools

Manual test commands:

```powershell
cd C:\api-demo\server
node mcpClient.js db_health
node mcpClient.js get_profile_by_name Jackie
```

### server/mcpProxy.js

This Express router converts normal HTTP API requests into MCP tool calls.

It provides:

```text
GET /api/mcp/health
GET /api/profile-via-mcp?name=Jackie
```

Call mapping:

```text
/api/mcp/health
  -> MCP tool: db_health

/api/profile-via-mcp
  -> MCP tool: get_profile_by_name
```

### mcp-server/mysqlToolsServer.js

This is the MCP stdio server. It exposes the following MySQL tools:

```text
db_health
get_profile_by_name
```

It reuses the Express server's database config:

```js
require('../server/dbConfig')
```

It also loads:

```text
C:\api-demo\server\.env
```

## Prerequisites

Your local machine should already have the following installed and configured:

- Node.js
- MySQL
- Database: `demo_db`
- Table: `users`
- At least one test row whose name contains `Jackie`

The current demo query SQL is:

```sql
SELECT * FROM users WHERE name LIKE ?
```

## Install Dependencies

If `node_modules` already exists, you can skip this step. Otherwise, install dependencies in both projects:

```powershell
cd C:\api-demo\server
npm install

cd C:\api-demo\mcp-server
npm install
```

## Configure MySQL

Confirm that the local config file exists:

```text
C:\api-demo\server\.env
```

Example content:

```env
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your_password_here
MYSQL_DATABASE=demo_db
MYSQL_PORT=3306
```

If you need to recreate it, use the template in the project root:

```text
C:\api-demo\.env.example
```

Note: `server\.env` contains local sensitive configuration and should not be uploaded to GitHub.

## Start the Project

You only need to start the Express server:

```powershell
cd C:\api-demo\server
npm start
```

Notes:

- The Direct API accesses MySQL directly from `server/server.js`
- The MCP Proxy API automatically starts `mcp-server/mysqlToolsServer.js` through `server/mcpClient.js`
- In normal use, you do not need to start the MCP server separately

## Manual API Tests

### 1. Test MCP Health

```powershell
curl http://localhost:3000/api/mcp/health
```

Expected result:

```json
{"success":true,"data":{"ok":1}}
```

### 2. Test Direct API

```powershell
curl "http://localhost:3000/api/profile?name=Jackie"
```

Expected result:

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Jackie's profile",
    "age": 25,
    "bio": "..."
  }
}
```

### 3. Test MCP Proxy API

```powershell
curl "http://localhost:3000/api/profile-via-mcp?name=Jackie"
```

The expected response shape is the same as the Direct API:

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Jackie's profile",
    "age": 25,
    "bio": "..."
  }
}
```

### 4. Test Swagger

Open this URL in a browser:

```text
http://localhost:3000/api-docs
```

You should see:

```text
GET /api/profile
GET /api/profile-via-mcp
GET /api/mcp/health
```

You can also test the OpenAPI JSON:

```powershell
curl http://localhost:3000/api-docs.json
```

## Manual Frontend Test

1. Start the server:

```powershell
cd C:\api-demo\server
npm start
```

2. Open the frontend page in a browser:

```text
C:\api-demo\client\index.html
```

3. Enter:

```text
Jackie
```

4. Select `MCP Proxy`, then click `查询`.

Expected page output:

```text
Query Result (MCP Proxy):
```

5. Select `Direct API`, then click `查询` again.

Expected page output:

```text
Query Result (Direct API):
```

## Call Chain Comparison

### Direct API

```text
client/script.js
  -> GET http://localhost:3000/api/profile?name=Jackie
  -> server/server.js
  -> mysql2 pool
  -> demo_db.users
```

### MCP Proxy API

```text
client/script.js
  -> GET http://localhost:3000/api/profile-via-mcp?name=Jackie
  -> server/mcpProxy.js
  -> server/mcpClient.js
  -> mcp-server/mysqlToolsServer.js
  -> mysql2 pool
  -> demo_db.users
```

## GitHub Upload Notes

Recommended files and folders to upload:

```text
client/
server/
mcp-server/
.env.example
.gitignore
README.md
```

Do not upload:

```text
server/.env
server/node_modules/
mcp-server/node_modules/
```

Recommended `.gitignore`:

```gitignore
node_modules/
.env
*.log
.DS_Store
Thumbs.db
```

## FAQ

### Opening http://localhost:3000/ in the browser

The root path `/` automatically redirects to the Swagger page:

```text
http://localhost:3000/api-docs
```

You can also call the APIs directly:

```text
http://localhost:3000/api/profile?name=Jackie
http://localhost:3000/api/profile-via-mcp?name=Jackie
http://localhost:3000/api/mcp/health
```

### /api-docs.json does not show the new routes

An old server process may still be running.

Fix:

1. Press `Ctrl+C` in the terminal where the server is running
2. Restart the server:

```powershell
cd C:\api-demo\server
npm start
```

### Does the MCP server need to be started separately?

Usually, no.

`server/mcpClient.js` starts the MCP server through stdio automatically:

```text
C:\api-demo\mcp-server\mysqlToolsServer.js
```

If you only want to verify that the MCP client works, run:

```powershell
cd C:\api-demo\server
node mcpClient.js db_health
node mcpClient.js get_profile_by_name Jackie
```

## Current Status

- Direct API is preserved
- MySQL config has been extracted
- MCP server has been created
- Express MCP client has been created
- MCP proxy routes have been created
- `server.js` mounts the MCP proxy
- Swagger has been updated
- Frontend supports switching between Direct API and MCP Proxy


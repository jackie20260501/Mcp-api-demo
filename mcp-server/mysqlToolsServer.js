const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { z } = require('zod');
const mysql = require('mysql2/promise');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '../server/.env') });

// Reuse the Express server's MySQL config and .env file.
const dbConfig = require('../server/dbConfig');

const server = new McpServer({
    name: 'api-demo-mysql-tools',
    version: '1.0.0'
});

const db = mysql.createPool(dbConfig);

function toToolResult(payload) {
    return {
        content: [
            {
                type: 'text',
                text: JSON.stringify(payload, null, 2)
            }
        ]
    };
}

server.registerTool(
    'db_health',
    {
        title: 'Database Health Check',
        description: 'Checks whether the MCP server can connect to the MySQL database.'
    },
    async () => {
        const [rows] = await db.query('SELECT 1 AS ok');

        return toToolResult({
            success: true,
            data: rows[0]
        });
    }
);

server.registerTool(
    'get_profile_by_name',
    {
        title: 'Get Profile By Name',
        description: 'Finds the first user profile whose name matches the provided text.',
        inputSchema: {
            name: z.string().min(1).describe('Name text to search for')
        }
    },
    async ({ name }) => {
        const sql = 'SELECT * FROM users WHERE name LIKE ? LIMIT 1';
        const [rows] = await db.query(sql, [`%${name}%`]);

        if (rows.length === 0) {
            return toToolResult({
                success: false,
                message: 'User not found',
                data: null
            });
        }

        return toToolResult({
            success: true,
            data: rows[0]
        });
    }
);

async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('api-demo MCP MySQL tools server running on stdio');
}

async function shutdown() {
    await db.end();
    process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

main().catch(async (err) => {
    console.error('Failed to start MCP MySQL tools server:', err);
    await db.end();
    process.exit(1);
});


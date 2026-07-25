const path = require('path');
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');

const mcpServerPath = path.resolve(__dirname, '../mcp-server/mysqlToolsServer.js');
let clientPromise;
let activeClient;
let activeTransport;

function getMcpClient() {
    if (!clientPromise) {
        clientPromise = connectMcpClient();
    }

    return clientPromise;
}

async function connectMcpClient() {
    const client = new Client({
        name: 'api-demo-express-mcp-client',
        version: '1.0.0'
    });

    const transport = new StdioClientTransport({
        command: process.execPath,
        args: [mcpServerPath],
        cwd: path.dirname(mcpServerPath),
        stderr: 'pipe'
    });

    if (transport.stderr) {
        transport.stderr.on('data', (chunk) => {
            process.stderr.write(`[mcp-server] ${chunk}`);
        });
    }

    await client.connect(transport);

    activeClient = client;
    activeTransport = transport;

    return client;
}

function parseToolResult(result) {
    const textPart = result.content && result.content.find((part) => part.type === 'text');

    if (!textPart || typeof textPart.text !== 'string') {
        return result;
    }

    try {
        return JSON.parse(textPart.text);
    } catch (err) {
        return {
            success: false,
            message: 'MCP tool returned non-JSON text',
            raw: textPart.text
        };
    }
}

async function callMcpTool(toolName, args = {}) {
    const client = await getMcpClient();
    const result = await client.callTool({
        name: toolName,
        arguments: args
    });

    return parseToolResult(result);
}

async function listMcpTools() {
    const client = await getMcpClient();
    return client.listTools();
}

async function closeMcpClient() {
    if (activeTransport) {
        await activeTransport.close();
    }

    activeClient = undefined;
    activeTransport = undefined;
    clientPromise = undefined;
}

module.exports = {
    callMcpTool,
    listMcpTools,
    closeMcpClient
};

if (require.main === module) {
    const [toolName = 'db_health', ...rest] = process.argv.slice(2);
    const args = toolName === 'get_profile_by_name'
        ? { name: rest.join(' ') || 'Jackie' }
        : {};

    callMcpTool(toolName, args)
        .then((payload) => {
            console.log(JSON.stringify(payload, null, 2));
        })
        .catch((err) => {
            console.error(err);
            process.exitCode = 1;
        })
        .finally(async () => {
            await closeMcpClient();
        });
}

const express = require('express');
const { callMcpTool } = require('./mcpClient');

const router = express.Router();

/**
 * @swagger
 * /api/mcp/health:
 *   get:
 *     summary: Check MCP MySQL tool health
 *     description: Calls the MCP db_health tool to verify the MCP server can reach MySQL.
 *     tags:
 *       - MCP Proxy
 *     responses:
 *       200:
 *         description: MCP and MySQL are reachable
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     ok:
 *                       type: integer
 *                       example: 1
 *       500:
 *         description: MCP health check failed
 */
router.get('/mcp/health', async (req, res) => {
    try {
        const result = await callMcpTool('db_health');

        if (result.success) {
            res.json(result);
            return;
        }

        res.status(500).json(result);
    } catch (err) {
        console.error('MCP health check failed:', err);
        res.status(500).json({
            success: false,
            message: 'MCP health check failed'
        });
    }
});

/**
 * @swagger
 * /api/profile-via-mcp:
 *   get:
 *     summary: Query user profile through MCP
 *     description: Calls the MCP get_profile_by_name tool and returns the same JSON shape as /api/profile.
 *     tags:
 *       - MCP Proxy
 *     parameters:
 *       - in: query
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         example: Jackie
 *     responses:
 *       200:
 *         description: Profile found through MCP
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     name:
 *                       type: string
 *                       example: Jackie profile
 *                     age:
 *                       type: integer
 *                       example: 25
 *                     bio:
 *                       type: string
 *                       example: Full-stack engineer
 *       400:
 *         description: Missing required query parameter
 *       404:
 *         description: User not found
 *       500:
 *         description: MCP profile query failed
 */
router.get('/profile-via-mcp', async (req, res) => {
    try {
        const userName = req.query.name || '';

        if (!userName.trim()) {
            res.status(400).json({
                success: false,
                message: 'Missing required query parameter: name'
            });
            return;
        }

        console.log('MCP proxy received name =', JSON.stringify(userName));

        const result = await callMcpTool('get_profile_by_name', { name: userName });

        if (result.success) {
            res.json(result);
            return;
        }

        res.status(404).json({
            success: false,
            message: result.message || 'User not found',
            data: result.data || null
        });
    } catch (err) {
        console.error('MCP profile query failed:', err);
        res.status(500).json({
            success: false,
            message: 'MCP profile query failed'
        });
    }
});

module.exports = router;

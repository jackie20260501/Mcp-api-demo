const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const mcpProxy = require('./mcpProxy');
const dbConfig = require('./dbConfig');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());
app.use('/api', mcpProxy);

const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'API Demo',
            version: '1.0.0',
            description: 'Profile API test documentation'
        },
        servers: [
            {
                url: 'http://localhost:3000'
            }
        ]
    },
    apis: ['./server.js', './mcpProxy.js']
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

app.get('/', (req, res) => {
    res.redirect('/api-docs');
});

app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

const db = mysql.createPool(dbConfig);

/**
 * @swagger
 * /api/profile:
 *   get:
 *     summary: Query user profile
 *     description: Direct MySQL version of the profile lookup API.
 *     tags:
 *       - Direct API
 *     parameters:
 *       - in: query
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         example: Jackie
 *     responses:
 *       200:
 *         description: Profile found
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
app.get('/api/profile', async (req, res) => {
    try {
        const userName = req.query.name || '';
        console.log('Direct API received name =', JSON.stringify(userName));

        const sql = 'SELECT * FROM users WHERE name LIKE ?';
        const [rows] = await db.query(sql, [`%${userName}%`]);

        if (rows.length > 0) {
            res.json({ success: true, data: rows[0] });
        } else {
            res.status(404).json({ success: false, message: 'User not found' });
        }
    } catch (err) {
        console.error('Database query failed:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});



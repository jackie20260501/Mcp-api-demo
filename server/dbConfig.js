const path = require('path');

try {
    require('dotenv').config({ path: path.join(__dirname, '.env') });
} catch (err) {
    // dotenv is optional until it is installed; environment variables still work.
}

const dbConfig = {
    host: process.env.MYSQL_HOST || 'localhost',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || 'password',
    database: process.env.MYSQL_DATABASE || 'demo_db',
    port: Number(process.env.MYSQL_PORT || 3306),
    waitForConnections: true,
    connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT || 10)
};

module.exports = dbConfig;

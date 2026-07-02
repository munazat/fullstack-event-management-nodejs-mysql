
var mysql = require('mysql2');
require('dotenv').config();


var connection = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'nascon',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '123456',
    port: Number(process.env.DB_PORT || 3306)
});


connection.connect(function(err) {
    if (err) throw err;
    console.log('Connected to MySQL Database');
});

module.exports = connection;
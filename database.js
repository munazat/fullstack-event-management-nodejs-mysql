
var mysql = require('mysql2');


var connection = mysql.createConnection({
    host: 'localhost',
    database: 'nascon',
    user: 'root',
    password: '123456'
});


connection.connect(function(err) {
    if (err) throw err;
    console.log('Connected to MySQL Database');
});

module.exports = connection;
require('dotenv').config();
const mysql = require('mysql2');

// Create a connection pool with configuration options
const db = mysql.createPool({
  host: process.env.DB_HOST,        
  user: process.env.DB_USER,        
  password: process.env.DB_PASSWORD, 
  database: process.env.DB_NAME,     
  waitForConnections: true,       
  connectionLimit: 10,               
  queueLimit: 0,                    
  connectTimeout: 10000,           
  enableKeepAlive: true,             
});


db.getConnection((err, connection) => {
  if (err) {
    switch (err.code) {
      case 'PROTOCOL_CONNECTION_LOST':
        console.error('Database connection was closed.');
        break;
      case 'ER_CON_COUNT_ERROR':
        console.error('Too many connections to the database.');
        break;
      case 'ECONNREFUSED':
        console.error('Database connection was refused.');
        break;
      default:
        console.error('Unexpected MySQL error:', err);
    }
  } else {
    console.log('Successfully connected to MySQL database');
    connection.release(); // Release the connection back to the pool
  }
});

module.exports = db;


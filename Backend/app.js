const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const profileRoutes = require('./routes/profileRoutes');
const taskRoutes = require('./routes/taskRoutes');
const projectRoutes = require('./routes/projectRoutes');
const archiveRoutes = require('./routes/archiveRoutes');

const app = express();
app.use(cors()); 
app.use(bodyParser.json());

app.use('/', profileRoutes);
app.use('/', taskRoutes);
app.use('/', projectRoutes);
app.use('/', archiveRoutes);

app.get('/', (req, res) => {
    const options = {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        hour12: true,
        timeZone: 'Asia/Kolkata'
    };

    const timestamp = new Date().toLocaleString('en-GB', options);

    res.json({
        status: 'Active',
        timestamp: timestamp
    });
});


module.exports = app;

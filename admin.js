const express = require('express');
const router = express.Router();
const connection = require('./database');

// Admin Dashboard
router.get('/dashboard', (req, res) => {
    res.render('admin/dashboard'); 
});

// View Events
router.get('/events', (req, res) => {
    const query = 'SELECT * FROM Event';
    connection.query(query, (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Server Error');
        }
        res.render('admin/events', { events: results });
    });
});

// View Participants
router.get('/participants', (req, res) => {
    const query = 'SELECT * FROM participant'; 
    connection.query(query, (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Server Error');
        }
        res.render('admin/participants', { participants: results });
    });
});

// 

router.get('/organizers', (req, res) => {
    const query = 'SELECT * FROM Event_Organizer'; 
    connection.query(query, (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Server Error');
        }
        res.render('admin/organizers', { organizers: results });
    });
});

router.get('/sponsors', (req, res) => {
    const query = 'SELECT * FROM sponsors'; 
    connection.query(query, (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Server Error');
        }
        res.render('admin/sponsors', { sponsors: results });
    });
});

module.exports = router;
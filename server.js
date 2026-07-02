const express = require('express');
const mysql = require('mysql2');
const path = require('path');
require('dotenv').config();
const app = express();

const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '123456',
    database: process.env.DB_NAME || 'nascon',
    port: Number(process.env.DB_PORT || 3306)
});

app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

db.connect(err => {
    if (err) {
        console.error('Database connection failed:', err.stack);
        process.exit(1);
    }
    console.log('MySQL connected as ID:', db.threadId);
});

// ================== SPONSORSHIP ENDPOINTS ================== //

// Get all categories
app.get('/api/categories', (req, res) => {
    db.query('SELECT * FROM sponsorship_categories', (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Failed to fetch categories' 
            });
        }
        res.json({ success: true, data: results });
    });
});

// Create new sponsor
app.post('/api/sponsors', (req, res) => {
    const { name, email, phone, category, website } = req.body;
    
    if (!name || !email || !category) {
        return res.status(400).json({ 
            success: false, 
            error: 'Missing required fields' 
        });
    }

    db.query(
        `INSERT INTO sponsors SET ?`, 
        {
            sponsor_name: name,
            sponsor_email: email,
            sponsor_phone: phone,
            sponsor_category: category,
            sponsor_website: website,
            sponsor_status: 'Pending'
        },
        (err, results) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ 
                    success: false, 
                    error: 'Failed to create sponsor' 
                });
            }
            res.json({ 
                success: true, 
                sponsorId: results.insertId 
            });
        }
    );
});

// Get single sponsor
app.get('/api/sponsors/:id', (req, res) => {
    db.query(
        `SELECT s.*, sc.category_name, sc.category_amount 
         FROM sponsors s
         LEFT JOIN sponsorship_categories sc ON s.sponsor_category = sc.category_id
         WHERE s.sponsor_id = ?`,
        [req.params.id],
        (err, results) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ 
                    success: false, 
                    error: 'Database error' 
                });
            }
            if (results.length === 0) {
                return res.status(404).json({ 
                    success: false, 
                    error: 'Sponsor not found' 
                });
            }
            res.json({ success: true, data: results[0] });
        }
    );
});

// Record payment
app.post('/api/payments', express.json(), async (req, res) => {
    const { sponsor_id, amount, payment_method, transaction_reference } = req.body;
    
    try {
        const [sponsor] = await db.promise().query(
            'SELECT sponsor_category FROM sponsors WHERE sponsor_id = ?', 
            [sponsor_id]
        );
        
        if (!sponsor.length) {
            return res.status(404).json({ 
                success: false,
                error: 'Sponsor not found' 
            });
        }

        const category_id = sponsor[0].sponsor_category;

        const [result] = await db.promise().query(
            `INSERT INTO sponsor_payments SET ?`, 
            {
                sponsor_id,
                category_id,
                amount,
                payment_method,
                transaction_reference,
                payment_status: 'Paid',
                payment_date: new Date()
            }
        );

        await db.promise().query(
            `UPDATE sponsors SET sponsor_status = 'Approved' WHERE sponsor_id = ?`,
            [sponsor_id]
        );

        res.json({ 
            success: true, 
            paymentId: result.insertId 
        });
        
    } catch (err) {
        console.error('Payment error:', err);
        res.status(500).json({ 
            success: false,
            error: 'Payment processing failed' 
        });
    }
});

// ================== PARTICIPANT ENDPOINTS ================== //

// Get single participant
app.get('/api/participants/:id', (req, res) => {
    db.query(
        'SELECT * FROM participant WHERE participant_id = ?',
        [req.params.id],
        (err, results) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ 
                    success: false, 
                    error: 'Database error' 
                });
            }
            if (results.length === 0) {
                return res.status(404).json({ 
                    success: false, 
                    error: 'Participant not found' 
                });
            }
            res.json({ success: true, data: results[0] });
        }
    );
});



// Get all participants
app.get('/api/participants', (req, res) => {
    db.query('SELECT * FROM participant', (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Failed to fetch participants' 
            });
        }
        res.json({ success: true, data: results });
    });
});

// Get all events
app.get('/api/events', async (req, res) => {
    try {
        console.log('Attempting to fetch events from database');
        const [results] = await db.promise().query(`
            SELECT event_id, name, category, fee, max_participants 
            FROM Event 
            ORDER BY category, name
        `);
        
        console.log(`Successfully fetched ${results.length} events`);
        res.json({ 
            success: true, 
            data: results 
        });
        
    } catch (err) {
        console.error('Database error:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to load events from database',
            data: []
        });
    }
});

app.post('/api/register', express.json(), async (req, res) => {
    const { name, email, phone, event_id, payment_method, transaction_reference, mobile_number } = req.body;
    
    console.log('Registration attempt:', { name, email, phone, event_id });
    
    try {
        // Validate input
        if (!name || !email || !phone || !event_id || !payment_method || !transaction_reference || !mobile_number) {
            console.log('Validation failed - missing fields');
            return res.status(400).json({ 
                success: false, 
                error: 'All fields are required' 
            });
        }

        // Validation
        if (!/^03\d{9}$/.test(mobile_number)) {
            return res.status(400).json({
                success: false,
                error: 'Please enter a valid mobile number (e.g. 03123456789)'
            });
        }


        if (!/^\d{8,}$/.test(transaction_reference)) {
            return res.status(400).json({
                success: false,
                error: 'Please enter a valid transaction ID (at least 8 digits)'
            });
        }


        const [event] = await db.promise().query(
            'SELECT * FROM Event WHERE event_id = ?', 
            [event_id]
        );
        
        if (event.length === 0) {
            console.log('Event not found:', event_id);
            return res.status(404).json({ 
                success: false, 
                error: 'Event not found' 
            });
        }

        // event capacity
        const [participants] = await db.promise().query(
            'SELECT COUNT(*) AS count FROM EventParticipants WHERE event_id = ?',
            [event_id]
        );
        
        if (participants[0].count >= event[0].max_participants) {
            console.log('Event full:', event_id);
            return res.status(400).json({ 
                success: false, 
                error: 'Event is full' 
            });
        }


        const [existingParticipant] = await db.promise().query(
            'SELECT participant_id FROM participant WHERE email = ?',
            [email]
        );

        let participantId;
        
        if (existingParticipant.length > 0) {
            
            participantId = existingParticipant[0].participant_id;
            console.log('Using existing participant:', participantId);
        } else {
            // Create new participant
            const [result] = await db.promise().query(
                'INSERT INTO participant SET ?', 
                {
                    p_name: name,
                    email: email,
                    phone_number: phone,
                    e_password: ''
                }
            );
            
            participantId = result.insertId;
            console.log('Created new participant:', participantId);
        }

       
        await db.promise().query(
            `INSERT INTO EventParticipants 
             (event_id, participant_id, payment_method, transaction_reference) 
             VALUES (?, ?, ?, ?)`, 
            [event_id, participantId, payment_method, transaction_reference]
        );
        
        console.log('Registration successful:', participantId);
        res.json({ 
            success: true, 
            message: 'Registration successful',
            participantId: participantId,
            eventId: event_id
        });
        
    } catch (err) {
        console.error('Registration error:', err);
        res.status(500).json({ 
            success: false,
            error: 'Registration failed. Please try again.',
            detailedError: err.message
        });
    }
});

// ================== REPORT QUERIES ================== //

// 1. Event Participation Report
app.get('/api/reports/event-participation', async (req, res) => {
    try {
        const [results] = await db.promise().query(`
            SELECT 
                e.event_id,
                e.name AS event_name,
                e.category,
                COUNT(ep.participant_id) AS participants_registered,
                e.max_participants,
                CONCAT(ROUND((COUNT(ep.participant_id)/e.max_participants)*100, 2), '%') AS capacity_percentage,
                e.fee,
                CONCAT('Rs. ', SUM(e.fee)) AS total_fees_collected
            FROM Event e
            LEFT JOIN EventParticipants ep ON e.event_id = ep.event_id
            GROUP BY e.event_id
            ORDER BY participants_registered DESC
        `);
        res.json({ success: true, data: results });
    } catch (err) {
        console.error('Report error:', err);
        res.status(500).json({ success: false, error: 'Failed to generate report' });
    }
});

// 2. Participant Details Report
app.get('/api/reports/participant-details', async (req, res) => {
    try {
        const [results] = await db.promise().query(`
            SELECT 
                p.participant_id,
                p.p_name,
                p.email,
                p.phone_number,
                GROUP_CONCAT(e.name SEPARATOR ', ') AS registered_events,
                COUNT(e.event_id) AS events_count,
                CONCAT('Rs. ', SUM(e.fee)) AS total_fees_paid
            FROM participant p
            LEFT JOIN EventParticipants ep ON p.participant_id = ep.participant_id
            LEFT JOIN Event e ON ep.event_id = e.event_id
            GROUP BY p.participant_id
            ORDER BY events_count DESC
        `);
        res.json({ success: true, data: results });
    } catch (err) {
        console.error('Report error:', err);
        res.status(500).json({ success: false, error: 'Failed to generate report' });
    }
});

// 3. Category-wise Participation
app.get('/api/reports/category-participation', async (req, res) => {
    try {
        const [results] = await db.promise().query(`
            SELECT 
                e.category,
                COUNT(DISTINCT ep.participant_id) AS unique_participants,
                COUNT(ep.participant_id) AS total_registrations,
                CONCAT('Rs. ', SUM(e.fee)) AS total_fees
            FROM Event e
            LEFT JOIN EventParticipants ep ON e.event_id = ep.event_id
            GROUP BY e.category
            ORDER BY total_registrations DESC
        `);
        res.json({ success: true, data: results });
    } catch (err) {
        console.error('Report error:', err);
        res.status(500).json({ success: false, error: 'Failed to generate report' });
    }
});

// 4. Top Events by Participation
app.get('/api/reports/top-events', async (req, res) => {
    try {
        const [results] = await db.promise().query(`
            SELECT 
                e.name AS event_name,
                e.category,
                COUNT(ep.participant_id) AS participants,
                e.max_participants,
                CONCAT(ROUND((COUNT(ep.participant_id)/e.max_participants)*100, 2), '%') AS fill_rate
            FROM Event e
            LEFT JOIN EventParticipants ep ON e.event_id = ep.event_id
            GROUP BY e.event_id
            ORDER BY participants DESC
            LIMIT 5
        `);
        res.json({ success: true, data: results });
    } catch (err) {
        console.error('Report error:', err);
        res.status(500).json({ success: false, error: 'Failed to generate report' });
    }
});

// ================== ORGANIZER ENDPOINTS ================== //

app.get('/api/organizers', (req, res) => {
    db.query('SELECT * FROM Event_Organizer', (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Failed to fetch organizers' 
            });
        }
        res.json({ success: true, data: results });
    });
});

// ================== SPONSOR REPORTING ENDPOINTS ================== //

app.get('/api/sponsors', (req, res) => {
    db.query('SELECT * FROM sponsors', (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Failed to fetch sponsors' 
            });
        }
        res.json({ success: true, data: results });
    });
});

app.get('/api/reports/total-funds', (req, res) => {
    db.query(
        `SELECT SUM(amount) AS total_funds 
         FROM sponsor_payments 
         WHERE payment_status = 'Paid'`,
        (err, results) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ 
                    success: false, 
                    error: 'Failed to calculate funds' 
                });
            }
            res.json({ success: true, data: results[0] });
        }
    );
});

app.get('/api/reports/sponsors-with-payments', (req, res) => {
    db.query(
        `SELECT s.*, sp.payment_date, sp.amount, sp.payment_method
         FROM sponsors s
         LEFT JOIN sponsor_payments sp ON s.sponsor_id = sp.sponsor_id
         ORDER BY sp.payment_date DESC`,
        (err, results) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ 
                    success: false, 
                    error: 'Failed to fetch sponsors' 
                });
            }
            res.json({ success: true, data: results });
        }
    );
});

app.get('/api/reports/sponsors-by-category', (req, res) => {
    db.query(
        `SELECT sc.category_name, 
                COUNT(s.sponsor_id) AS sponsor_count,
                SUM(COALESCE(sp.amount, 0)) AS total_amount
         FROM sponsorship_categories sc
         LEFT JOIN sponsors s ON sc.category_id = s.sponsor_category
         LEFT JOIN sponsor_payments sp ON s.sponsor_id = sp.sponsor_id
         GROUP BY sc.category_name`,
        (err, results) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ 
                    success: false, 
                    error: 'Failed to categorize sponsors' 
                });
            }
            res.json({ success: true, data: results });
        }
    );
});

// ================== ACCOMMODATION ENDPOINTS ================== //


app.get('/api/accommodations', async (req, res) => {
    try {
        const [rows] = await db.promise().query('SELECT * FROM Accommodation');
        res.json({ success: true, data: rows });
    } catch (err) {
        console.error('Error fetching accommodations:', err);
        res.status(500).json({ success: false, error: 'Database error' });
    }
});

//  accommodation request with payment
app.post('/api/accommodations/request', async (req, res) => {
    const { 
        participant_id, 
        accommodation_id, 
        check_in, 
        check_out, 
        num_people,
        payment_method,
        transaction_reference
    } = req.body;
    
    try {
     
        if (!participant_id || !accommodation_id || !check_in || !check_out || !num_people || 
            !payment_method || !transaction_reference) {
            return res.status(400).json({ 
                success: false, 
                error: 'All fields are required' 
            });
        }

     
        const [accommodation] = await db.promise().query(
            'SELECT * FROM Accommodation WHERE accommodation_id = ?', 
            [accommodation_id]
        );
        
        if (accommodation.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Accommodation not found' 
            });
        }

      
        const pricePerPerson = accommodation[0].price_per_person;
        const totalPrice = pricePerPerson * num_people;

  
        await db.promise().query('START TRANSACTION');

        
        const [requestResult] = await db.promise().query(
            `INSERT INTO AccommodationRequest 
            (participant_id, check_in, check_out, num_people, budget, status, assigned_accommodation_id)
            VALUES (?, ?, ?, ?, ?, 'Approved', ?)`,
            [participant_id, check_in, check_out, num_people, totalPrice, accommodation_id]
        );

        // Record payment
        await db.promise().query(
            `INSERT INTO AccommodationPayment 
            (request_id, amount, payment_status, payment_date, payment_method, transaction_reference)
            VALUES (?, ?, 'Paid', NOW(), ?, ?)`,
            [requestResult.insertId, totalPrice, payment_method, transaction_reference]
        );

       
        await db.promise().query('COMMIT');

        res.json({ 
            success: true, 
            message: 'Accommodation request submitted successfully!',
            requestId: requestResult.insertId
        });
        
    } catch (err) {
        
        await db.promise().query('ROLLBACK');
        console.error('Error processing request:', err);
        res.status(500).json({ 
            success: false,
            error: 'Error processing your request',
            detailedError: err.message
        });
    }
});

// report of participants and their accommodations
app.get('/api/reports/accommodations', async (req, res) => {
    try {
        const [results] = await db.promise().query(`
            SELECT 
                p.participant_id,
                p.p_name AS participant_name,
                p.email,
                p.phone_number,
                a.name AS accommodation_name,
                a.address,
                ar.check_in,
                ar.check_out,
                ar.num_people,
                ar.budget AS total_cost,
                ap.payment_status,
                ap.payment_date,
                ap.payment_method
            FROM participant p
            INNER JOIN AccommodationRequest ar ON p.participant_id = ar.participant_id
            INNER JOIN Accommodation a ON ar.assigned_accommodation_id = a.accommodation_id
            LEFT JOIN AccommodationPayment ap ON ar.request_id = ap.request_id
            ORDER BY ar.check_in
        `);
        
        res.json({ success: true, data: results });
    } catch (err) {
        console.error('Report error:', err);
        res.status(500).json({ success: false, error: 'Failed to generate report' });
    }
});

// ================== ERROR HANDLING ================== //

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        success: false,
        error: 'Something broke!' 
    });
});



// Get all admins
app.get('/api/admins', (req, res) => {
    db.query('SELECT * FROM Admins', (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Failed to fetch admins' 
            });
        }
        res.json({ success: true, data: results });
    });
});

// Get all judges
app.get('/api/judges', (req, res) => {
    db.query('SELECT * FROM Judges', (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Failed to fetch judges' 
            });
        }
        res.json({ success: true, data: results });
    });
});

// Get all venues
app.get('/api/venues', (req, res) => {
    db.query('SELECT * FROM Venue', (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Failed to fetch venues' 
            });
        }
        res.json({ success: true, data: results });
    });
});

// Get all event schedules
app.get('/api/schedules', (req, res) => {
    db.query(`
        SELECT es.*, e.name AS event_name, v.venue_name 
        FROM EventSchedule es
        JOIN Event e ON es.event_id = e.event_id
        JOIN Venue v ON es.venue_id = v.venue_id
        ORDER BY es.start_time
    `, (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Failed to fetch schedules' 
            });
        }
        res.json({ success: true, data: results });
    });
});

// ================== SERVER START ================== //

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('Available endpoints:');
    console.log('  - GET  /api/categories');
    console.log('  - POST /api/sponsors');
    console.log('  - GET  /api/sponsors/:id');
    console.log('  - POST /api/payments');
    console.log('  - GET  /api/participants');
    console.log('  - GET  /api/participants/:id');
    console.log('  - POST /api/register');
    console.log('  - POST /api/register-payment');
    console.log('  - GET  /api/events');
    console.log('  - GET  /api/organizers');
    console.log('  - GET  /api/reports/total-funds');
    console.log('  - GET  /api/reports/sponsors-with-payments');
    console.log('  - GET  /api/reports/sponsors-by-category');
    console.log('  - GET  /api/reports/event-participation');
    console.log('  - GET  /api/reports/participant-details');
    console.log('  - GET  /api/reports/category-participation');
    console.log('  - GET  /api/reports/top-events');
    console.log('  - GET  /get-accommodations');
    console.log('  - POST /request-accommodation');
});
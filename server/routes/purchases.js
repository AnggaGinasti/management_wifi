const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const { addDays, format } = require('date-fns');

const router = express.Router();

// Get all purchases with customer info
router.get('/', authenticate, (req, res) => {
  const { status, customer_id, start_date, end_date } = req.query;
  const database = db.getDb();
  
  let query = `
    SELECT 
      p.*,
      c.name as customer_name,
      c.phone as customer_phone,
      u.username as created_by_username
    FROM purchases p
    JOIN customers c ON p.customer_id = c.id
    JOIN users u ON p.created_by = u.id
    WHERE 1=1
  `;
  const params = [];

  if (status) {
    query += ' AND p.status = ?';
    params.push(status);
  }

  if (customer_id) {
    query += ' AND p.customer_id = ?';
    params.push(customer_id);
  }

  if (start_date) {
    query += ' AND p.start_date >= ?';
    params.push(start_date);
  }

  if (end_date) {
    query += ' AND p.end_date <= ?';
    params.push(end_date);
  }

  query += ' ORDER BY p.created_at DESC';

  database.all(query, params, (err, purchases) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(purchases);
  });
});

// Get purchase by ID
router.get('/:id', authenticate, (req, res) => {
  const { id } = req.params;
  const database = db.getDb();
  
  database.get(
    `SELECT 
      p.*,
      c.name as customer_name,
      c.phone as customer_phone,
      c.email as customer_email,
      c.address as customer_address,
      u.username as created_by_username
    FROM purchases p
    JOIN customers c ON p.customer_id = c.id
    JOIN users u ON p.created_by = u.id
    WHERE p.id = ?`,
    [id],
    (err, purchase) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (!purchase) {
        return res.status(404).json({ error: 'Purchase not found' });
      }
      
      res.json(purchase);
    }
  );
});

// Create purchase
router.post('/', authenticate, (req, res) => {
  const { customer_id, price, active_period_days, start_date, start_time } = req.body;

  if (!customer_id || !price || !active_period_days || !start_date) {
    return res.status(400).json({ 
      error: 'Customer ID, price, active period (days), and start date are required' 
    });
  }

  // Calculate end date and time
  const startDateTime = start_time 
    ? new Date(`${start_date}T${start_time}`)
    : new Date(start_date);
  
  const endDateObj = addDays(startDateTime, active_period_days);
  const end_date = format(endDateObj, 'yyyy-MM-dd');
  
  // If start_time is provided, use same time for end_time, otherwise null
  const end_time = start_time || null;

  // Check if purchase is expired (considering time if provided)
  const now = new Date();
  let endDateTime;
  
  if (end_time) {
    endDateTime = new Date(`${end_date}T${end_time}`);
  } else {
    // Set to end of day if no time specified
    endDateTime = new Date(endDateObj);
    endDateTime.setHours(23, 59, 59, 999);
  }
  
  const status = endDateTime < now ? 'expired' : 'active';

  const database = db.getDb();

  database.run(
    'INSERT INTO purchases (customer_id, price, active_period_days, start_date, start_time, end_date, end_time, status, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [customer_id, price, active_period_days, start_date, start_time || null, end_date, end_time, status, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      res.status(201).json({
        id: this.lastID,
        customer_id,
        price,
        active_period_days,
        start_date,
        start_time: start_time || null,
        end_date,
        end_time: end_time || null,
        status,
        message: 'Purchase created successfully'
      });
    }
  );
});

// Update purchase
router.put('/:id', authenticate, (req, res) => {
  const { id } = req.params;
  const { customer_id, price, active_period_days, start_date, start_time } = req.body;

  if (!customer_id || !price || !active_period_days || !start_date) {
    return res.status(400).json({ 
      error: 'Customer ID, price, active period (days), and start date are required' 
    });
  }

  // Calculate end date and time
  const startDateTime = start_time 
    ? new Date(`${start_date}T${start_time}`)
    : new Date(start_date);
  
  const endDateObj = addDays(startDateTime, active_period_days);
  const end_date = format(endDateObj, 'yyyy-MM-dd');
  
  // If start_time is provided, use same time for end_time, otherwise null
  const end_time = start_time || null;

  // Check if purchase is expired (considering time if provided)
  const now = new Date();
  let endDateTime;
  
  if (end_time) {
    endDateTime = new Date(`${end_date}T${end_time}`);
  } else {
    // Set to end of day if no time specified
    endDateTime = new Date(endDateObj);
    endDateTime.setHours(23, 59, 59, 999);
  }
  
  const status = endDateTime < now ? 'expired' : 'active';

  const database = db.getDb();

  database.run(
    'UPDATE purchases SET customer_id = ?, price = ?, active_period_days = ?, start_date = ?, start_time = ?, end_date = ?, end_time = ?, status = ? WHERE id = ?',
    [customer_id, price, active_period_days, start_date, start_time || null, end_date, end_time, status, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Purchase not found' });
      }

      res.json({ message: 'Purchase updated successfully' });
    }
  );
});

// Delete purchase
router.delete('/:id', authenticate, (req, res) => {
  const { id } = req.params;
  const database = db.getDb();

  database.run(
    'DELETE FROM purchases WHERE id = ?',
    [id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Purchase not found' });
      }

      res.json({ message: 'Purchase deleted successfully' });
    }
  );
});

module.exports = router;


const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Get all customers
router.get('/', authenticate, (req, res) => {
  const database = db.getDb();
  
  database.all(
    'SELECT * FROM customers ORDER BY created_at DESC',
    [],
    (err, customers) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(customers);
    }
  );
});

// Get customer by ID
router.get('/:id', authenticate, (req, res) => {
  const { id } = req.params;
  const database = db.getDb();
  
  database.get(
    'SELECT * FROM customers WHERE id = ?',
    [id],
    (err, customer) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (!customer) {
        return res.status(404).json({ error: 'Customer not found' });
      }
      
      res.json(customer);
    }
  );
});

// Create customer
router.post('/', authenticate, (req, res) => {
  const { name, phone, email, address } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Customer name is required' });
  }

  const database = db.getDb();

  database.run(
    'INSERT INTO customers (name, phone, email, address) VALUES (?, ?, ?, ?)',
    [name, phone || null, email || null, address || null],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      res.status(201).json({
        id: this.lastID,
        name,
        phone,
        email,
        address,
        message: 'Customer created successfully'
      });
    }
  );
});

// Update customer
router.put('/:id', authenticate, (req, res) => {
  const { id } = req.params;
  const { name, phone, email, address } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Customer name is required' });
  }

  const database = db.getDb();

  database.run(
    'UPDATE customers SET name = ?, phone = ?, email = ?, address = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [name, phone || null, email || null, address || null, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Customer not found' });
      }

      res.json({ message: 'Customer updated successfully' });
    }
  );
});

// Delete customer
router.delete('/:id', authenticate, (req, res) => {
  const { id } = req.params;
  const database = db.getDb();

  database.run(
    'DELETE FROM customers WHERE id = ?',
    [id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Customer not found' });
      }

      res.json({ message: 'Customer deleted successfully' });
    }
  );
});

module.exports = router;


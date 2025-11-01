const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Get full revenue report for printing (must be before /revenue routes)
router.get('/report', authenticate, (req, res) => {
  const { start_date, end_date } = req.query;
  const database = db.getDb();
  
  // Build base query conditions
  let dateCondition = '';
  const params = [];
  
  if (start_date) {
    dateCondition += ' AND p.start_date >= ?';
    params.push(start_date);
  }
  
  if (end_date) {
    dateCondition += ' AND p.start_date <= ?';
    params.push(end_date);
  }

  // Get summary statistics
  database.get(
    `SELECT 
      SUM(p.price) as total_revenue,
      COUNT(*) as total_purchases,
      COUNT(DISTINCT p.customer_id) as total_customers,
      AVG(p.price) as average_price,
      SUM(CASE WHEN p.status = 'active' THEN 1 ELSE 0 END) as active_purchases,
      SUM(CASE WHEN p.status = 'expired' THEN 1 ELSE 0 END) as expired_purchases,
      SUM(CASE WHEN p.status = 'active' THEN p.price ELSE 0 END) as active_revenue,
      SUM(CASE WHEN p.status = 'expired' THEN p.price ELSE 0 END) as expired_revenue
    FROM purchases p
    WHERE 1=1 ${dateCondition}`,
    params,
    (err, summary) => {
      if (err) {
        console.error('Error fetching summary:', err);
        return res.status(500).json({ error: 'Database error', details: err.message });
      }

      // Get monthly breakdown
      database.all(
        `SELECT 
          strftime('%Y-%m', p.start_date) as month,
          strftime('%B %Y', p.start_date) as month_name,
          SUM(p.price) as revenue,
          COUNT(*) as purchases
        FROM purchases p
        WHERE 1=1 ${dateCondition}
        GROUP BY month
        ORDER BY month DESC`,
        params,
        (err, monthly) => {
          if (err) {
            console.error('Error fetching monthly data:', err);
            return res.status(500).json({ error: 'Database error', details: err.message });
          }

          // Get daily breakdown
          database.all(
            `SELECT 
              date(p.start_date) as date,
              SUM(p.price) as revenue,
              COUNT(*) as purchases
            FROM purchases p
            WHERE 1=1 ${dateCondition}
            GROUP BY date
            ORDER BY date DESC
            LIMIT 30`,
            params,
            (err, daily) => {
              if (err) {
                console.error('Error fetching daily data:', err);
                return res.status(500).json({ error: 'Database error', details: err.message });
              }

              // Get top customers
              database.all(
                `SELECT 
                  c.name,
                  c.phone,
                  COUNT(p.id) as purchase_count,
                  SUM(p.price) as total_spent
                FROM customers c
                JOIN purchases p ON c.id = p.customer_id
                WHERE 1=1 ${dateCondition}
                GROUP BY c.id, c.name, c.phone
                ORDER BY total_spent DESC
                LIMIT 10`,
                params,
                (err, topCustomers) => {
                  if (err) {
                    console.error('Error fetching top customers:', err);
                    return res.status(500).json({ error: 'Database error', details: err.message });
                  }

                  res.json({
                    summary: {
                      total_revenue: summary?.total_revenue || 0,
                      total_purchases: summary?.total_purchases || 0,
                      total_customers: summary?.total_customers || 0,
                      average_price: summary?.average_price || 0,
                      active_purchases: summary?.active_purchases || 0,
                      expired_purchases: summary?.expired_purchases || 0,
                      active_revenue: summary?.active_revenue || 0,
                      expired_revenue: summary?.expired_revenue || 0
                    },
                    monthly: monthly || [],
                    daily: daily || [],
                    topCustomers: topCustomers || [],
                    period: {
                      start_date: start_date || null,
                      end_date: end_date || null,
                      generated_at: new Date().toISOString()
                    }
                  });
                }
              );
            }
          );
        }
      );
    }
  );
});

// Get revenue analytics
router.get('/revenue', authenticate, (req, res) => {
  const { start_date, end_date } = req.query;
  const database = db.getDb();
  
  let query = 'SELECT SUM(price) as total_revenue, COUNT(*) as total_purchases FROM purchases WHERE 1=1';
  const params = [];

  if (start_date) {
    query += ' AND start_date >= ?';
    params.push(start_date);
  }

  if (end_date) {
    query += ' AND start_date <= ?';
    params.push(end_date);
  }

  database.get(query, params, (err, result) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    res.json({
      total_revenue: result.total_revenue || 0,
      total_purchases: result.total_purchases || 0,
      average_revenue_per_purchase: result.total_purchases > 0 
        ? (result.total_revenue / result.total_purchases).toFixed(2) 
        : 0
    });
  });
});

// Get revenue by month
router.get('/revenue/monthly', authenticate, (req, res) => {
  const { year } = req.query;
  const database = db.getDb();
  
  let query = `
    SELECT 
      strftime('%Y-%m', start_date) as month,
      SUM(price) as revenue,
      COUNT(*) as purchases
    FROM purchases
    WHERE 1=1
  `;
  const params = [];

  if (year) {
    query += ' AND strftime("%Y", start_date) = ?';
    params.push(year);
  }

  query += ' GROUP BY month ORDER BY month DESC';

  database.all(query, params, (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    res.json(results);
  });
});

// Get revenue by day
router.get('/revenue/daily', authenticate, (req, res) => {
  const { start_date, end_date } = req.query;
  const database = db.getDb();
  
  let query = `
    SELECT 
      date(start_date) as date,
      SUM(price) as revenue,
      COUNT(*) as purchases
    FROM purchases
    WHERE 1=1
  `;
  const params = [];

  if (start_date) {
    query += ' AND start_date >= ?';
    params.push(start_date);
  }

  if (end_date) {
    query += ' AND start_date <= ?';
    params.push(end_date);
  }

  query += ' GROUP BY date ORDER BY date DESC LIMIT 30';

  database.all(query, params, (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    res.json(results);
  });
});

// Get active/expired statistics
router.get('/status', authenticate, (req, res) => {
  const database = db.getDb();
  
  database.all(
    `SELECT 
      status,
      COUNT(*) as count,
      SUM(price) as total_revenue
    FROM purchases
    GROUP BY status`,
    [],
    (err, results) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      const stats = {
        active: { count: 0, total_revenue: 0 },
        expired: { count: 0, total_revenue: 0 }
      };

      results.forEach(row => {
        stats[row.status] = {
          count: row.count,
          total_revenue: row.total_revenue || 0
        };
      });

      res.json(stats);
    }
  );
});

// Get top customers by revenue
router.get('/top-customers', authenticate, (req, res) => {
  const { limit = 10 } = req.query;
  const database = db.getDb();
  
  database.all(
    `SELECT 
      c.id,
      c.name,
      c.phone,
      COUNT(p.id) as purchase_count,
      SUM(p.price) as total_spent
    FROM customers c
    JOIN purchases p ON c.id = p.customer_id
    GROUP BY c.id, c.name, c.phone
    ORDER BY total_spent DESC
    LIMIT ?`,
    [limit],
    (err, results) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      res.json(results);
    }
  );
});

module.exports = router;


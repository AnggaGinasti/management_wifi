import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FiUsers, FiShoppingCart, FiDollarSign, FiActivity } from 'react-icons/fi';
import './Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalPurchases: 0,
    totalRevenue: 0,
    activePurchases: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [customersRes, purchasesRes, revenueRes, statusRes] = await Promise.all([
        axios.get('/api/customers'),
        axios.get('/api/purchases'),
        axios.get('/api/analytics/revenue'),
        axios.get('/api/analytics/status')
      ]);

      setStats({
        totalCustomers: customersRes.data.length,
        totalPurchases: purchasesRes.data.length,
        totalRevenue: revenueRes.data.total_revenue || 0,
        activePurchases: statusRes.data.active?.count || 0
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="container">
      <h1 className="page-title">Dashboard</h1>
      
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue">
            <FiUsers />
          </div>
          <div className="stat-content">
            <h3>Total Pelanggan</h3>
            <p className="stat-value">{stats.totalCustomers}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <FiShoppingCart />
          </div>
          <div className="stat-content">
            <h3>Total Pembelian</h3>
            <p className="stat-value">{stats.totalPurchases}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple">
            <FiDollarSign />
          </div>
          <div className="stat-content">
            <h3>Total Pendapatan</h3>
            <p className="stat-value">{formatCurrency(stats.totalRevenue)}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">
            <FiActivity />
          </div>
          <div className="stat-content">
            <h3>Pembelian Aktif</h3>
            <p className="stat-value">{stats.activePurchases}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;


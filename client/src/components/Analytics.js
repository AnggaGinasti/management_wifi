import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FiPrinter } from 'react-icons/fi';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import './Analytics.css';

const Analytics = () => {
  const [revenueStats, setRevenueStats] = useState(null);
  const [monthlyData, setMonthlyData] = useState([]);
  const [dailyData, setDailyData] = useState([]);
  const [statusStats, setStatusStats] = useState(null);
  const [topCustomers, setTopCustomers] = useState([]);
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    try {
      const [revenueRes, monthlyRes, dailyRes, statusRes, topCustomersRes] = await Promise.all([
        axios.get(`/api/analytics/revenue?start_date=${dateRange.start}&end_date=${dateRange.end}`),
        axios.get(`/api/analytics/revenue/monthly?year=${new Date().getFullYear()}`),
        axios.get(`/api/analytics/revenue/daily?start_date=${dateRange.start}&end_date=${dateRange.end}`),
        axios.get('/api/analytics/status'),
        axios.get('/api/analytics/top-customers?limit=10')
      ]);

      setRevenueStats(revenueRes.data);
      setMonthlyData(monthlyRes.data);
      setDailyData(dailyRes.data);
      setStatusStats(statusRes.data);
      setTopCustomers(topCustomersRes.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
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

  const formatMonthlyData = monthlyData.map(item => ({
    month: item.month,
    revenue: parseFloat(item.revenue) || 0,
    purchases: item.purchases || 0
  }));

  const formatDailyData = dailyData.map(item => ({
    date: new Date(item.date).toLocaleDateString('id-ID', { month: 'short', day: 'numeric' }),
    revenue: parseFloat(item.revenue) || 0,
    purchases: item.purchases || 0
  }));

  const handlePrint = async () => {
    try {
      const url = `/api/analytics/report?start_date=${dateRange.start}&end_date=${dateRange.end}`;
      console.log('Fetching report from:', url);
      
      const response = await axios.get(url);
      const reportData = response.data;
      
      if (!reportData) {
        throw new Error('No data received from server');
      }

      // Create print window
      const printWindow = window.open('', '_blank');
      const printDate = new Date().toLocaleString('id-ID', {
        dateStyle: 'long',
        timeStyle: 'short'
      });
      
      const periodText = reportData.period.start_date && reportData.period.end_date
        ? `${new Date(reportData.period.start_date).toLocaleDateString('id-ID')} - ${new Date(reportData.period.end_date).toLocaleDateString('id-ID')}`
        : 'Semua Waktu';

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Laporan Pendapatan - WiFi Management</title>
          <style>
            @media print {
              @page { margin: 1cm; }
            }
            body {
              font-family: Arial, sans-serif;
              padding: 20px;
              color: #333;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              border-bottom: 3px solid #3b82f6;
              padding-bottom: 20px;
            }
            .header h1 {
              margin: 0;
              color: #1e40af;
              font-size: 24px;
            }
            .header p {
              margin: 5px 0;
              color: #666;
            }
            .section {
              margin-bottom: 30px;
            }
            .section h2 {
              color: #1e40af;
              border-bottom: 2px solid #e5e7eb;
              padding-bottom: 10px;
              margin-bottom: 15px;
            }
            .summary-grid {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 15px;
              margin-bottom: 20px;
            }
            .summary-item {
              background: #f9fafb;
              padding: 15px;
              border-radius: 8px;
              border-left: 4px solid #3b82f6;
            }
            .summary-item strong {
              display: block;
              color: #6b7280;
              font-size: 12px;
              margin-bottom: 5px;
            }
            .summary-item span {
              display: block;
              color: #1f2937;
              font-size: 18px;
              font-weight: bold;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 15px;
            }
            th, td {
              padding: 12px;
              text-align: left;
              border-bottom: 1px solid #e5e7eb;
            }
            th {
              background-color: #f3f4f6;
              font-weight: 600;
              color: #374151;
            }
            tr:hover {
              background-color: #f9fafb;
            }
            .text-right {
              text-align: right;
            }
            .footer {
              margin-top: 40px;
              padding-top: 20px;
              border-top: 2px solid #e5e7eb;
              text-align: center;
              color: #6b7280;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>LAPORAN PENDAPATAN</h1>
            <p>WiFi Management System</p>
            <p>Periode: ${periodText}</p>
            <p>Dicetak pada: ${printDate}</p>
          </div>

          <div class="section">
            <h2>Ringkasan Pendapatan</h2>
            <div class="summary-grid">
              <div class="summary-item">
                <strong>Total Pendapatan</strong>
                <span>${formatCurrency(reportData.summary.total_revenue)}</span>
              </div>
              <div class="summary-item">
                <strong>Total Pembelian</strong>
                <span>${reportData.summary.total_purchases}</span>
              </div>
              <div class="summary-item">
                <strong>Total Pelanggan</strong>
                <span>${reportData.summary.total_customers}</span>
              </div>
              <div class="summary-item">
                <strong>Rata-rata per Pembelian</strong>
                <span>${formatCurrency(reportData.summary.average_price)}</span>
              </div>
              <div class="summary-item">
                <strong>Pembelian Aktif</strong>
                <span>${reportData.summary.active_purchases} (${formatCurrency(reportData.summary.active_revenue)})</span>
              </div>
              <div class="summary-item">
                <strong>Pembelian Kedaluwarsa</strong>
                <span>${reportData.summary.expired_purchases} (${formatCurrency(reportData.summary.expired_revenue)})</span>
              </div>
            </div>
          </div>

          <div class="section">
            <h2>Pendapatan Bulanan</h2>
            <table>
              <thead>
                <tr>
                  <th>Bulan</th>
                  <th class="text-right">Jumlah Pembelian</th>
                  <th class="text-right">Total Pendapatan</th>
                </tr>
              </thead>
              <tbody>
                ${reportData.monthly.length === 0 ? '<tr><td colspan="3" style="text-align: center;">Tidak ada data</td></tr>' : 
                  reportData.monthly.map(item => `
                    <tr>
                      <td>${item.month_name || item.month}</td>
                      <td class="text-right">${item.purchases}</td>
                      <td class="text-right">${formatCurrency(item.revenue)}</td>
                    </tr>
                  `).join('')
                }
              </tbody>
            </table>
          </div>

          <div class="section">
            <h2>Top 10 Pelanggan</h2>
            <table>
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Telepon</th>
                  <th class="text-right">Jumlah Pembelian</th>
                  <th class="text-right">Total Pengeluaran</th>
                </tr>
              </thead>
              <tbody>
                ${reportData.topCustomers.length === 0 ? '<tr><td colspan="4" style="text-align: center;">Tidak ada data</td></tr>' : 
                  reportData.topCustomers.map(customer => `
                    <tr>
                      <td>${customer.name}</td>
                      <td>${customer.phone || '-'}</td>
                      <td class="text-right">${customer.purchase_count}</td>
                      <td class="text-right">${formatCurrency(customer.total_spent)}</td>
                    </tr>
                  `).join('')
                }
              </tbody>
            </table>
          </div>

          <div class="footer">
            <p>Laporan ini dibuat secara otomatis oleh WiFi Management System</p>
          </div>

          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
        </html>
      `);
      printWindow.document.close();
    } catch (error) {
      console.error('Error generating report:', error);
      const errorMessage = error.response?.data?.error || error.response?.data?.details || error.message || 'Unknown error';
      const statusCode = error.response?.status || 'N/A';
      alert(`Error generating report (Status: ${statusCode}):\n${errorMessage}`);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="container">
      <div className="page-header">
        <h1 className="page-title">Analisis Pendapatan</h1>
        <button className="btn btn-primary" onClick={handlePrint}>
          <FiPrinter /> Cetak Laporan
        </button>
      </div>

      <div className="date-range-filter">
        <div className="form-group" style={{ marginBottom: 0, marginRight: '12px' }}>
          <label>Dari Tanggal</label>
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
          />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Sampai Tanggal</label>
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
          />
        </div>
      </div>

      {revenueStats && (
        <div className="stats-grid" style={{ marginBottom: '30px' }}>
          <div className="stat-card">
            <h3>Total Pendapatan</h3>
            <p className="stat-value-large">{formatCurrency(revenueStats.total_revenue || 0)}</p>
          </div>
          <div className="stat-card">
            <h3>Total Pembelian</h3>
            <p className="stat-value-large">{revenueStats.total_purchases || 0}</p>
          </div>
          <div className="stat-card">
            <h3>Rata-rata per Pembelian</h3>
            <p className="stat-value-large">{formatCurrency(revenueStats.average_revenue_per_purchase || 0)}</p>
          </div>
        </div>
      )}

      {statusStats && (
        <div className="card" style={{ marginBottom: '30px' }}>
          <h2>Statistik Status</h2>
          <div className="status-stats">
            <div className="status-item">
              <span className="status-label">Aktif:</span>
              <span className="status-value">
                {statusStats.active?.count || 0} pembelian 
                ({formatCurrency(statusStats.active?.total_revenue || 0)})
              </span>
            </div>
            <div className="status-item">
              <span className="status-label">Kedaluwarsa:</span>
              <span className="status-value">
                {statusStats.expired?.count || 0} pembelian 
                ({formatCurrency(statusStats.expired?.total_revenue || 0)})
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="charts-grid">
        <div className="card">
          <h2>Pendapatan Bulanan</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={formatMonthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Legend />
              <Bar dataKey="revenue" fill="#3b82f6" name="Pendapatan" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2>Pendapatan Harian (30 Hari Terakhir)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={formatDailyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Legend />
              <Line type="monotone" dataKey="revenue" stroke="#10b981" name="Pendapatan" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h2>Top 10 Pelanggan</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Telepon</th>
              <th>Jumlah Pembelian</th>
              <th>Total Pengeluaran</th>
            </tr>
          </thead>
          <tbody>
            {topCustomers.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ textAlign: 'center', padding: '40px' }}>
                  Tidak ada data
                </td>
              </tr>
            ) : (
              topCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td>{customer.name}</td>
                  <td>{customer.phone || '-'}</td>
                  <td>{customer.purchase_count}</td>
                  <td>{formatCurrency(customer.total_spent)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Analytics;


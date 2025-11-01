import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FiPlus, FiEdit, FiTrash2, FiFilter } from 'react-icons/fi';
import './Purchases.css';

const Purchases = () => {
  const [purchases, setPurchases] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [formData, setFormData] = useState({
    customer_id: '',
    price: '',
    active_period_days: '',
    start_date: '',
    start_time: ''
  });

  useEffect(() => {
    fetchData();
  }, [filterStatus]);

  const fetchData = async () => {
    try {
      const [purchasesRes, customersRes] = await Promise.all([
        axios.get(`/api/purchases${filterStatus ? `?status=${filterStatus}` : ''}`),
        axios.get('/api/customers')
      ]);
      setPurchases(purchasesRes.data);
      setCustomers(customersRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingPurchase) {
        await axios.put(`/api/purchases/${editingPurchase.id}`, formData);
      } else {
        await axios.post('/api/purchases', formData);
      }
      setShowModal(false);
      setEditingPurchase(null);
      setFormData({ customer_id: '', price: '', active_period_days: '', start_date: '', start_time: '' });
      fetchData();
    } catch (error) {
      alert(error.response?.data?.error || 'Error saving purchase');
    }
  };

  const handleEdit = (purchase) => {
    setEditingPurchase(purchase);
    setFormData({
      customer_id: purchase.customer_id,
      price: purchase.price,
      active_period_days: purchase.active_period_days,
      start_date: purchase.start_date,
      start_time: purchase.start_time || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus pembelian ini?')) {
      return;
    }
    try {
      await axios.delete(`/api/purchases/${id}`);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.error || 'Error deleting purchase');
    }
  };

  const openModal = () => {
    setEditingPurchase(null);
    setFormData({ customer_id: '', price: '', active_period_days: '', start_date: '', start_time: '' });
    setShowModal(true);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (date, time = null) => {
    if (!date) return '-';
    const dateObj = new Date(date);
    const formattedDate = dateObj.toLocaleDateString('id-ID');
    if (time) {
      return `${formattedDate} ${time}`;
    }
    return formattedDate;
  };

  const calculateDaysRemaining = (endDate, endTime = null) => {
    const now = new Date();
    let endDateTime;
    
    if (endTime) {
      endDateTime = new Date(`${endDate}T${endTime}`);
    } else {
      endDateTime = new Date(endDate);
      endDateTime.setHours(23, 59, 59, 999);
    }
    
    const diffTime = endDateTime - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="container">
      <div className="page-header">
        <h1 className="page-title">Pembelian</h1>
        <button className="btn btn-primary" onClick={openModal}>
          <FiPlus /> Tambah Pembelian
        </button>
      </div>

      <div className="filter-box">
        <FiFilter />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="expired">Kedaluwarsa</option>
        </select>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Pelanggan</th>
              <th>Harga</th>
              <th>Masa Aktif</th>
              <th>Tanggal & Jam Mulai</th>
              <th>Tanggal & Jam Berakhir</th>
              <th>Sisa Hari</th>
              <th>Status</th>
              <th>Dibuat Oleh</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {purchases.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '40px' }}>
                  Tidak ada data pembelian
                </td>
              </tr>
            ) : (
              purchases.map((purchase) => {
                const daysRemaining = calculateDaysRemaining(purchase.end_date, purchase.end_time);
                return (
                  <tr key={purchase.id}>
                    <td>{purchase.customer_name}</td>
                    <td>{formatCurrency(purchase.price)}</td>
                    <td>{purchase.active_period_days} hari</td>
                    <td>{formatDate(purchase.start_date, purchase.start_time)}</td>
                    <td>{formatDate(purchase.end_date, purchase.end_time)}</td>
                    <td>
                      {daysRemaining > 0 ? (
                        <span className="days-remaining">{daysRemaining} hari</span>
                      ) : (
                        <span className="days-expired">Kedaluwarsa</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${purchase.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                        {purchase.status === 'active' ? 'Aktif' : 'Kedaluwarsa'}
                      </span>
                    </td>
                    <td>{purchase.created_by_username}</td>
                    <td>
                      <button
                        className="btn-icon"
                        onClick={() => handleEdit(purchase)}
                        title="Edit"
                      >
                        <FiEdit />
                      </button>
                      <button
                        className="btn-icon btn-danger"
                        onClick={() => handleDelete(purchase.id)}
                        title="Hapus"
                      >
                        <FiTrash2 />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingPurchase ? 'Edit Pembelian' : 'Tambah Pembelian'}</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Pelanggan *</label>
                <select
                  value={formData.customer_id}
                  onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
                  required
                >
                  <option value="">Pilih Pelanggan</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Harga Beli (Rp) *</label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Masa Aktif (Hari) *</label>
                <input
                  type="number"
                  min="1"
                  value={formData.active_period_days}
                  onChange={(e) => setFormData({ ...formData, active_period_days: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Tanggal Mulai *</label>
                <input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Jam Mulai (Opsional)</label>
                <input
                  type="time"
                  value={formData.start_time}
                  onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                  placeholder="HH:MM"
                />
                <small style={{ display: 'block', marginTop: '5px', color: '#6b7280', fontSize: '12px' }}>
                  Jika diisi, jam berakhir akan sama dengan jam mulai
                </small>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingPurchase ? 'Update' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Purchases;


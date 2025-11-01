import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiHome, FiUsers, FiShoppingCart, FiBarChart2, FiUser, FiLogOut } from 'react-icons/fi';
import './Navbar.css';

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="navbar">
      <div className="navbar-header">
        <h2>WiFi Management</h2>
      </div>
      <ul className="navbar-menu">
        <li>
          <Link to="/dashboard" className={isActive('/dashboard') ? 'active' : ''}>
            <FiHome /> Dashboard
          </Link>
        </li>
        <li>
          <Link to="/customers" className={isActive('/customers') ? 'active' : ''}>
            <FiUsers /> Pelanggan
          </Link>
        </li>
        <li>
          <Link to="/purchases" className={isActive('/purchases') ? 'active' : ''}>
            <FiShoppingCart /> Pembelian
          </Link>
        </li>
        <li>
          <Link to="/analytics" className={isActive('/analytics') ? 'active' : ''}>
            <FiBarChart2 /> Analisis
          </Link>
        </li>
        {user?.role === 'superadmin' && (
          <li>
            <Link to="/users" className={isActive('/users') ? 'active' : ''}>
              <FiUser /> Pengguna
            </Link>
          </li>
        )}
      </ul>
      <div className="navbar-footer">
        <div className="user-info">
          <FiUser />
          <span>{user?.username}</span>
          <span className="role-badge">{user?.role}</span>
        </div>
        <button onClick={handleLogout} className="logout-btn">
          <FiLogOut /> Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;


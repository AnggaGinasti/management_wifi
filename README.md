# WiFi Customer Purchase Management System

Aplikasi web untuk pencatatan pembelian pelanggan WiFi dengan fitur manajemen harga beli, masa aktif, dan analisis pendapatan. Sistem dikelola oleh 2 jenis user: Superadmin dan Admin.

## Fitur

- ✅ Autentikasi pengguna dengan role Superadmin dan Admin
- ✅ Manajemen pelanggan (CRUD)
- ✅ Pencatatan pembelian dengan harga dan masa aktif
- ✅ Tracking status pembelian (Aktif/Kedaluwarsa)
- ✅ Analisis pendapatan dengan grafik
- ✅ Dashboard dengan statistik lengkap
- ✅ Manajemen pengguna (Superadmin only)

## Teknologi

- **Backend**: Node.js, Express.js, SQLite
- **Frontend**: React.js
- **Authentication**: JWT
- **Charts**: Recharts

## Instalasi

1. Install dependencies untuk backend dan frontend:
```bash
npm run install-all
```

2. Atau install secara terpisah:
```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
```

3. Buat file `.env` di root directory (opsional, sudah ada default values):
```
PORT=5000
NODE_ENV=development
JWT_SECRET=your-secret-key-change-in-production
```

4. Jalankan aplikasi:
```bash
# Development mode (backend + frontend concurrently)
npm run dev

# Atau jalankan terpisah:
npm run server    # Backend di port 5000
npm run client    # Frontend di port 3000
```

## Default Login

Saat pertama kali aplikasi dijalankan, akan dibuat default superadmin:
- **Username**: superadmin
- **Password**: admin123

**PENTING**: Ubah password default setelah login pertama kali!

## Struktur Database

- **users**: Data pengguna (superadmin, admin)
- **customers**: Data pelanggan
- **purchases**: Data pembelian dengan harga dan masa aktif

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Customers
- `GET /api/customers` - Get all customers
- `GET /api/customers/:id` - Get customer by ID
- `POST /api/customers` - Create customer
- `PUT /api/customers/:id` - Update customer
- `DELETE /api/customers/:id` - Delete customer

### Purchases
- `GET /api/purchases` - Get all purchases
- `GET /api/purchases/:id` - Get purchase by ID
- `POST /api/purchases` - Create purchase
- `PUT /api/purchases/:id` - Update purchase
- `DELETE /api/purchases/:id` - Delete purchase

### Analytics
- `GET /api/analytics/revenue` - Get revenue statistics
- `GET /api/analytics/revenue/monthly` - Get monthly revenue
- `GET /api/analytics/revenue/daily` - Get daily revenue
- `GET /api/analytics/status` - Get status statistics
- `GET /api/analytics/top-customers` - Get top customers

### Users (Superadmin only)
- `GET /api/users` - Get all users
- `POST /api/users` - Create user
- `PUT /api/users/:id/password` - Update user password
- `DELETE /api/users/:id` - Delete user

## License

ISC


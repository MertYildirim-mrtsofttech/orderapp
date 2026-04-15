// lib/db.js
import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'sql7.freesqldatabase.com',
  user: process.env.DB_USER || 'sql7772960',
  password: process.env.DB_PASSWORD || 'B8pcAEj6ZZ',
  database: process.env.DB_NAME || 'sql7772960',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

export async function executeQuery({ query, values = [] }) {
  try {
    const [results] = await pool.query(query, values);
    return results;
  } catch (error) {
    console.error('Veritabanı hatası:', error);
    throw error;
  }
}

// Veritabanı tablolarını oluşturma
export async function initDatabase() {
  try {
    // Kategoriler tablosu
    await executeQuery({
      query: `CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`
    });

    // Menü öğeleri tablosu
    await executeQuery({
      query: `CREATE TABLE IF NOT EXISTS menu_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        category_id INT,
        price DECIMAL(10, 2) NOT NULL,
        image_url VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id)
      )`
    });

    // Kullanıcılar tablosu
    await executeQuery({
      query: `CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('admin', 'customer') DEFAULT 'customer',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`
    });

    // Siparişler tablosu
    await executeQuery({
      query: `CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_name VARCHAR(100) NOT NULL,
        customer_surname VARCHAR(100) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        address TEXT NOT NULL,
        email VARCHAR(100),
        total_amount DECIMAL(10, 2) NOT NULL,
        status ENUM('pending', 'confirmed', 'delivered') DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`
    });

    // Sipariş öğeleri tablosu
    await executeQuery({
      query: `CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        menu_item_id INT NOT NULL,
        quantity INT NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id),
        FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
      )`
    });

    console.log('Veritabanı tabloları oluşturuldu.');
    
    // Admin kullanıcısı ekle (eğer yoksa)
    const adminExists = await executeQuery({
      query: 'SELECT * FROM users WHERE email = ? AND role = "admin"',
      values: ['admin@example.com']
    });
    
    if (adminExists.length === 0) {
      // bcrypt ile şifreyi hashleme
      const bcrypt = require('bcrypt');
      const hashedPassword = await bcrypt.hash('admin123', 10);
      
      await executeQuery({
        query: 'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        values: ['Admin', 'admin@example.com', hashedPassword, 'admin']
      });
      console.log('Admin kullanıcısı oluşturuldu.');
    }
    
  } catch (error) {
    console.error('Veritabanı başlatma hatası:', error);
    throw error;
  }
}
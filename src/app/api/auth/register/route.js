// app/api/auth/register/route.js
import { NextResponse } from 'next/server';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

export async function POST(request) {
  try {
    const { firstName, lastName, email, phone, address, password } = await request.json();
    
    // Input validation
    if (!firstName || !lastName || !email || !phone || !address || !password) {
      return NextResponse.json(
        { message: 'Tüm alanları doldurunuz.' },
        { status: 400 }
      );
    }
    
    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { message: 'Geçerli bir e-posta adresi giriniz.' },
        { status: 400 }
      );
    }
    
    // Create database connection
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    });
    
    // Check if user already exists
    const [existingUsers] = await connection.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    
    if (existingUsers.length > 0) {
      await connection.end();
      return NextResponse.json(
        { message: 'Bu e-posta adresi zaten kullanılıyor.' },
        { status: 409 }
      );
    }
    
    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Insert user into database
    await connection.execute(
      'INSERT INTO users (first_name, last_name, email, phone, address, password) VALUES (?, ?, ?, ?, ?, ?)',
      [firstName, lastName, email, phone, address, hashedPassword]
    );
    
    await connection.end();
    
    return NextResponse.json(
      { message: 'Kullanıcı başarıyla kaydedildi.' },
      { status: 201 }
    );
    
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { message: 'Sunucu hatası, lütfen daha sonra tekrar deneyin.' },
      { status: 500 }
    );
  }
}
// app/api/categories/route.js
import { NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

// Tüm kategorileri getir
export async function GET() {
  try {
    const categories = await executeQuery({
      query: 'SELECT * FROM categories',
      values: []
    });
    
    return NextResponse.json(categories);
  } catch (error) {
    console.error('Kategoriler alınırken hata:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Yeni kategori ekle
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ message: 'Yetkisiz erişim' }, { status: 401 });
    }
    
    const data = await request.json();
    const { name, description } = data;
    
    if (!name || name.trim() === '') {
      return NextResponse.json({ message: 'Kategori adı zorunludur' }, { status: 400 });
    }
    
    const result = await executeQuery({
      query: 'INSERT INTO categories (name, description) VALUES (?, ?)',
      values: [name.trim(), description || '']
    });
    
    const newCategory = {
      id: result.insertId,
      name: name.trim(),
      description: description || ''
    };
    
    return NextResponse.json(newCategory, { status: 201 });
  } catch (error) {
    console.error('Kategori eklenirken hata:', error);
    return NextResponse.json({ message: 'Kategori eklenirken bir hata oluştu', error: error.message }, { status: 500 });
  }
}
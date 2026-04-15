// app/api/categories/[id]/route.js (continued)
import { NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

// ID'ye göre kategori getir
export async function GET(request, { params }) {
  try {
    const id = params.id;
    
    const categories = await executeQuery({
      query: 'SELECT * FROM categories WHERE id = ?',
      values: [id]
    });
    
    if (!categories || categories.length === 0) {
      return NextResponse.json({ message: 'Kategori bulunamadı' }, { status: 404 });
    }
    
    return NextResponse.json(categories[0]);
  } catch (error) {
    console.error('Kategori alınırken hata:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Kategoriyi güncelle
export async function PUT(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ message: 'Yetkisiz erişim' }, { status: 401 });
    }
    
    const id = params.id;
    const data = await request.json();
    const { name, description } = data;
    
    if (!name || name.trim() === '') {
      return NextResponse.json({ message: 'Kategori adı zorunludur' }, { status: 400 });
    }
    
    // Önce kategorinin var olup olmadığını kontrol et
    const checkCategory = await executeQuery({
      query: 'SELECT * FROM categories WHERE id = ?',
      values: [id]
    });
    
    if (!checkCategory || checkCategory.length === 0) {
      return NextResponse.json({ message: 'Güncellenecek kategori bulunamadı' }, { status: 404 });
    }
    
    await executeQuery({
      query: 'UPDATE categories SET name = ?, description = ? WHERE id = ?',
      values: [name.trim(), description || '', id]
    });
    
    const updatedCategory = {
      id: parseInt(id),
      name: name.trim(),
      description: description || ''
    };
    
    return NextResponse.json(updatedCategory);
  } catch (error) {
    console.error('Kategori güncellenirken hata:', error);
    return NextResponse.json({ message: 'Kategori güncellenirken bir hata oluştu', error: error.message }, { status: 500 });
  }
}

// Kategoriyi sil
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ message: 'Yetkisiz erişim' }, { status: 401 });
    }
    
    const id = params.id;
    
    // Önce kategorinin var olup olmadığını kontrol et
    const checkCategory = await executeQuery({
      query: 'SELECT * FROM categories WHERE id = ?',
      values: [id]
    });
    
    if (!checkCategory || checkCategory.length === 0) {
      return NextResponse.json({ message: 'Silinecek kategori bulunamadı' }, { status: 404 });
    }
    
    // Kategoriyi sil
    await executeQuery({
      query: 'DELETE FROM categories WHERE id = ?',
      values: [id]
    });
    
    // Bu kategoriye ait menü öğelerini güncelleyerek kategori bağlantısını kaldır
    await executeQuery({
      query: 'UPDATE menu_items SET category_id = NULL WHERE category_id = ?',
      values: [id]
    });
    
    return NextResponse.json({ message: 'Kategori başarıyla silindi' });
  } catch (error) {
    console.error('Kategori silinirken hata:', error);
    return NextResponse.json({ message: 'Kategori silinirken bir hata oluştu', error: error.message }, { status: 500 });
  }
}
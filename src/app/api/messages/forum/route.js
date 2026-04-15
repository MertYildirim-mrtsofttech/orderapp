import { getServerSession } from 'next-auth/next';
import { NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

// Forum mesajlarını getir
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json({ message: 'Oturum bulunamadı!' }, { status: 401 });
    }
    
    const messages = await executeQuery({
      query: `
        SELECT fm.id, fm.message, fm.created_at, fm.image_path,
               u.id as user_id, u.first_name, u.last_name, u.email
        FROM forum_messages fm
        JOIN users u ON fm.user_id = u.id
        ORDER BY fm.created_at DESC
        LIMIT 50
      `,
      values: []
    });
    
    return NextResponse.json({ messages });
    
  } catch (error) {
    console.error('Forum mesajları alınırken hata:', error);
    return NextResponse.json({ 
      message: 'Forum mesajları alınırken bir hata oluştu', 
      error: error.message 
    }, { status: 500 });
  }
}

// Yeni forum mesajı gönder
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json({ message: 'Oturum bulunamadı!' }, { status: 401 });
    }
    
    const { message, imagePath } = await request.json();
    
    // Hem mesaj hem de resim olmadığında hata ver
    if ((!message || message.trim() === '') && !imagePath) {
      return NextResponse.json({ message: 'Mesaj veya resim gerekli!' }, { status: 400 });
    }
    
    // Kullanıcının ID'sini veritabanından al
    const users = await executeQuery({
      query: 'SELECT id FROM users WHERE email = ?',
      values: [session.user.email]
    });
    
    if (!users || users.length === 0) {
      return NextResponse.json({ message: 'Kullanıcı bulunamadı' }, { status: 404 });
    }
    
    const userId = users[0].id;
    
    // Mesajı veritabanına kaydet
    const result = await executeQuery({
      query: 'INSERT INTO forum_messages (user_id, message, image_path) VALUES (?, ?, ?)',
      values: [userId, message || null, imagePath || null]
    });
    
    return NextResponse.json({ 
      success: true, 
      message: 'Mesaj başarıyla gönderildi', 
      id: result.insertId 
    });
    
  } catch (error) {
    console.error('Forum mesajı gönderilirken hata:', error);
    return NextResponse.json({ 
      message: 'Forum mesajı gönderilirken bir hata oluştu', 
      error: error.message 
    }, { status: 500 });
  }
}
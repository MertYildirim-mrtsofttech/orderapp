// /app/api/messages/unread-counts/route.js

import { getServerSession } from 'next-auth/next';
import { NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

// Okunmamış mesaj sayılarını getir
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json({ message: 'Oturum bulunamadı!' }, { status: 401 });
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
    
    // Her kullanıcıdan gelen okunmamış mesaj sayısını getir
    const unreadCounts = await executeQuery({
      query: `
        SELECT sender_id, COUNT(*) as count
        FROM direct_messages
        WHERE receiver_id = ? AND is_read = FALSE
        GROUP BY sender_id
      `,
      values: [userId]
    });
    
    return NextResponse.json({ unreadCounts });
    
  } catch (error) {
    console.error('Okunmamış mesaj sayıları alınırken hata:', error);
    return NextResponse.json({ 
      message: 'Okunmamış mesaj sayıları alınırken bir hata oluştu', 
      error: error.message 
    }, { status: 500 });
  }
}
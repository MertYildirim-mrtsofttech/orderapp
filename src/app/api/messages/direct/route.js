import { getServerSession } from 'next-auth/next';
import { NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

// Özel mesajları getir
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json({ message: 'Oturum bulunamadı!' }, { status: 401 });
    }
    
    // URL'den receiverId parametresini al
    const url = new URL(request.url);
    const receiverId = url.searchParams.get('receiverId');
    
    if (!receiverId) {
      return NextResponse.json({ message: 'receiverId parametresi gerekli' }, { status: 400 });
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
    
    // İki kullanıcı arasındaki mesajları getir
    const messages = await executeQuery({
      query: `
        SELECT dm.id, dm.message, dm.is_read, dm.created_at, dm.image_path,
               dm.sender_id, u_sender.first_name as sender_first_name, u_sender.last_name as sender_last_name,
               dm.receiver_id, u_receiver.first_name as receiver_first_name, u_receiver.last_name as receiver_last_name
        FROM direct_messages dm
        JOIN users u_sender ON dm.sender_id = u_sender.id
        JOIN users u_receiver ON dm.receiver_id = u_receiver.id
        WHERE (dm.sender_id = ? AND dm.receiver_id = ?) OR (dm.sender_id = ? AND dm.receiver_id = ?)
        ORDER BY dm.created_at ASC
      `,
      values: [userId, receiverId, receiverId, userId]
    });
    
    // Okunmamış mesajları okundu olarak işaretle
    await executeQuery({
      query: 'UPDATE direct_messages SET is_read = TRUE WHERE receiver_id = ? AND sender_id = ? AND is_read = FALSE',
      values: [userId, receiverId]
    });

  
    
    return NextResponse.json({ messages });
    
  } catch (error) {
    console.error('Özel mesajlar alınırken hata:', error);
    return NextResponse.json({ 
      message: 'Özel mesajlar alınırken bir hata oluştu', 
      error: error.message 
    }, { status: 500 });
  }
}

// Yeni özel mesaj gönder
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json({ message: 'Oturum bulunamadı!' }, { status: 401 });
    }
    
    const { receiverId, message, imagePath } = await request.json();
    
    if (!receiverId) {
      return NextResponse.json({ message: 'receiverId gerekli' }, { status: 400 });
    }
    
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
    
    const senderId = users[0].id;
    
    // Alıcının var olup olmadığını kontrol et
    const receiverCheck = await executeQuery({
      query: 'SELECT id FROM users WHERE id = ?',
      values: [receiverId]
    });
    
    if (!receiverCheck || receiverCheck.length === 0) {
      return NextResponse.json({ message: 'Alıcı kullanıcı bulunamadı' }, { status: 404 });
    }
    
    // Mesajı veritabanına kaydet
    const result = await executeQuery({
      query: 'INSERT INTO direct_messages (sender_id, receiver_id, message, image_path) VALUES (?, ?, ?, ?)',
      values: [senderId, receiverId, message || null, imagePath || null]
    });
    
    return NextResponse.json({ 
      success: true, 
      message: 'Mesaj başarıyla gönderildi', 
      id: result.insertId 
    });
    
  } catch (error) {
    console.error('Özel mesaj gönderilirken hata:', error);
    return NextResponse.json({ 
      message: 'Özel mesaj gönderilirken bir hata oluştu', 
      error: error.message 
    }, { status: 500 });
  }
}
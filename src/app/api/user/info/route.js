// app/api/user/info/route.js
import { getServerSession } from 'next-auth/next';
import { NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

export async function GET() {
  try {
    // Get user session
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json({ message: 'Oturum bulunamadı!' }, { status: 401 });
    }
    
    // Fetch the latest user data from database
    const users = await executeQuery({
      query: 'SELECT id, email, first_name, last_name, phone, address, role FROM users WHERE email = ?',
      values: [session.user.email]
    });
    
    if (!users || users.length === 0) {
      return NextResponse.json({ message: 'Kullanıcı bulunamadı' }, { status: 404 });
    }
    
    const user = users[0];
    
    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: `${user.first_name} ${user.last_name}`,
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone,
        address: user.address,
        role: user.role
      }
    });
    
  } catch (error) {
    console.error('Kullanıcı bilgileri alınırken hata:', error);
    return NextResponse.json({ 
      message: 'Kullanıcı bilgileri alınırken bir hata oluştu', 
      error: error.message 
    }, { status: 500 });
  }
}
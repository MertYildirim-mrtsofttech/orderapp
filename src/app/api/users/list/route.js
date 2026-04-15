import { getServerSession } from 'next-auth/next';
import { NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json({ message: 'Oturum bulunamadı!' }, { status: 401 });
    }
    
    // Tüm kullanıcıları getir
    const users = await executeQuery({
      query: `
        SELECT id, email, first_name, last_name 
        FROM users 
        WHERE email != ?
        ORDER BY first_name, last_name
      `,
      values: [session.user.email]
    });
    
    return NextResponse.json({ users });
    
  } catch (error) {
    console.error('Kullanıcı listesi alınırken hata:', error);
    return NextResponse.json({ 
      message: 'Kullanıcı listesi alınırken bir hata oluştu', 
      error: error.message 
    }, { status: 500 });
  }
}
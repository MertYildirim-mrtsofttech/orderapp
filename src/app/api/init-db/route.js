// app/api/init-db/route.js
import { initDatabase } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    await initDatabase();
    return NextResponse.json({ message: 'Veritabanı başarıyla başlatıldı.' });
  } catch (error) {
    console.error('Veritabanı başlatma hatası:', error);
    return NextResponse.json(
      { error: 'Veritabanı başlatılırken bir hata oluştu.' }, 
      { status: 500 }
    );
  }
}
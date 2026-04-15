import { getServerSession } from 'next-auth/next';
import { NextResponse } from 'next/server';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { writeFile, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json({ message: 'Oturum bulunamadı!' }, { status: 401 });
    }
    
    // Form-data'dan dosyayı al
    const formData = await request.formData();
    const file = formData.get('file');
    
    if (!file) {
      return NextResponse.json({ message: 'Dosya gönderilmedi!' }, { status: 400 });
    }
    
    // Dosya türünü kontrol et
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ 
        message: 'Desteklenmeyen dosya türü! Sadece JPG, PNG, GIF ve WEBP formatları desteklenir.' 
      }, { status: 400 });
    }
    
    // Dosya boyutunu kontrol et (5MB limiti)
    const fileSizeInMB = file.size / (1024 * 1024);
    if (fileSizeInMB > 5) {
      return NextResponse.json({ 
        message: 'Dosya boyutu çok büyük! Maksimum 5MB olmalıdır.' 
      }, { status: 400 });
    }
    
    // Dosyayı kaydetmek için benzersiz bir isim oluştur
    const uniqueId = uuidv4();
    const fileExtension = file.type.split('/')[1];
    const fileName = `${uniqueId}.${fileExtension}`;
    
    // Dosya yolu oluştur
    const publicDirectory = join(process.cwd(), 'public');
    const uploadsDirectory = join(publicDirectory, 'uploads');
    const yearMonth = new Date().toISOString().slice(0, 7); // YYYY-MM formatında
    const targetDirectory = join(uploadsDirectory, yearMonth);
    const filePath = join(targetDirectory, fileName);
    
    // Dizinlerin varlığını kontrol et ve yoksa oluştur
    try {
      await mkdir(targetDirectory, { recursive: true });
    } catch (err) {
      if (err.code !== 'EEXIST') {
        throw err;
      }
    }
    
    // Dosyayı kaydet
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await writeFile(filePath, buffer);
    
    // Veritabanında kullanmak için göreceli yolu döndür
    const relativePath = `/uploads/${yearMonth}/${fileName}`;
    
    return NextResponse.json({ 
      success: true, 
      filePath: relativePath,
      message: 'Dosya başarıyla yüklendi' 
    });
    
  } catch (error) {
    console.error('Dosya yüklenirken hata:', error);
    return NextResponse.json({ 
      message: 'Dosya yüklenirken bir hata oluştu', 
      error: error.message 
    }, { status: 500 });
  }
}
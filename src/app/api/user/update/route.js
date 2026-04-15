// app/api/user/update/route.js
import { getServerSession } from 'next-auth/next';
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { executeQuery } from "@/lib/db";

// NextAuth yapılandırmasını içe aktarın
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

export async function PUT(request) {
  try {
    // Kullanıcı oturumunu kontrol et
    const session = await getServerSession(authOptions);
    
    if (!session) {
      console.log('Oturum bulunamadı');
      return NextResponse.json({ message: 'Oturum bulunamadı!' }, { status: 401 });
    }
    
    console.log('Aktif oturum bilgisi:', { email: session.user.email });
    
    // İstek gövdesini al
    const data = await request.json();
    console.log('Gelen güncelleme verileri:', data);
    
    // Kullanıcı JSON dosyasını okumak için dosya yolunu belirle
    const dataFilePath = path.join(process.cwd(), 'data', 'users.json');
    
    // Veri klasörünün varlığını kontrol et ve yoksa oluştur
    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    // Kullanıcılar dosyasının varlığını kontrol et ve yoksa oluştur
    if (!fs.existsSync(dataFilePath)) {
      fs.writeFileSync(dataFilePath, JSON.stringify([], null, 2));
    }
    
    // JSON dosyasını oku
    let users = [];
    try {
      const fileData = fs.readFileSync(dataFilePath, 'utf8');
      if (fileData.trim()) {
        users = JSON.parse(fileData);
      }
      console.log(`Toplam ${users.length} kullanıcı bulundu`);
    } catch (error) {
      console.error('Dosya okuma veya parse hatası:', error);
      return NextResponse.json({ 
        message: 'Kullanıcı verileri okunamadı!', 
        error: error.message 
      }, { status: 500 });
    }
    
    // Kullanıcının önceki email'ini saklayalım
    const oldEmail = session.user.email;
    
    // Email değişimi var mı kontrol et
    const emailChanged = data.email && data.email !== oldEmail;
    
    if (emailChanged) {
      // Yeni e-posta adresi başka bir kullanıcı tarafından kullanılıyor mu?
      const existingEmailUser = users.find(user => user.email === data.email);
      if (existingEmailUser) {
        return NextResponse.json({ 
          message: 'Bu e-posta adresi başka bir kullanıcı tarafından kullanılıyor!',
        }, { status: 400 });
      }
      
      // Veritabanında da kontrol et
      try {
        const existingUsers = await executeQuery({
          query: 'SELECT * FROM users WHERE email = ? AND email != ?',
          values: [data.email, oldEmail]
        });
        
        if (existingUsers.length > 0) {
          return NextResponse.json({ 
            message: 'Bu e-posta adresi başka bir kullanıcı tarafından kullanılıyor!',
          }, { status: 400 });
        }
      } catch (dbError) {
        console.error('Veritabanı email kontrolü hatası:', dbError);
      }
    }
    
    // Kullanıcıyı e-posta adresine göre bul
    const userIndex = users.findIndex(user => user.email === oldEmail);
    
    console.log('Kullanıcı bulundu mu?', userIndex !== -1 ? 'Evet' : 'Hayır');
    
    if (userIndex === -1) {
      // Kullanıcı bulunamadıysa yeni bir kullanıcı kaydı oluştur
      console.log('Kullanıcı bulunamadı, yeni kullanıcı oluşturuluyor');
      
      const newUser = {
        id: Date.now().toString(),
        email: data.email || oldEmail,
        first_name: data.first_name || '',
        last_name: data.last_name || '',
        phone: data.phone || '',
        address: data.address || '',
        createdAt: new Date().toISOString(),
      };
      
      // Şifre eklemesi
      if (data.newPassword) {
        newUser.password = await bcrypt.hash(data.newPassword, 10);
      }
      
      users.push(newUser);
      
      // Güncellenmiş kullanıcı listesini dosyaya yaz
      fs.writeFileSync(dataFilePath, JSON.stringify(users, null, 2));
      
      // Veritabanını da güncelle
      try {
        // Veritabanında kullanıcı var mı kontrol et
        const dbUsers = await executeQuery({
          query: 'SELECT * FROM users WHERE email = ?',
          values: [oldEmail]
        });
        
        if (dbUsers.length === 0) {
          // Kullanıcı veritabanında yoksa ekle
          await executeQuery({
            query: 'INSERT INTO users (email, first_name, last_name, phone, address, password, role) VALUES (?, ?, ?, ?, ?, ?, ?)',
            values: [
              newUser.email,
              newUser.first_name,
              newUser.last_name,
              newUser.phone,
              newUser.address,
              newUser.password,
              'user'
            ]
          });
        } else {
          // Kullanıcı veritabanında varsa güncelle
          await executeQuery({
            query: 'UPDATE users SET first_name = ?, last_name = ?, phone = ?, address = ? WHERE email = ?',
            values: [
              newUser.first_name,
              newUser.last_name,
              newUser.phone,
              newUser.address,
              oldEmail
            ]
          });
          
          // Email değiştiyse güncelle
          if (emailChanged) {
            await executeQuery({
              query: 'UPDATE users SET email = ? WHERE email = ?',
              values: [newUser.email, oldEmail]
            });
            console.log('Email veritabanında güncellendi:', newUser.email);
          }
          
          // Şifre değiştiyse güncelle
          if (newUser.password) {
            await executeQuery({
              query: 'UPDATE users SET password = ? WHERE email = ?',
              values: [newUser.password, emailChanged ? newUser.email : oldEmail]
            });
          }
        }
        
        console.log('Veritabanında kullanıcı oluşturuldu veya güncellendi');
      } catch (dbError) {
        console.error('Veritabanı işlem hatası:', dbError);
        // JSON güncellendi, veritabanı hatası olsa bile devam et
      }
      
      return NextResponse.json({ 
        message: 'Yeni kullanıcı kaydı oluşturuldu',
        user: {
          email: newUser.email,
          first_name: newUser.first_name,
          last_name: newUser.last_name,
          phone: newUser.phone,
          address: newUser.address
        },
        requireRelogin: emailChanged || !!data.newPassword
      });
    }
    
    // Kullanıcı varsa bilgilerini güncelle
    const updatedUser = { ...users[userIndex] };
    
    // Temel alanları güncelle
    updatedUser.first_name = data.first_name || updatedUser.first_name || '';
    updatedUser.last_name = data.last_name || updatedUser.last_name || '';
    updatedUser.phone = data.phone || updatedUser.phone || '';
    updatedUser.address = data.address || updatedUser.address || '';
    updatedUser.updatedAt = new Date().toISOString();
    
    // Email değişimi varsa güncelle
    if (emailChanged) {
      updatedUser.email = data.email;
      console.log('Email güncellendi:', oldEmail, '->', data.email);
    }
    
    // Şifre değiştirilmesi gerekiyor mu?
    let passwordChanged = false;
    
    // Şifre değişikliği yapılacaksa
    if (data.newPassword && data.currentPassword) {
      try {
        // Kullanıcının mevcut şifresi varsa kontrol et
        if (updatedUser.password) {
          const isPasswordValid = await bcrypt.compare(data.currentPassword, updatedUser.password);
          
          if (!isPasswordValid) {
            console.log('Mevcut şifre doğrulanamadı');
            return NextResponse.json({ message: 'Mevcut şifre hatalı!' }, { status: 400 });
          }
        }
        
        // Yeni şifreyi hashle ve güncelle
        updatedUser.password = await bcrypt.hash(data.newPassword, 10);
        passwordChanged = true;
        console.log('Şifre güncellendi');
      } catch (error) {
        console.error('Şifre işlemi hatası:', error);
        return NextResponse.json({ 
          message: 'Şifre güncellenirken bir hata oluştu!',
          error: error.message 
        }, { status: 500 });
      }
    }
    
    // Güncellenmiş kullanıcıyı listeye ekle
    users[userIndex] = updatedUser;
    
    // Güncellenmiş listeyi dosyaya yaz
    try {
      fs.writeFileSync(dataFilePath, JSON.stringify(users, null, 2));
      console.log('Kullanıcı bilgileri JSON dosyasında başarıyla güncellendi');
    } catch (error) {
      console.error('Dosya yazma hatası:', error);
      return NextResponse.json({ 
        message: 'Dosya yazılırken bir hata oluştu!',
        error: error.message 
      }, { status: 500 });
    }
    
    // Veritabanında kullanıcıyı güncelle
    try {
      // Temel bilgileri güncelle
      await executeQuery({
        query: 'UPDATE users SET first_name = ?, last_name = ?, phone = ?, address = ? WHERE email = ?',
        values: [
          updatedUser.first_name,
          updatedUser.last_name,
          updatedUser.phone,
          updatedUser.address,
          oldEmail // ESKİ email ile güncelleme yapıyoruz
        ]
      });
      
      // Email değiştiyse güncelle
      if (emailChanged) {
        await executeQuery({
          query: 'UPDATE users SET email = ? WHERE email = ?',
          values: [updatedUser.email, oldEmail]
        });
        console.log('Email veritabanında güncellendi:', updatedUser.email);
      }
      
      // Şifre değiştiyse güncelle
      if (passwordChanged) {
        await executeQuery({
          query: 'UPDATE users SET password = ? WHERE email = ?',
          values: [updatedUser.password, emailChanged ? updatedUser.email : oldEmail]
        });
      }
      
      console.log('Veritabanında kullanıcı güncellendi');
    } catch (dbError) {
      console.error('Veritabanı güncelleme hatası:', dbError);
      // JSON güncellendi, veritabanı hatası olsa bile devam et
    }
    
    return NextResponse.json({ 
      message: 'Kullanıcı bilgileri başarıyla güncellendi.',
      user: {
        email: updatedUser.email,
        first_name: updatedUser.first_name,
        last_name: updatedUser.last_name,
        phone: updatedUser.phone,
        address: updatedUser.address
      },
      requireRelogin: emailChanged || passwordChanged
    });
    
  } catch (error) {
    console.error('Genel hata:', error);
    return NextResponse.json({ 
      message: 'Bir hata oluştu', 
      error: error.message 
    }, { status: 500 });
  }
}
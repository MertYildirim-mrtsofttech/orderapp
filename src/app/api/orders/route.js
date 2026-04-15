// app/api/orders/route.js
import { executeQuery } from "@/lib/db";
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(request) {
  try {
    const { customerInfo, cartItems, totalAmount } = await request.json();
    
    if (!customerInfo || !cartItems || cartItems.length === 0) {
      return NextResponse.json({ error: "Geçersiz sipariş bilgileri" }, { status: 400 });
    }

    const { firstName, lastName, phone, address, email } = customerInfo;
    
    // Siparişi kaydet
    let orderId;
    try {
      const orderResult = await executeQuery({
        query: `
          INSERT INTO orders (customer_name, customer_surname, phone, address, email, total_amount, created_at)
          VALUES (?, ?, ?, ?, ?, ?, NOW())
        `,
        values: [firstName, lastName, phone, address, email, totalAmount]
      });
      
      orderId = orderResult.insertId;
      
      // Sipariş öğelerini kaydet
      for (const item of cartItems) {
        await executeQuery({
          query: `
            INSERT INTO order_items (order_id, menu_item_id, quantity, price)
            VALUES (?, ?, ?, ?)
          `,
          values: [orderId, item.id, item.quantity, item.price]
        });
      }
    } catch (dbError) {
      console.error("Veritabanı hatası:", dbError);
      return NextResponse.json({ error: "Veritabanı hatası: " + dbError.message }, { status: 500 });
    }
    
    // E-posta gönder
    try {
      await sendOrderEmails(email, orderId, customerInfo, cartItems, totalAmount);
      console.log("E-postalar başarıyla gönderildi!");
    } catch (emailError) {
      console.error("E-posta gönderme hatası:", emailError);
      // E-posta hatası sipariş kaydını engellemeyecek, sadece loglayacağız
      // Hata detaylarını dönüşte belirtelim
      return NextResponse.json({ 
        success: true,
        orderId,
        warning: "Sipariş kaydedildi fakat e-posta gönderilemedi: " + emailError.message
      }, { status: 201 });
    }
    
    return NextResponse.json({ 
      success: true,
      orderId
    }, { status: 201 });
  } catch (error) {
    console.error("Sipariş oluşturma hatası:", error);
    return NextResponse.json({ error: "Sipariş oluşturulamadı: " + error.message }, { status: 500 });
  }
}

async function sendOrderEmails(customerEmail, orderId, customerInfo, cartItems, totalAmount) {
  // Çevre değişkenleri kontrolü
  if (!process.env.EMAIL_SERVER || !process.env.EMAIL_PORT || 
      !process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    throw new Error("E-posta yapılandırması eksik");
  }

  // E-posta HTML içeriğini oluştur
  const emailHtml = createOrderEmailHtml(orderId, customerInfo, cartItems, totalAmount);
  
  // Nodemailer transporter oluştur - Gmail için özel ayarlar
  const transporter = nodemailer.createTransport({
    service: 'gmail',  // Gmail için özel service kullan
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD // Uygulama şifresi olmalı
    },
    tls: {
      rejectUnauthorized: false // Bazı sunucularda SSL sertifikası sorunlarını önler
    }
  });
  
  // Transporter test et
  try {
    await transporter.verify();
    console.log("SMTP sunucusuna bağlantı başarılı");
  } catch (error) {
    console.error("SMTP bağlantı hatası:", error);
    throw new Error("E-posta sunucusuna bağlanılamadı: " + error.message);
  }
  
  // İki e-posta gönder - biri müşteriye, biri işletmeye
  try {
    // 1. Müşteriye e-posta gönder
    if (customerEmail) {
      await transporter.sendMail({
        from: `"Yemek Sipariş" <${process.env.EMAIL_USER}>`,
        to: customerEmail,
        subject: `Sipariş Onayı #${orderId}`,
        html: emailHtml
      });
      console.log(`Müşteriye e-posta gönderildi: ${customerEmail}`);
    }
    
    // 2. İşletmeye e-posta gönder (kendimize kopya)
    await transporter.sendMail({
      from: `"Yemek Sipariş" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER, // İşletme e-postası (otomasyonkurs@gmail.com)
      subject: `YENİ SİPARİŞ #${orderId} - ${customerInfo.firstName} ${customerInfo.lastName}`,
      html: emailHtml,
      replyTo: customerEmail || process.env.EMAIL_USER
    });
    console.log(`İşletmeye e-posta gönderildi: ${process.env.EMAIL_USER}`);
  } catch (error) {
    console.error("E-posta gönderme hatası:", error);
    throw error;
  }
}

// E-posta HTML içeriğini oluşturan yardımcı fonksiyon
function createOrderEmailHtml(orderId, customerInfo, cartItems, totalAmount) {
  // Siparişin HTML içeriğini oluştur
  let itemsHtml = '';
  cartItems.forEach(item => {
    itemsHtml += `
      <tr>
        <td>${item.name}</td>
        <td>${item.quantity}</td>
        <td>${item.price} TL</td>
        <td>${(item.quantity * item.price).toFixed(2)} TL</td>
      </tr>
    `;
  });
  
  return `
    <h2>Sipariş Onayı</h2>
    <p>Sayın ${customerInfo.firstName} ${customerInfo.lastName},</p>
    <p>Siparişiniz başarıyla alınmıştır. Sipariş numaranız: #${orderId}</p>
    
    <h3>Sipariş Bilgileri</h3>
    <p>
      <strong>Ad Soyad:</strong> ${customerInfo.firstName} ${customerInfo.lastName}<br>
      <strong>E-posta:</strong> ${customerInfo.email || "Belirtilmedi"}<br>
      <strong>Adres:</strong> ${customerInfo.address}<br>
      <strong>Telefon:</strong> ${customerInfo.phone}
    </p>
    
    <h3>Sipariş Detayları</h3>
    <table border="1" cellpadding="5" style="border-collapse: collapse;">
      <tr>
        <th>Ürün</th>
        <th>Adet</th>
        <th>Birim Fiyat</th>
        <th>Toplam</th>
      </tr>
      ${itemsHtml}
      <tr>
        <td colspan="3" align="right"><strong>Genel Toplam:</strong></td>
        <td><strong>${totalAmount.toFixed(2)} TL</strong></td>
      </tr>
    </table>
    
    <p>Bizi tercih ettiğiniz için teşekkür ederiz!</p>
  `;
}
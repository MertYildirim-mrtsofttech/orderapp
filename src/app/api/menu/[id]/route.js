import { NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db'; // Veritabanı bağlantısı

// DELETE: Menüyü silmek için
export async function DELETE(request, { params }) {
  try {
    const { id } = params;
    
    // ID'nin geçerli olup olmadığını kontrol et
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Geçersiz menü ID' },
        { status: 400 }
      );
    }
    // Menü öğesini veritabanından sil
    const result = await executeQuery({
      query: 'DELETE FROM menu_items WHERE id = ?',
      values: [id],
    });
    // Eğer etkilenen satır yoksa, menü öğesi bulunamadı
    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: 'Menü öğesi bulunamadı' },
        { status: 404 }
      );
    }
    // Silme işlemi başarılı
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Menü öğesi silinirken hata oluştu:', error);
    
    // Hata yanıtı döndür
    return NextResponse.json(
      { error: 'Menü öğesi silinirken bir hata oluştu' },
      { status: 500 }
    );
  }
}

// PUT: Menü öğesini güncellemek için
export async function PUT(request, { params }) {
  try {
    const { id } = params;
    
    // ID'nin geçerli olup olmadığını kontrol et
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Geçersiz menü ID' },
        { status: 400 }
      );
    }

    // Request body'den güncellenecek verileri al
    const { name, description, category_id, price, image_url } = await request.json();
    
    // Validasyon
    if (!name || !category_id || !price || isNaN(parseFloat(price))) {
      return NextResponse.json(
        { error: 'Geçersiz veri formatı. İsim, kategori ve fiyat gereklidir.' },
        { status: 400 }
      );
    }

    // Menü öğesini veritabanında güncelle
    const result = await executeQuery({
      query: `UPDATE menu_items 
              SET name = ?, description = ?, category_id = ?, 
                  price = ?, image_url = ?, updated_at = NOW() 
              WHERE id = ?`,
      values: [name, description, category_id, parseFloat(price), image_url, id],
    });

    // Eğer etkilenen satır yoksa, menü öğesi bulunamadı
    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: 'Güncellenecek menü öğesi bulunamadı' },
        { status: 404 }
      );
    }

    // Güncelleme başarılı - güncellenmiş öğeyi getir
    const updatedItem = await executeQuery({
      query: `SELECT m.*, c.name as category_name 
              FROM menu_items m 
              LEFT JOIN categories c ON m.category_id = c.id 
              WHERE m.id = ?`,
      values: [id],
    });

    // Güncellenmiş öğeyi döndür
    return NextResponse.json(updatedItem[0] || {});
  } catch (error) {
    console.error('Menü öğesi güncellenirken hata oluştu:', error);
    
    // Hata yanıtı döndür
    return NextResponse.json(
      { error: 'Menü öğesi güncellenirken bir hata oluştu: ' + error.message },
      { status: 500 }
    );
  }
}
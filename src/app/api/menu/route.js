// app/api/menu/route.js
import { executeQuery } from "@/lib/db";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";

export async function GET() {
  try {
    const menuItems = await executeQuery({
      query: `
        SELECT m.*, c.name as category_name 
        FROM menu_items m 
        LEFT JOIN categories c ON m.category_id = c.id
      `
    });
    
    return NextResponse.json(menuItems);
  } catch (error) {
    console.error("Menü getirme hatası:", error);
    return NextResponse.json({ error: "Menü öğeleri alınamadı" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "İzin reddedildi" }, { status: 403 });
    }

    const { name, description, category_id, price, image_url } = await request.json();
    
    if (!name || !price) {
      return NextResponse.json({ error: "Ad ve fiyat zorunludur" }, { status: 400 });
    }

    const result = await executeQuery({
      query: `
        INSERT INTO menu_items (name, description, category_id, price, image_url)
        VALUES (?, ?, ?, ?, ?)
      `,
      values: [name, description, category_id, price, image_url]
    });
    
    return NextResponse.json({ 
      id: result.insertId,
      name, 
      description, 
      category_id, 
      price, 
      image_url 
    }, { status: 201 });
  } catch (error) {
    console.error("Menü ekleme hatası:", error);
    return NextResponse.json({ error: "Menü öğesi eklenemedi" }, { status: 500 });
  }
}

// app/api/menu/[id]/route.js - Bu dosyayı ayrıca oluşturun
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "İzin reddedildi" }, { status: 403 });
    }

    const { id } = params;
    
    // Menü öğesinin mevcut olup olmadığını kontrol et
    const menuItem = await executeQuery({
      query: "SELECT * FROM menu_items WHERE id = ?",
      values: [id]
    });
    
    if (menuItem.length === 0) {
      return NextResponse.json({ error: "Menü öğesi bulunamadı" }, { status: 404 });
    }
    
    await executeQuery({
      query: "DELETE FROM menu_items WHERE id = ?",
      values: [id]
    });
    
    return NextResponse.json({ message: "Menü öğesi silindi" });
  } catch (error) {
    console.error("Menü silme hatası:", error);
    return NextResponse.json({ error: "Menü öğesi silinemedi" }, { status: 500 });
  }
}
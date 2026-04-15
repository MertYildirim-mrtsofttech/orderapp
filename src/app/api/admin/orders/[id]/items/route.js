// app/api/admin/orders/[id]/items/route.js
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { executeQuery } from "@/lib/db";

export async function GET(req, { params }) {
  const session = await getServerSession(authOptions);
  
  if (!session || session.user.role !== "admin") {
    return new Response(JSON.stringify({ message: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  
  // Since this is a dynamic route that requires params to be awaited
  const resolvedParams = await Promise.resolve(params);
  const orderId = resolvedParams.id;
  
  try {
    // Use JOIN to get data from both tables
    const orderItems = await executeQuery({
      query: `
        SELECT 
          oi.id,
          oi.order_id,
          oi.menu_item_id,
          oi.quantity,
          oi.price,
          mi.id AS menu_item_id,
          mi.name,
          mi.description,
          mi.price AS menu_price,
          mi.image_url
        FROM 
          order_items oi
        JOIN 
          menu_items mi ON oi.menu_item_id = mi.id
        WHERE 
          oi.order_id = ?
      `,
      values: [parseInt(orderId)]
    });
    
    // Format the response to have menu_item as a nested object
    const formattedOrderItems = orderItems.map(item => {
      return {
        id: item.id,
        order_id: item.order_id,
        menu_item_id: item.menu_item_id,
        quantity: item.quantity,
        price: item.price,
        menu_item: {
          id: item.menu_item_id,
          name: item.name,
          description: item.description,
          price: item.menu_price,
          image_url: item.image_url
        }
      };
    });
    
    return new Response(JSON.stringify(formattedOrderItems), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching order items:", error);
    return new Response(JSON.stringify({ 
      message: "Failed to fetch order items", 
      error: error.message 
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
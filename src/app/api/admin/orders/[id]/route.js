// app/api/admin/orders/[id]/route.js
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
  
  const resolvedParams = await Promise.resolve(params);
  const orderId = resolvedParams.id;
  
  try {
    const [order] = await executeQuery({
      query: `
        SELECT 
          id,
          customer_name,
          customer_surname,
          email,
          phone,
          address,
          status,
          total_amount,
          created_at
        FROM orders
        WHERE id = ?
      `,
      values: [parseInt(orderId)]
    });
    
    if (!order) {
      return new Response(JSON.stringify({ message: "Order not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    return new Response(JSON.stringify(order), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching order:", error);
    return new Response(JSON.stringify({ 
      message: "Failed to fetch order", 
      error: error.message 
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
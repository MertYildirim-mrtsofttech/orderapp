// app/api/admin/orders/[id]/status/route.js
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { executeQuery } from "@/lib/db";

export async function PATCH(req, { params }) {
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
    // Parse the request body
    const body = await req.json();
    const { status } = body;
    
    // Validate status
    if (!status || !['pending', 'approved', 'delivered', 'cancelled'].includes(status)) {
      return new Response(JSON.stringify({ 
        message: "Invalid status provided" 
      }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    // Update the order status without updated_at field
    await executeQuery({
      query: `
        UPDATE orders
        SET status = ?
        WHERE id = ?
      `,
      values: [status, parseInt(orderId)]
    });
    
    return new Response(JSON.stringify({ 
      message: "Order status updated successfully",
      orderId,
      status
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    return new Response(JSON.stringify({ 
      message: "Failed to update order status", 
      error: error.message 
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
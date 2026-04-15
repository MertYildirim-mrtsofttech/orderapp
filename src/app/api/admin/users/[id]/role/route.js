// app/api/admin/users/[id]/role/route.js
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
  
  const { id } = params;
  
  // Check if trying to change own role
  if (session.user.id === id) {
    return new Response(JSON.stringify({ message: "You cannot change your own admin status" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  
  const { role } = await req.json();
  
  if (role !== "admin" && role !== "user") {
    return new Response(JSON.stringify({ message: "Invalid role" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  
  try {
    const result = await executeQuery({
      query: 'UPDATE users SET role = ? WHERE id = ?',
      values: [role, parseInt(id)]
    });
    
    if (result.affectedRows === 0) {
      return new Response(JSON.stringify({ message: "User not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    // Fetch the updated user to return in the response
    const users = await executeQuery({
      query: 'SELECT id, email, first_name, last_name, phone, address, role, created_at FROM users WHERE id = ?',
      values: [parseInt(id)]
    });
    
    const updatedUser = users[0];
    
    return new Response(JSON.stringify(updatedUser), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error updating user role:", error);
    return new Response(JSON.stringify({ message: "Failed to update user role" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
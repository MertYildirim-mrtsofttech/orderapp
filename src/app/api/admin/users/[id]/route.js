// app/api/admin/users/[id]/route.js
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { executeQuery } from "@/lib/db"; // Assuming executeQuery is a function to run SQL queries

export async function DELETE(req, { params }) {
  const session = await getServerSession(authOptions);
  
  if (!session || session.user.role !== "admin") {
    return new Response(JSON.stringify({ message: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  
  const { id } = params;
  
  // Check if trying to delete self
  if (session.user.id === id) {
    return new Response(JSON.stringify({ message: "You cannot delete your own account" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  
  try {
    // Delete user by ID using raw SQL
    const result = await executeQuery({
      query: 'DELETE FROM users WHERE id = ?',
      values: [parseInt(id)],
    });
    
    if (result.affectedRows === 0) {
      return new Response(JSON.stringify({ message: "User not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    return new Response(JSON.stringify({ message: "User deleted successfully" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error deleting user:", error);
    return new Response(JSON.stringify({ message: "Failed to delete user" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

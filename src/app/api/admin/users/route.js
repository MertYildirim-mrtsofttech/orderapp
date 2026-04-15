// app/api/admin/users/route.js
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { executeQuery } from "@/lib/db";

export async function GET(req) {
  const session = await getServerSession(authOptions);
  
  if (!session || session.user.role !== "admin") {
    return new Response(JSON.stringify({ message: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  
  try {
    const users = await executeQuery({
      query: `
        SELECT 
          id, 
          email, 
          first_name, 
          last_name, 
          phone, 
          address, 
          role, 
          created_at
        FROM users
        ORDER BY created_at DESC
      `,
      values: []
    });
    
    return new Response(JSON.stringify(users), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    return new Response(JSON.stringify({ message: "Failed to fetch users" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
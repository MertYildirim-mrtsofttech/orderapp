// app/api/admin/change-email/route.js
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { executeQuery } from "@/lib/db";
import bcrypt from "bcrypt";

export async function POST(req) {
  const session = await getServerSession(authOptions);
  
  if (!session || session.user.role !== "admin") {
    return new Response(JSON.stringify({ message: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  
  const { currentPassword, newEmail } = await req.json();
  
  if (!currentPassword || !newEmail) {
    return new Response(JSON.stringify({ message: "Missing required fields" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  
  try {
    // Find the user
    const users = await executeQuery({
      query: 'SELECT * FROM users WHERE id = ?',
      values: [session.user.id]
    });
    
    const user = users[0];
    
    if (!user) {
      return new Response(JSON.stringify({ message: "User not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    // Check current password
    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    
    if (!isPasswordValid) {
      return new Response(JSON.stringify({ message: "Current password is incorrect" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    // Check if email is already used
    const existingUsers = await executeQuery({
      query: 'SELECT id FROM users WHERE email = ?',
      values: [newEmail]
    });
    
    if (existingUsers.length > 0 && existingUsers[0].id !== session.user.id) {
      return new Response(JSON.stringify({ message: "Email is already in use" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    // Update email
    await executeQuery({
      query: 'UPDATE users SET email = ? WHERE id = ?',
      values: [newEmail, session.user.id]
    });
    
    return new Response(JSON.stringify({ message: "Email updated successfully" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error updating email:", error);
    return new Response(JSON.stringify({ message: "Failed to update email" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }  
}
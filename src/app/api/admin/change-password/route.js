// app/api/admin/change-password/route.js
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
  
  const { currentPassword, newPassword } = await req.json();
  
  if (!currentPassword || !newPassword) {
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
    
    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // Update password
    await executeQuery({
      query: 'UPDATE users SET password = ? WHERE id = ?',
      values: [hashedPassword, session.user.id]
    });
    
    return new Response(JSON.stringify({ message: "Password updated successfully" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error updating password:", error);
    return new Response(JSON.stringify({ message: "Failed to update password" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
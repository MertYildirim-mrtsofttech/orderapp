// app/api/auth/[...nextauth]/route.js
import NextAuth from "next-auth/next";
import CredentialsProvider from "next-auth/providers/credentials";
import { executeQuery } from "@/lib/db";
import bcrypt from "bcrypt";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "E-posta", type: "email" },
        password: { label: "Şifre", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }
        try {
          // For admin login
          if (credentials.isAdmin === 'true') {
            const users = await executeQuery({
              query: 'SELECT * FROM users WHERE email = ? AND role = "admin"',
              values: [credentials.email]
            });
            
            const user = users[0];
            if (!user) {
              return null;
            }
            
            const passwordMatch = await bcrypt.compare(credentials.password, user.password);
            if (!passwordMatch) {
              return null;
            }
            
            return {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role
            };
          } 
          // For regular user login
          else {
            const users = await executeQuery({
              query: 'SELECT * FROM users WHERE email = ?',
              values: [credentials.email]
            });
            
            const user = users[0];
            if (!user) {
              return null;
            }
            
            const passwordMatch = await bcrypt.compare(credentials.password, user.password);
            if (!passwordMatch) {
              return null;
            }
            
            return {
              id: user.id,
              name: `${user.first_name} ${user.last_name}`,
              email: user.email,
              role: user.role || 'user',
              address: user.address,
              phone: user.phone
            };
          }
        } catch (error) {
          console.error("Authorization error:", error);
          return null;
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.address = user.address;
        token.phone = user.phone;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.address = token.address;
        session.user.phone = token.phone;
      }
      return session;
    }
  },
  pages: {
    signIn: "/login", // Admin login is still at /login
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 gün
  },
  secret: process.env.NEXTAUTH_SECRET || "gizli-anahtar"
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
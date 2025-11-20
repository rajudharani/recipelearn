import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import clientPromise from "@/lib/mongodb";
import { compare } from "bcrypt";
import { ObjectId } from "mongodb";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role?: "admin" | "user" | "approved";
      approved?: boolean;
      approvalRequested?: boolean;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: "admin" | "user" | "approved";
    approved?: boolean;
    approvalRequested?: boolean;
  }
}

export const authOptions: NextAuthOptions = {
  adapter: MongoDBAdapter(clientPromise),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
          scope: "openid email profile",
        },
      },
      profile(profile) {
        return {
          id: profile.sub,
          name: profile.name,
          email: profile.email,
          image: profile.picture || profile.image || null,
        } as any;
      },
    }),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        try {
          const client = await clientPromise;
          const db = client.db();
          const user = await db.collection("users").findOne({ email: credentials.email });
          if (!user || !user.password) return null;
          const isValid = await compare(credentials.password, user.password as string);
          if (!isValid) return null;
          return {
            id: (user._id as ObjectId).toString(),
            name: user.name as string,
            email: user.email as string,
            image: (user.image as string | undefined) || null,
            role: (user.role as "admin" | "user") || "user",
          } as any;
        } catch {
          return null;
        }
      },
    }),
  ],
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, user, account, profile }) {
      // Initial sign in - capture user data
      if (user) {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
        token.picture = user.image || null;
        // Capture role/approval from user object if available (from credentials provider)
        if ((user as any).role) {
          token.role = (user as any).role as "admin" | "user" | "approved";
        }
        if (typeof (user as any).approved === "boolean") {
          token.approved = (user as any).approved;
        }
        if (typeof (user as any).approvalRequested === "boolean") {
          token.approvalRequested = (user as any).approvalRequested;
        }
      }
      
      // Handle Google OAuth - get image from profile if available
      if (account?.provider === "google" && profile) {
        const googleImage = (profile as any).picture || (profile as any).image;
        if (googleImage) {
          token.picture = googleImage;
          // Also update user in database if using adapter
          try {
            const client = await clientPromise;
            const db = client.db();
            await db.collection("users").updateOne(
              { email: token.email },
              { $set: { image: googleImage } },
              { upsert: false }
            );
          } catch (error) {
            console.error("Error updating user image:", error);
          }
        }
      }

      // Always hydrate role/approval state from DB so admin changes are reflected
      if (user?.email || token.email) {
        const client = await clientPromise;
        const db = client.db();
        const email = (user?.email || token.email) as string;
        
        if (email) {
          const adminEmail = process.env.ADMIN_EMAIL;
          const isAdmin = adminEmail && email.toLowerCase() === adminEmail.toLowerCase();
          const existing = await db.collection("users").findOne({ email });
          
          if (existing) {
            // Determine role: check existing role, or use admin check, or default to user
            const role =
              (existing.role as "admin" | "user" | "approved" | undefined) ||
              (isAdmin ? "admin" : "user");
            
            // Update role in database if needed
            if (!existing.role || existing.role !== role) {
              await db.collection("users").updateOne(
                { email },
                {
                  $set: {
                    role,
                    approved: role === "approved" || role === "admin",
                    approvalRequested:
                      typeof existing.approvalRequested === "boolean"
                        ? existing.approvalRequested
                        : false,
                  },
                }
              );
            }
            token.role = role;
            token.approved =
              typeof existing.approved === "boolean"
                ? (existing.approved as boolean)
                : role === "approved" || role === "admin";
            token.approvalRequested =
              typeof existing.approvalRequested === "boolean"
                ? (existing.approvalRequested as boolean)
                : false;
          } else if (isAdmin) {
            // If user doesn't exist yet but should be admin, set it
            token.role = "admin";
            token.approved = true;
            token.approvalRequested = false;
          } else {
            token.role = "user";
            token.approved = false;
            token.approvalRequested = false;
          }
        }
      }
      
      return token;
    },
    async session({ session, token }) {
      if (session.user && token) {
        session.user.id = token.id as string;
        session.user.name = token.name as string;
        session.user.email = token.email as string;
        
        // Get image from token, or fetch from database if not available
        let userImage = (token.picture as string | null) || null;
        
        // If no image in token, try to get from database
        if (!userImage && token.email) {
          try {
            const client = await clientPromise;
            const db = client.db();
            const user = await db.collection("users").findOne({ email: token.email });
            if (user?.image) {
              userImage = user.image as string;
            }
          } catch (error) {
            console.error("Error fetching user image from database:", error);
          }
        }
        
        session.user.image = userImage;
        session.user.role = (token.role as "admin" | "user" | "approved") || "user";
        session.user.approved = typeof token.approved === "boolean" ? token.approved : false;
        session.user.approvalRequested =
          typeof token.approvalRequested === "boolean" ? token.approvalRequested : false;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      // Respect callbackUrl when it points inside our site
      if (url.startsWith(baseUrl)) {
        return url;
      }
      if (url.startsWith("/")) {
        return new URL(url, baseUrl).toString();
      }
      return baseUrl;
    },
  },
  pages: {
    signIn: "/register",
  },
  secret: process.env.NEXTAUTH_SECRET,
};

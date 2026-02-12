import { SignJWT } from "jose";
import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

const nodeEnv = process.env.NODE_ENV ?? "development";
const authSecret = process.env.NEXTAUTH_SECRET?.trim() || "openclaw-studio-dev-secret";
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

function assertAuthConfig() {
  if (nodeEnv !== "production") {
    return;
  }
  if (authSecret === "openclaw-studio-dev-secret") {
    throw new Error("NEXTAUTH_SECRET must be set to a strong value in production");
  }
  if (!googleClientId || !googleClientSecret) {
    throw new Error("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required in production");
  }
}

const tokenSecret = new TextEncoder().encode(authSecret);

async function createStudioToken(userId: string) {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("openclaw-studio-web")
    .setAudience("openclaw-studio-api")
    .setSubject(userId)
    .setIssuedAt(now)
    .setExpirationTime(now + 60 * 60)
    .sign(tokenSecret);
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login"
  },
  providers: [
    GoogleProvider({
      clientId: googleClientId ?? "",
      clientSecret: googleClientSecret ?? ""
    })
  ],
  callbacks: {
    async signIn() {
      assertAuthConfig();
      return true;
    },
    async session({ session, token }) {
      assertAuthConfig();
      if (!session.user || !token.sub) {
        return session;
      }

      session.user.id = token.sub;
      session.studioToken = await createStudioToken(token.sub);
      return session;
    }
  }
};

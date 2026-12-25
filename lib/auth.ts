import { getServerSession, type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { redirect } from "next/navigation";
import { checkPassword } from "./crypto";
import { db } from "./db";
import { allow } from "./ratelimit";

export const googleEnabled = () =>
  Boolean(process.env.GOOGLE_ID && process.env.GOOGLE_SECRET);

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/signin" },
  providers: [
    CredentialsProvider({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;
        if (!email || !password || password.length > 200) return null;
        if (!(await allow(`login:${email}`, 10, 15 * 60_000))) return null;
        const user = await db().orm.public.User.where({ email }).first();
        if (!(await checkPassword(password, user?.passwordHash ?? null)) || !user)
          return null;
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
    ...(googleEnabled()
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_ID!,
            clientSecret: process.env.GOOGLE_SECRET!,
            // Without this, Google skips its window for anyone already signed in to one account.
            authorization: { params: { prompt: "select_account" } },
          }),
        ]
      : []),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;
      return (profile as { email_verified?: boolean })?.email_verified === true;
    },
    async jwt({ token, user, account }) {
      if (account?.provider === "google" && token.email) {
        const email = token.email.toLowerCase();
        // Google proves who owns the address. Password sign-up does not, so a password
        // someone else may have set on this address stops working here.
        const row = await db().orm.public.User.upsert({
          create: { email, name: token.name ?? null },
          update: { passwordHash: null },
          conflictOn: ["email"],
        });
        token.sub = row.id;
      } else if (user) token.sub = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub)
        (session.user as { id?: string }).id = token.sub;
      return session;
    },
  },
};

export async function currentUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return (session?.user as { id?: string } | undefined)?.id ?? null;
}

/** For pages: sends signed-out visitors to the sign-in page. */
export async function requireUser(): Promise<string> {
  const id = await currentUserId();
  if (!id) redirect("/signin");
  return id;
}

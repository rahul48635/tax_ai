import { getServerSession, type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { redirect } from "next/navigation";
import { cache } from "react";
import { checkPassword, signInStamp } from "./crypto";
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
        const user = await db().orm.public.User.where({ email }).first();
        // Counted for each password, so choosing a new one ends the wait.
        const stamp = user && signInStamp(user);
        if (!(await allow(`login:${email}:${stamp}`, 10, 15 * 60_000))) return null;
        if (!(await checkPassword(password, user?.passwordHash ?? null)) || !user)
          return null;
        return { id: user.id, email: user.email, name: user.name, stamp };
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
        token.stamp = signInStamp(row);
      } else if (user) {
        token.sub = user.id;
        token.stamp = (user as { stamp?: string }).stamp;
      }
      return token;
    },
    async session({ session, token }) {
      if (!session.user || !token.sub) return session;
      // A session ends early when its account is deleted or gets a new password.
      const user = await db().orm.public.User.where({ id: token.sub }).first();
      if (user && signInStamp(user) === token.stamp) (session.user as { id?: string }).id = user.id;
      return session;
    },
  },
};

/** Looked up once for each page, however many parts of it ask. */
export const currentUserId = cache(async (): Promise<string | null> => {
  const session = await getServerSession(authOptions);
  return (session?.user as { id?: string } | undefined)?.id ?? null;
});

/** For pages: sends signed-out visitors to the sign-in page. */
export async function requireUser(): Promise<string> {
  const id = await currentUserId();
  if (!id) redirect("/signin");
  return id;
}

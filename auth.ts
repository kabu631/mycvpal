import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const user = await prisma.user.findUnique({
          where: { email: String(credentials.email).toLowerCase() },
        });
        if (!user || !user.password) return null;
        const isValid = await bcrypt.compare(String(credentials.password), user.password);
        if (!isValid) return null;
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          plan: user.plan,
          scans_used: user.scans_used,
          scans_limit: user.scans_limit,
        };
      },
    }),
  ],
  session: { strategy: 'jwt' },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        const existing = await prisma.user.findUnique({ where: { email: user.email! } });
        if (!existing) {
          const newUser = await prisma.user.create({
            data: {
              email: user.email!,
              name: user.name,
              image: user.image,
              emailVerified: new Date(),
              plan: 'free',
              scans_used: 0,
              scans_limit: 10,
            },
          });
          (user as any).id = newUser.id;
          (user as any).plan = 'free';
          (user as any).scans_used = 0;
          (user as any).scans_limit = 10;
        } else {
          (user as any).id = existing.id;
          (user as any).plan = existing.plan;
          (user as any).scans_used = existing.scans_used;
          (user as any).scans_limit = existing.scans_limit;
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = (user as any).id || user.id;
        token.plan = (user as any).plan ?? 'free';
        token.scans_used = (user as any).scans_used ?? 0;
        token.scans_limit = (user as any).scans_limit ?? 10;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id as string;
      (session.user as any).plan = token.plan;
      (session.user as any).scans_used = token.scans_used;
      (session.user as any).scans_limit = token.scans_limit;
      return session;
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
});

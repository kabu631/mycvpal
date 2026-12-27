import 'next-auth';
import 'next-auth/jwt';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      plan: string;
      scans_used: number;
      scans_limit: number;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    plan: string;
    scans_used: number;
    scans_limit: number;
  }
}

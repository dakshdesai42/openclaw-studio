import "next-auth";

declare module "next-auth" {
  interface Session {
    studioToken?: string;
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

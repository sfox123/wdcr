import NextAuth from "next-auth";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import { isAllowedEmail } from "@/lib/access";

type EntraProfile = {
  sub: string;
  name?: string;
  email?: string;
  preferred_username?: string;
  upn?: string;
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    MicrosoftEntraID({
      clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
      clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
      issuer: process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER,
      authorization: {
        params: { scope: "openid profile email User.Read" },
      },
      profile(profile: EntraProfile) {
        return {
          id: profile.sub,
          name: profile.name ?? null,
          email:
            (
              profile.email ??
              profile.preferred_username ??
              profile.upn ??
              ""
            ).toLowerCase() || null,
          image: null,
        };
      },
    }),
  ],
  pages: { signIn: "/signin" },
  callbacks: {
    async signIn({ user }) {
      return isAllowedEmail(user.email);
    },
  },
});

import NextAuth from "next-auth";
import AzureADProvider from "next-auth/providers/azure-ad";
import CredentialsProvider from "next-auth/providers/credentials";
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const AZURE_CLIENT_SECRET = process.env.AZURE_AD_CLIENT_SECRET;

console.log('[NEXTAUTH ENV - FULL]', {
    clientId: process.env.AZURE_AD_CLIENT_ID,
    tenantId: process.env.AZURE_AD_TENANT_ID,
    secretFull: AZURE_CLIENT_SECRET,
    secretPrefix: AZURE_CLIENT_SECRET?.slice(0, 5),
    secretLength: AZURE_CLIENT_SECRET?.length,
});
console.log('[ENV KEYS]', Object.keys(process.env).filter(k => k.includes('AZURE') || k.includes('NEXT')));

export const authOptions = {
    providers: [
        AzureADProvider({
            clientId: process.env.AZURE_AD_CLIENT_ID,
            clientSecret: AZURE_CLIENT_SECRET,
            tenantId: process.env.AZURE_AD_TENANT_ID,
        }),
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "text" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                try {
                    const response = await axios.post(`${API_URL}/api/auth/login`, {
                        email: credentials.email,
                        password: credentials.password,
                    });

                    if (response.data.success) {
                        const { token, user } = response.data.data;
                        return {
                            id: user._id,
                            email: user.email,
                            name: user.fullName,
                            roles: user.roles || [user.role],
                            role: user.role,
                            accessToken: token,
                            provider: "credentials",
                        };
                    }
                    return null;
                } catch (error) {
                    console.error("Login error:", error.response?.data || error.message);
                    throw new Error(
                        error.response?.data?.message || "Invalid credentials"
                    );
                }
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user, account }) {
            if (account?.provider === "azure-ad") {
                if (user) {
                    token.id = token.id || user.id;
                    token.email = user.email;
                    token.name = user.name;
                }
                token.provider = "azure-ad";
                if (account.access_token) {
                    token.azureAccessToken = account.access_token;
                }
            }

            if (account?.provider === "credentials" && user) {
                token.id = user.id;
                token.roles = user.roles;
                token.role = user.role;
                token.accessToken = user.accessToken;
                token.provider = user.provider || account.provider;
            }

            return token;
        },
        async session({ session, token }) {
            if (session.user) {
                session.user.id = token.id;
                session.user.roles = token.roles;
                session.user.role = token.role;
            }

            session.accessToken = token.accessToken;
            session.azureAccessToken = token.azureAccessToken;
            session.provider = token.provider;
            return session;
        },

        async redirect({ url, baseUrl }) {
            if (url.startsWith("/")) return `${baseUrl}${url}`;
            else if (new URL(url).origin === baseUrl) return url;
            return baseUrl;
        },

        async signIn({ user, account, profile }) {
            if (account?.provider === 'azure-ad') {
                console.log('[NEXTAUTH AZURE SIGNIN]', { email: user?.email, name: user?.name });
            }
            return true;
        },
    },
    useSecureCookies: Boolean(process.env.NEXTAUTH_URL?.startsWith('https://')),
    pages: {
        signIn: "/login",
        error: "/login",
    },

    session: {
        strategy: "jwt",
        maxAge: 30 * 24 * 60 * 60,
        updateAge: 24 * 60 * 60, 
    },
    jwt: {
        secret: process.env.NEXTAUTH_SECRET,
        maxAge: 30 * 24 * 60 * 60,
    },
    logger: {
        error(code, metadata) {
            console.error('[NEXTAUTH ERROR]', code, metadata);
        },
        warn(code) {
            console.warn('[NEXTAUTH WARN]', code);
        },
        debug(code, metadata) {
            console.log('[NEXTAUTH DEBUG]', code, metadata);
        },
    },
    events: {
        async signIn({ user, account, profile, isNewUser }) {
        },
    },
};

export default NextAuth(authOptions);
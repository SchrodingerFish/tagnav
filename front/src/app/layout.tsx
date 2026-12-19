import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Providers } from "@/components/Providers";
import { TOKEN_COOKIE } from "@/lib/auth";

export const metadata: Metadata = {
  title: "TagNav",
  description: "A minimalist tag navigation dashboard",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');var l=localStorage.getItem('i18nextLng');if(l)document.documentElement.lang=l.split('-')[0];}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialHasToken = Boolean(cookieStore.get(TOKEN_COOKIE)?.value);

  return (
    <html lang="zh" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className="antialiased bg-[var(--background)] text-[var(--foreground)] transition-colors duration-300"
      >
        <Providers initialHasToken={initialHasToken}>
          <Navbar />
          {children}
        </Providers>
      </body>
    </html>
  );
}

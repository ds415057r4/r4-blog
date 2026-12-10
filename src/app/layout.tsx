import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { DotMatrixBackdrop } from "@/components/layout/DotMatrixBackdrop";
import { Header } from "@/components/layout/Header";
import { ScrollToTopButton } from "@/components/layout/ScrollToTopButton";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { getSiteTitle } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";
import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export function generateMetadata(): Metadata {
  const siteTitle = getSiteTitle();
  return {
    title: {
      default: siteTitle,
      template: `%s · ${siteTitle}`,
    },
    description:
      "YouTube, Twitter(X), GitHub 등 다양한 출처의 생각과 장문 글을 시간순으로 기록하는 멀티소스 타임라인 블로그",
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const siteTitle = getSiteTitle();
  const { isOwner } = await getSessionUser();

  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={jetbrainsMono.variable}
    >
      <head>
        <link
          rel="preconnect"
          href="https://cdn.jsdelivr.net"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="relative isolate min-h-screen antialiased selection:bg-sky-500/25 selection:text-sky-200">
        <ThemeProvider>
          <DotMatrixBackdrop />
          <Header siteTitle={siteTitle} isOwner={isOwner} />
          <main className="relative z-10 mx-auto max-w-4xl px-4 pt-6 pb-12 sm:px-6 sm:pt-8 sm:pb-14 print:max-w-none print:px-0 print:py-0">
            {children}
          </main>
          <ScrollToTopButton />
        </ThemeProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkUz } from "@/config/clerk-uz";
import { site } from "@/config/site";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uz" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <ClerkProvider signInUrl="/kirish" afterSignOutUrl="/kirish" localization={clerkUz}>
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}

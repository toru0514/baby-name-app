import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "赤ちゃん命名サポート",
  description: "性別・季節・想い・漢字・画数から名前候補を提案する個人利用ツール",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>
        <header className="border-b" style={{ borderColor: "#efe8dc" }}>
          <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
            <Link href="/" className="font-display text-lg tracking-wide">
              <span style={{ color: "#c98a4b" }}>✦</span> 名づけノート
            </Link>
            <nav className="flex gap-4 text-sm">
              <Link href="/" className="hover:opacity-70">
                さがす
              </Link>
              <Link href="/favorites" className="hover:opacity-70">
                お気に入り
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-5 py-8">{children}</main>
        <footer className="mx-auto max-w-3xl px-5 py-10 text-center text-xs text-[#a89f92]">
          個人利用ツール · 姓名判断は参考情報です
        </footer>
      </body>
    </html>
  );
}

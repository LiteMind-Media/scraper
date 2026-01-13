import "./globals.css";

export const metadata = {
  title: "Live Sports Calculator",
  description: "Run live totals preview locally",
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white">{children}</body>
    </html>
  );
}

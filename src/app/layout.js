
import "./globals.css";

export const metadata = {
  title: "Know Your Rights | India",
  description: "Understand your legal rights and discover the actions you can take.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import '../styles/globals.css';

export const metadata = {
  title: 'PDF Master - The Ultimate Desktop PDF & AI Toolkit',
  description: 'Manage, compress, split, merge, convert, OCR, watermark, and chat with your PDFs securely. An all-in-one local PDF editor powered by Next.js and Google Gemini AI.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/logo.png" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}

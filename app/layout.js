import { Metadata } from 'next';

export const metadata = {
  title: 'TrustStay — Know the Truth Before You Decide',
  description:
    'AI-powered review analysis for anything. Paste reviews from any website and get a Trust Score before you decide.',
  keywords: [
    'review analysis',
    'trust score',
    'product reviews',
    'AI review analyzer',
    'review summary',
  ],
  openGraph: {
    title: 'TrustStay — AI-Powered Review Analysis',
    description:
      'Analyze reviews from any website and get a Trust Score before you decide.',
    type: 'website',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        style={{
          margin: 0,
          padding: 0,
          backgroundColor: '#0a0e1a',
          color: '#e2e8f0',
          fontFamily: "'DM Sans', sans-serif",
          minHeight: '100vh',
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        }}
      >
        {children}
      </body>
    </html>
  );
}

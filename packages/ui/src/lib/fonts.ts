import { Geist_Mono, JetBrains_Mono, Space_Grotesk } from 'next/font/google';

// Fill the font variables that globals.css reads: put fontVariables on an element that wraps the app.
export const fontSans = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const fontMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

export const fontHeading = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-heading',
});

export const fontVariables = `${fontSans.variable} ${fontMono.variable} ${fontHeading.variable}`;

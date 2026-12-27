import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import type { ReactNode } from "react";

const STYLES = `
html, body { background-color: #2a1433; color-scheme: dark; }
a:focus-visible, [role="button"]:focus-visible, [role="link"]:focus-visible {
  outline: 3px solid #ffc145;
  outline-offset: 2px;
}
/* The line above the field turns gold instead. */
textarea:focus { outline: none; }
`;

/** Netlify fills this in. Apps that show a preview of a link need the whole address. */
const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL ?? "";

/** The page around every screen of the website. It runs when the site is built, not in the browser. */
export default function Html({ children }: { children: ReactNode }) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#190a20" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="nativeDSA" />
        <meta property="og:image" content={`${SITE_URL}/share.png`} />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <ScrollViewStyleReset />
        {headNodes}
        <style dangerouslySetInnerHTML={{ __html: STYLES }} />
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}

import React from "react";
import "../styles/globals.scss";
import App, { type AppProps } from "next/app";
import { OrgnrProvider } from "../utils/OrgnrContext";

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <OrgnrProvider>
      <Component {...pageProps} />
    </OrgnrProvider>
  );
}

// Også 404 og 500 må hente dekoratøren ved runtime, ikke fryse dev-miljøet i bygget.
MyApp.getInitialProps = App.getInitialProps;

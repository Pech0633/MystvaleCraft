
"use client";

import { Provider } from "react-redux";
import store from "@/redux/store";
import { Navbar } from "@/components/Navbar";
import Redm from "@/components/packet/redm";

export default function Providers({ children }) {
  return (
    <Provider store={store}>
      <Navbar />
      <Redm />
      <main className="pt-15">{children}</main>
    </Provider>
  );
}

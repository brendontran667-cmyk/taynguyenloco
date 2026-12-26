"use client";
import { useEffect } from "react";
import Atlas from "./atlas";
export default function HomePage() {
  useEffect(() => {
    if (location.hash)
      location.replace("./tay-nguyen/" + location.search + location.hash);
  }, []);
  return <Atlas />;
}

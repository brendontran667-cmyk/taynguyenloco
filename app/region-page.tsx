"use client";
import City from "./city";
import { useEffect, useState } from "react";
import { brand, slug } from "./region";
export default function RegionPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.region = slug;
    document.title = brand;
    setReady(true);
  }, []);
  return ready ? <City /> : null;
}

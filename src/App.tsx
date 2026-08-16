import { useState, useEffect } from "react";
import PublicView from "./components/PublicView";
import AdminView from "./components/AdminView";

export default function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Client-side SPA routing
  // Supports `/admin`, `/admin/`, or direct URL navigation
  if (currentPath === "/admin" || currentPath === "/admin/" || currentPath.startsWith("/admin")) {
    return <AdminView />;
  }

  return <PublicView />;
}

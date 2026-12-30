import { Link } from "react-router-dom";
import { usePageTitle } from "../hooks/usePageTitle.js";

export default function NotFound() {
  usePageTitle("Not Found");
  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center">
      <h1 className="font-display text-6xl mb-4">404</h1>
      <p className="text-charcoal/60 mb-6">Page not found.</p>
      <Link to="/" className="btn-primary px-6 py-2 rounded-full">Go Home</Link>
    </div>
  );
}
import Navbar from "../Navbar";

export default function AppShell({ children, className = "" }) {
  return (
    <div className={`min-h-screen text-white ${className}`}>
      <Navbar />
      <main className="px-4 sm:px-8 py-10">
        <div className="mx-auto w-full max-w-6xl animate-page-in">{children}</div>
      </main>
    </div>
  );
}


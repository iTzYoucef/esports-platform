import Link from "next/link";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 flex-col items-center justify-center px-5 py-32 text-center">
        <h1 className="display text-4xl sm:text-6xl">Out of play</h1>
        <p className="mt-5 max-w-md text-lg text-zinc-300">This page does not exist, or the tournament or player was removed.</p>
        <Link href="/" className="btn btn-primary mt-8">Back to the home page</Link>
      </main>
      <Footer />
    </div>
  );
}

import Navbar from "@/components/Navbar";
import SearchForm from "@/components/SearchForm";

export default function SearchPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto flex max-w-6xl justify-center px-10 pt-32 pb-20">
        <SearchForm />
      </main>
    </div>
  );
}

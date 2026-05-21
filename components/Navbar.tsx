export default function Navbar() {
  return (
    <header className="fixed top-0 right-0 left-0 z-50 bg-blue-900 text-white shadow-sm">
      <nav className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <button
          type="button"
          className="text-xl leading-none"
          aria-label="菜单"
        >
          ≡
        </button>
        <span className="text-base font-semibold tracking-tight">
          DeepfakePaperScout
        </span>
        <button
          type="button"
          className="text-lg leading-none"
          aria-label="搜索"
        >
          🔍
        </button>
      </nav>
    </header>
  );
}

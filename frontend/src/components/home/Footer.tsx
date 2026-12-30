
export default function Footer() {
  const row =
    'mx-auto flex max-w-[1456px] flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4';

  return (
    <footer className="mt-8 text-sm">
      <div className="bg-[#3b1f5e] py-6 font-bold text-white">
        <div className={`${row} !justify-between`}>
          <span>Customer support is coming soon</span>
          <span>Love Them. Spoil Them. Tailyro.</span>
          <a
            href="#top"
            className="rounded-md bg-white px-8 py-3 text-[#3b1f5e]"
          >
            ↑ Back to Top
          </a>
        </div>
      </div>

      <ul className={`${row} py-10`}>
        {['International', 'About', 'Help', 'Learn', 'Gift cards', 'Affiliates', 'Careers'].map(
          (item) => (
            <li key={item}>
              {item} <small className="text-gray-500">soon</small>
            </li>
          )
        )}
      </ul>

      <p className={`${row} pb-6 text-gray-600`}>
        Facebook, Instagram, YouTube and TikTok channels coming soon
      </p>

      <div className={`${row} border-t py-4 text-xs text-gray-600`}>
        <span>Copyright © {new Date().getFullYear()} Tailyro Pet Co.</span>
        <span>Terms of use (soon)</span>
        <span>Privacy policy (soon)</span>
        <span>Accessibility (soon)</span>
      </div>
    </footer>
  );
}

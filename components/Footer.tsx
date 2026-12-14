import { profile } from "@/lib/content";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-sand-100 bg-paper">
      <p className="container-x py-6 text-center text-[0.78rem] tracking-wide text-muted">
        © {year} {profile.name}.
      </p>
    </footer>
  );
}

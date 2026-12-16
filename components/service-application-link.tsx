import { ArrowUpRight } from "lucide-react";

export function ServiceApplicationLink({ label = "Buka Serang Digital" }: { label?: string }) {
  return (
    <a className="btn primary" href="https://digital.serangkota.go.id/" target="_blank" rel="noopener noreferrer"
       aria-label={`${label} (buka di tab baru)`}>
      {label} <ArrowUpRight size={16} aria-hidden="true" />
    </a>
  );
}

export default function StatusBadge({ status }: { status: string }) {
  return <span className="badge">{status.replace(/_/g, " ")}</span>;
}

const STATUS_STYLES = {
  Pending: "badge-warning",
  Confirmed: "badge-info",
  Preparing: "badge-accent",
  "Out for Delivery": "badge-primary",
  "Shipped / Out for Delivery": "badge-primary",
  Delivered: "badge-success",
  Cancelled: "badge-danger",
};

export function StatusBadge({ status }) {
  const cls = STATUS_STYLES[status] || "badge-neutral";
  return <span className={`badge ${cls}`}>{status}</span>;
}

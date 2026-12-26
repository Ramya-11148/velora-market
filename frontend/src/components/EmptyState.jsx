import { PackageOpen } from "lucide-react";

export function EmptyState({ icon: Icon = PackageOpen, title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Icon size={26} />
      </div>
      <h3 style={{ fontSize: 19, marginBottom: 6 }}>{title}</h3>
      {description && (
        <p className="secondary text-sm" style={{ maxWidth: 420, margin: "0 auto 18px" }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}

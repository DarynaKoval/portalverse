import React from "react";

export function RequestPanel({
  page,
  visitor,
  renderedAt,
}: {
  page: string;
  visitor: string;
  renderedAt: string;
}) {
  return (
    <aside
      className="ssr-request-panel"
      aria-label="Server request information"
    >
      <span>SERVER TRANSMISSION // {page.toUpperCase()}</span>
      <strong>Welcome, {visitor}</strong>
      <small>Rendered on server: {renderedAt}</small>
    </aside>
  );
}

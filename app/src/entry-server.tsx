import React from "react";
import { renderToString } from "react-dom/server";
import { RequestPanel } from "./ssr/RequestPanel";

export function renderRequestPanel(
  page: string,
  visitor: string,
  renderedAt: string,
) {
  return renderToString(
    <RequestPanel page={page} visitor={visitor} renderedAt={renderedAt} />,
  );
}

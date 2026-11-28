import type { ReactNode } from "react";
import { EmptyState } from "../states";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  mobileHidden?: boolean;
}

export interface ResponsiveDataTableProps<T> {
  data: readonly T[];
  columns: readonly DataTableColumn<T>[];
  getRowId: (row: T) => string | number;
  caption?: string;
  emptyState?: ReactNode;
  renderMobileCard?: (row: T) => ReactNode;
  className?: string;
}

export function ResponsiveDataTable<T>({
  data,
  columns,
  getRowId,
  caption = messages.components.table.caption,
  emptyState,
  renderMobileCard,
  className,
}: ResponsiveDataTableProps<T>) {
  if (data.length === 0) return emptyState ?? <EmptyState />;

  return (
    <div className={cn("space-y-4", className)}>
      <div className="hidden overflow-x-auto rounded-3xl border border-indigo-100 bg-surface shadow-sm md:block">
        <table className="w-full border-collapse text-start text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-indigo-50 text-text-muted">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    "min-h-12 px-4 py-3 text-start text-xs font-bold",
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr
                key={getRowId(row)}
                className="border-t border-indigo-100 transition-colors hover:bg-surface-soft"
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn("px-4 py-4 align-middle", column.className)}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 md:hidden">
        {data.map((row) => (
          <div key={getRowId(row)} className="surface-card p-4">
            {renderMobileCard ? (
              renderMobileCard(row)
            ) : (
              <dl className="space-y-3">
                {columns
                  .filter((column) => !column.mobileHidden)
                  .map((column) => (
                    <div
                      key={column.key}
                      className="flex items-start justify-between gap-4"
                    >
                      <dt className="shrink-0 text-xs font-medium text-text-muted">
                        {column.header}
                      </dt>
                      <dd className="min-w-0 text-end text-sm font-medium text-text-strong">
                        {column.cell(row)}
                      </dd>
                    </div>
                  ))}
              </dl>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

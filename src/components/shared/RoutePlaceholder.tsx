import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { messages } from "@/messages/fa";

export function RoutePlaceholder({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Badge variant="brand">{messages.foundation.prototypeBadge}</Badge>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {description ? (
          <p className="max-w-2xl text-sm leading-7 text-text-muted sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
      <Card className="p-6 sm:p-8">
        <h2 className="text-lg font-bold">
          {messages.foundation.phasePlaceholder}
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-text-muted">
          {messages.foundation.phasePlaceholderDescription}
        </p>
        <p className="mt-6 rounded-2xl bg-indigo-50 p-4 text-xs leading-6 text-indigo-700">
          {messages.common.demonstrationOnly}
        </p>
      </Card>
    </div>
  );
}

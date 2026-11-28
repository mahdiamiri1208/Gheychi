import { toast, type ExternalToast } from "sonner";

export type ToastTone = "success" | "error" | "warning" | "info" | "loading";

export interface NotifyOptions {
  title: string;
  description?: string;
  tone?: ToastTone;
  duration?: number;
  action?: ExternalToast["action"];
}

export function notify({
  title,
  description,
  tone = "success",
  duration = 4500,
  action,
}: NotifyOptions) {
  return toast[tone](title, { description, duration, action });
}

export { toast as toastNotification, notify as ToastNotification };
export type { ExternalToast };

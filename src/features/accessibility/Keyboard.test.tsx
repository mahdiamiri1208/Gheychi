import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button, Dialog, DialogContent, DialogTrigger } from "@/components/ui";
import { CalendarGrid } from "@/components/ui/calendar/CalendarGrid";
import { DEMO_NOW, DEMO_TODAY } from "@/config/app";
import { Role } from "@/domain/types";
import { messages } from "@/messages/fa";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { BookingWizard } from "@/features/booking/BookingWizard";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { formatJalaliDate, toJalali } from "@/utils/jalali";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useClockStore.getState().setNow(DEMO_NOW);
  useSessionStore.getState().signOut();
});

afterEach(cleanup);

async function tabTo(
  user: UserEvent,
  predicate: (element: Element) => boolean,
): Promise<void> {
  for (let index = 0; index < 80; index += 1) {
    if (predicate(document.activeElement ?? document.body)) return;
    await user.tab();
  }
  throw new Error("Keyboard target was not reachable");
}

describe("keyboard-only walkthroughs", () => {
  it("completes the booking wizard without pointer input", async () => {
    const user = userEvent.setup();
    useSessionStore.getState().signIn(DEMO_IDS.users.customer1, Role.CUSTOMER);
    render(<BookingWizard barberId={DEMO_IDS.barbers.arman} />);

    await screen.findByRole("heading", {
      name: messages.customer.booking.stepBarber,
    });
    await tabTo(
      user,
      (element) =>
        element instanceof HTMLButtonElement &&
        element.textContent?.includes(messages.common.next) === true,
    );
    await user.keyboard("{Enter}");

    const serviceButton = await screen.findByRole("button", {
      name: `${messages.components.actions.select} اصلاح مو`,
    });
    await tabTo(user, (element) => element === serviceButton);
    await user.keyboard("{Enter}");
    await tabTo(
      user,
      (element) =>
        element instanceof HTMLButtonElement &&
        element.textContent?.includes(messages.common.next) === true,
    );
    await user.keyboard("{Enter}");

    const dateButton = await screen.findByRole("button", {
      name: new RegExp(formatJalaliDate(DEMO_TODAY)),
    });
    await tabTo(user, (element) => element === dateButton);
    await user.keyboard("{Enter}");
    await tabTo(
      user,
      (element) =>
        element instanceof HTMLButtonElement &&
        element.textContent?.includes(messages.common.next) === true,
    );
    await user.keyboard("{Enter}");

    const timeGroup = await screen.findByRole("group", {
      name: messages.components.time.chooseSlot,
    });
    const timeButton = within(timeGroup).getAllByRole("button")[0];
    await tabTo(user, (element) => element === timeButton);
    await user.keyboard("{Enter}");
    await tabTo(
      user,
      (element) =>
        element instanceof HTMLButtonElement &&
        element.textContent?.includes(messages.common.next) === true,
    );
    await user.keyboard("{Enter}");

    await screen.findByRole("heading", {
      name: messages.customer.booking.reviewTitle,
    });
    await tabTo(
      user,
      (element) =>
        element instanceof HTMLButtonElement &&
        element.textContent?.includes(
          messages.customer.booking.confirmBooking,
        ) === true,
    );
    await user.keyboard("{Enter}");
    await screen.findByRole("heading", {
      name: messages.customer.booking.successTitle,
    });
  }, 20_000);

  it("navigates the Jalali calendar and selects a date by keyboard", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onMonthChange = vi.fn();
    const { jy, jm } = toJalali(DEMO_TODAY);
    render(
      <CalendarGrid
        year={jy}
        month={jm}
        todayDate={DEMO_TODAY}
        minDate={DEMO_TODAY}
        onSelect={onSelect}
        onMonthChange={onMonthChange}
      />,
    );

    await tabTo(
      user,
      (element) =>
        element instanceof HTMLButtonElement &&
        element.getAttribute("aria-label") ===
          messages.components.calendar.nextMonth,
    );
    await user.keyboard("{Enter}");
    expect(onMonthChange).toHaveBeenCalledWith(
      jm === 12 ? jy + 1 : jy,
      jm === 12 ? 1 : jm + 1,
    );

    const dateButton = screen.getByRole("gridcell", {
      name: new RegExp(formatJalaliDate(DEMO_TODAY)),
    });
    await tabTo(user, (element) => element === dateButton);
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith(DEMO_TODAY);
  });

  it("moves focus into a dialog and restores it to the trigger on Escape", async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);

    const trigger = screen.getByRole("button", { name: "باز کردن گفتگو" });
    await tabTo(user, (element) => element === trigger);
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: messages.common.close }),
      ).toHaveFocus(),
    );
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(trigger).toHaveFocus();
  });
});

function DialogHarness() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" withArrow={false}>
          باز کردن گفتگو
        </Button>
      </DialogTrigger>
      <DialogContent
        title={messages.components.dialogs.confirmationTitle}
        description={messages.components.dialogs.confirmationDescription}
      >
        <Button type="button" withArrow={false}>
          {messages.common.confirm}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

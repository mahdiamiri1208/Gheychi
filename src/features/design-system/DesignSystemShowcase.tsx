"use client";

import {
  Bell,
  CalendarDays,
  Check,
  Home,
  LayoutDashboard,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  AppointmentCalendarBlock,
  Badge,
  Button,
  CalendarSlot,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
  PersianDatePicker,
  Select,
  Sheet,
  SheetClose,
  SheetContent,
  Skeleton,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  TimeRangeInput,
  TimeSlotPicker,
  Tooltip,
  notify,
} from "@/components/ui";
import {
  AppointmentStatusBadge,
  ApplicationStatusBadge,
  BarberCard,
  BookingStepper,
  BookingSourceBadge,
  CancellationDialog,
  ConfirmationDialog,
  ConfirmationStatusBadge,
  CustomerSidebar,
  DelayDialog,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingSkeleton,
  MobileBottomNavigation,
  NoShowReviewStatusBadge,
  OTPInput,
  PhoneNumberInput,
  RatingStars,
  ResponsiveDataTable,
  SearchInput,
  ServiceCard,
  AppointmentCard,
  type DataTableColumn,
} from "@/components/shared";
import {
  AppointmentStatus,
  ApplicationStatus,
  BookingSource,
  ConfirmationStatus,
  NoShowReviewStatus,
  type Appointment,
} from "@/domain/types";
import { appConfig } from "@/config/app";
import { policy } from "@/config/policy";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { toPersianDigits } from "@/utils/persian";

const copy = messages.components.showcase;

const tokenGroups = [
  {
    title: copy.primary,
    items: [
      { label: copy.brandDeep, value: "#0F0D3A", swatch: "bg-indigo-950" },
      { label: copy.primary, value: "#1A1660", swatch: "bg-indigo-900" },
      { label: copy.brandSoft, value: "#E4E5FA", swatch: "bg-indigo-100" },
    ],
  },
  {
    title: messages.statuses.appointment.BOOKED,
    items: [
      {
        label: messages.statuses.appointment.BOOKED,
        value: "#2F7DD1",
        swatch: "bg-booked",
      },
      {
        label: messages.statuses.appointment.ARRIVED,
        value: "#9A6700",
        swatch: "bg-arrived",
      },
      {
        label: messages.statuses.appointment.COMPLETED,
        value: "#217A4B",
        swatch: "bg-completed",
      },
      {
        label: messages.statuses.appointment.NO_SHOW,
        value: "#B33B45",
        swatch: "bg-no-show",
      },
    ],
  },
] as const;

const demoService = {
  id: "service-demo",
  barberId: "barber-demo",
  name: copy.firstService,
  durationMinutes: 30,
  price: 250000,
};

const demoAppointment: Appointment = {
  id: "1001",
  barberId: "barber-demo",
  barberName: copy.sampleName,
  serviceId: demoService.id,
  serviceName: demoService.name,
  durationMinutes: demoService.durationMinutes,
  date: appConfig.demoToday,
  time: "10:00",
  endTime: "10:30",
  customerId: "customer-demo",
  customerName: copy.sampleName,
  customerPhone: null,
  guestName: null,
  guestPhone: null,
  status: AppointmentStatus.BOOKED,
  cancellationReason: null,
  cancellationNote: null,
  confirmationStatus: ConfirmationStatus.NOT_REQUIRED,
  delayMinutes: 0,
  expectedArrivalTime: null,
  bookingSource: BookingSource.CUSTOMER,
  customerAccepted: true,
};

const tableData = [
  {
    id: "1",
    name: copy.sampleName,
    service: copy.sampleService,
    status: copy.sampleStatus,
    date: messages.common.today,
  },
];

const tableColumns: DataTableColumn<(typeof tableData)[number]>[] = [
  { key: "name", header: copy.sampleName, cell: (row) => row.name },
  {
    key: "service",
    header: messages.components.cards.services,
    cell: (row) => row.service,
  },
  {
    key: "date",
    header: messages.components.appointment.dateAndTime,
    cell: (row) => row.date,
  },
  {
    key: "status",
    header: messages.components.stepper.step,
    cell: (row) => <Badge variant="booked">{row.status}</Badge>,
  },
];

export function DesignSystemShowcase() {
  const [sampleName, setSampleName] = useState("");
  const [selectedService, setSelectedService] = useState("haircut");
  const [note, setNote] = useState("");
  const [notifications, setNotifications] = useState(true);
  const [accepted, setAccepted] = useState(true);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [delayOpen, setDelayOpen] = useState(false);
  const [cancellationOpen, setCancellationOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(
    appConfig.demoToday,
  );
  const [selectedTime, setSelectedTime] = useState<string | null>("09:30");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(toPersianDigits(policy.MOCK_OTP));
  const [rating, setRating] = useState(4);
  const [search, setSearch] = useState("");
  const [currentStep, setCurrentStep] = useState(1);

  const serviceOptions = [
    { value: "haircut", label: copy.firstService },
    { value: "haircut-beard", label: copy.secondService },
  ];

  const showSuccess = () =>
    notify({ title: copy.toastSuccess, description: copy.toastDescription });

  return (
    <main className="min-h-screen bg-indigo-50 pb-20 text-text-body">
      <section className="bg-indigo-950 text-white">
        <div className="container-page flex min-h-[24rem] flex-col justify-center gap-6 py-14">
          <Badge variant="brand" className="w-fit bg-white/10 text-indigo-100">
            <Sparkles aria-hidden="true" className="size-3.5" />
            {copy.eyebrow}
          </Badge>
          <h1 className="max-w-3xl text-balance text-4xl font-extrabold leading-tight text-white sm:text-5xl">
            {copy.title}
          </h1>
          <p className="max-w-2xl text-sm leading-7 text-indigo-200 sm:text-base">
            {copy.description}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              size="lg"
              onClick={() => setConfirmationOpen(true)}
            >
              {copy.openDialog}
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              withArrow={false}
              onClick={() => setSheetOpen(true)}
              className="border-white/20 bg-white/10 text-white hover:bg-white/15"
            >
              {copy.openSheet}
            </Button>
          </div>
        </div>
      </section>

      <div className="container-page space-y-8 py-8 sm:py-10">
        <ShowcaseSection
          title={copy.tokensTitle}
          description={copy.tokensDescription}
        >
          <div className="grid gap-4 lg:grid-cols-2">
            {tokenGroups.map((group) => (
              <Card key={group.title}>
                <CardTitle className="text-base">{group.title}</CardTitle>
                <CardContent className="grid gap-3 sm:grid-cols-2">
                  {group.items.map((token) => (
                    <div
                      key={token.value}
                      className="flex items-center gap-3 rounded-2xl border border-indigo-100 p-3"
                    >
                      <span
                        aria-hidden="true"
                        className={`size-11 shrink-0 rounded-2xl border border-indigo-100 ${token.swatch}`}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text-strong">
                          {token.label}
                        </p>
                        <p
                          dir="ltr"
                          className="mt-1 w-fit rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] text-text-muted"
                        >
                          {token.value}
                        </p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="size-11 rounded-2xl border border-indigo-200 bg-indigo-50"
              />
              <div>
                <p className="text-sm font-bold">{copy.tokenRadius}</p>
                <p className="mt-1 text-xs text-text-muted">
                  {toPersianDigits(24)} {copy.pixel}
                </p>
              </div>
            </Card>
            <Card className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex size-11 items-center justify-center rounded-full bg-indigo-900 text-white"
              >
                <Check className="size-5" />
              </span>
              <div>
                <p className="text-sm font-bold">{copy.tokenTouch}</p>
                <p className="mt-1 text-xs text-text-muted">
                  {toPersianDigits(44)} {copy.pixel}
                </p>
              </div>
            </Card>
            <Card className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="size-11 rounded-2xl border-2 border-ring bg-surface"
              />
              <div>
                <p className="text-sm font-bold">{copy.tokenFocus}</p>
                <p className="mt-1 text-xs text-text-muted">#4F4BC4</p>
              </div>
            </Card>
            <Card className="flex items-center gap-3 shadow-soft">
              <span
                aria-hidden="true"
                className="size-11 rounded-2xl bg-indigo-100"
              />
              <div>
                <p className="text-sm font-bold">{copy.tokenShadow}</p>
                <p className="mt-1 text-xs text-text-muted">
                  {toPersianDigits(18)} / {toPersianDigits(50)}
                </p>
              </div>
            </Card>
          </div>
        </ShowcaseSection>

        <ShowcaseSection
          title={copy.primitivesTitle}
          description={copy.primitivesDescription}
        >
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="space-y-5">
              <CardHeader>
                <CardTitle>{copy.primaryAction}</CardTitle>
              </CardHeader>
              <div className="flex flex-wrap gap-3">
                <Button type="button">{copy.primaryAction}</Button>
                <Button type="button" variant="secondary" withArrow={false}>
                  {copy.secondaryAction}
                </Button>
                <Button type="button" variant="outline" withArrow={false}>
                  {copy.ghostAction}
                </Button>
                <Button type="button" variant="danger" withArrow={false}>
                  {copy.dangerAction}
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Tooltip content={messages.common.viewDetails}>
                  <Button
                    type="button"
                    variant="soft"
                    size="icon"
                    aria-label={messages.common.viewDetails}
                    withArrow={false}
                  >
                    <Search className="size-5" />
                  </Button>
                </Tooltip>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" variant="outline" withArrow={false}>
                      {messages.components.actions.more}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem>
                      <Settings2 aria-hidden="true" className="size-4" />
                      {copy.menuOne}
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <UserRound aria-hidden="true" className="size-4" />
                      {copy.menuTwo}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Skeleton className="h-11 w-28 rounded-full" />
              </div>
              <Tabs defaultValue="overview">
                <TabsList>
                  <TabsTrigger value="overview">{copy.tabOne}</TabsTrigger>
                  <TabsTrigger value="details">{copy.tabTwo}</TabsTrigger>
                </TabsList>
                <TabsContent value="overview">
                  <p className="rounded-2xl bg-indigo-50 p-4 text-sm">
                    {copy.tabContent}
                  </p>
                </TabsContent>
                <TabsContent value="details">
                  <p className="rounded-2xl bg-indigo-50 p-4 text-sm">
                    {copy.tabContent}
                  </p>
                </TabsContent>
              </Tabs>
            </Card>
            <Card className="space-y-5">
              <CardHeader>
                <CardTitle>{copy.sampleLabel}</CardTitle>
                <p className="text-sm text-text-muted">
                  {copy.sampleDescription}
                </p>
              </CardHeader>
              <Input
                label={copy.sampleLabel}
                placeholder={copy.samplePlaceholder}
                description={copy.sampleDescription}
                value={sampleName}
                onChange={(event) => setSampleName(event.target.value)}
              />
              <Select
                label={copy.sampleSelect}
                value={selectedService}
                onValueChange={setSelectedService}
                options={serviceOptions}
              />
              <Textarea
                label={copy.sampleTextarea}
                placeholder={copy.sampleTextareaPlaceholder}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
              <div className="space-y-4 rounded-2xl bg-surface-soft p-4">
                <Switch
                  checked={notifications}
                  onCheckedChange={setNotifications}
                  label={copy.notifications}
                  description={copy.notificationsDescription}
                />
                <Checkbox
                  checked={accepted}
                  onCheckedChange={(checked) => setAccepted(checked === true)}
                  label={copy.terms}
                />
              </div>
            </Card>
          </div>
        </ShowcaseSection>

        <ShowcaseSection
          title={copy.badgesTitle}
          description={copy.badgesDescription}
        >
          <Card>
            <CardContent className="mt-0 flex flex-wrap gap-3">
              {Object.values(AppointmentStatus).map((status) => (
                <AppointmentStatusBadge key={status} status={status} />
              ))}
              <BookingSourceBadge source={BookingSource.CUSTOMER} />
              <BookingSourceBadge source={BookingSource.BARBER} />
              {Object.values(ConfirmationStatus).map((status) => (
                <ConfirmationStatusBadge key={status} status={status} />
              ))}
              {Object.values(ApplicationStatus).map((status) => (
                <ApplicationStatusBadge key={status} status={status} />
              ))}
              {Object.values(NoShowReviewStatus).map((status) => (
                <NoShowReviewStatusBadge key={status} status={status} />
              ))}
              <Badge variant="success" dot>
                {copy.success}
              </Badge>
              <Badge variant="warning" dot>
                {copy.warning}
              </Badge>
              <Badge variant="danger" dot>
                {copy.danger}
              </Badge>
              <Badge variant="brand">{messages.common.selected}</Badge>
            </CardContent>
          </Card>
        </ShowcaseSection>

        <ShowcaseSection
          title={copy.dialogsTitle}
          description={copy.dialogsDescription}
        >
          <Card>
            <CardContent className="mt-0 flex flex-wrap gap-3">
              <Button
                type="button"
                variant="outline"
                withArrow={false}
                onClick={() => setConfirmationOpen(true)}
              >
                {copy.openDialog}
              </Button>
              <Button
                type="button"
                variant="outline"
                withArrow={false}
                onClick={() => setSheetOpen(true)}
              >
                {copy.openSheet}
              </Button>
              <Button
                type="button"
                variant="outline"
                withArrow={false}
                onClick={() => setDelayOpen(true)}
              >
                {messages.booking.delayDialogTitle}
              </Button>
              <Button
                type="button"
                variant="danger"
                withArrow={false}
                onClick={() => setCancellationOpen(true)}
              >
                {messages.booking.cancellationDialogTitle}
              </Button>
              <Button
                type="button"
                variant="soft"
                withArrow={false}
                onClick={showSuccess}
              >
                <Bell aria-hidden="true" className="size-4" />
                {copy.toastSuccess}
              </Button>
            </CardContent>
          </Card>
        </ShowcaseSection>

        <ShowcaseSection
          title={copy.cardsTitle}
          description={copy.cardsDescription}
        >
          <div className="grid gap-5 lg:grid-cols-3">
            <BarberCard
              barber={{
                id: "barber-demo",
                name: copy.sampleName,
                workStartTime: "09:00",
                workEndTime: "18:00",
              }}
              services={[demoService]}
              onBook={showSuccess}
            />
            <ServiceCard
              service={demoService}
              selected={selectedService === "haircut"}
              onSelect={() => setSelectedService("haircut")}
            />
            <AppointmentCard appointment={demoAppointment} />
          </div>
          <Card>
            <CardHeader>
              <CardTitle>{copy.bookingStepsTitle}</CardTitle>
              <p className="text-sm text-text-muted">
                {copy.bookingStepsDescription}
              </p>
            </CardHeader>
            <CardContent>
              <BookingStepper
                currentStep={currentStep}
                onStepClick={setCurrentStep}
                steps={[
                  { label: copy.firstService },
                  { label: copy.secondService },
                  { label: copy.tabTwo },
                  { label: messages.common.confirm },
                ]}
              />
            </CardContent>
          </Card>
        </ShowcaseSection>

        <ShowcaseSection
          title={copy.calendarTitle}
          description={copy.calendarDescription}
        >
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="space-y-5">
              <PersianDatePicker
                value={selectedDate}
                onValueChange={setSelectedDate}
                label={messages.components.calendar.title}
                todayDate={appConfig.demoToday}
                minDate={appConfig.demoToday}
              />
              <TimeSlotPicker
                label={messages.components.time.chooseSlot}
                value={selectedTime}
                onValueChange={setSelectedTime}
                slots={[
                  { value: "09:00" },
                  { value: "09:30" },
                  { value: "10:00" },
                  { value: "10:30", disabled: true },
                ]}
              />
              <TimeRangeInput
                startTime={startTime}
                endTime={endTime}
                onStartTimeChange={setStartTime}
                onEndTimeChange={setEndTime}
              />
            </Card>
            <Card className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <CalendarSlot
                  status="AVAILABLE"
                  startTime="09:00"
                  endTime="09:30"
                />
                <CalendarSlot
                  status="BOOKED"
                  startTime="09:30"
                  endTime="10:00"
                />
                <CalendarSlot
                  status="BLOCKED"
                  startTime="10:00"
                  endTime="10:30"
                />
              </div>
              <AppointmentCalendarBlock
                title={demoService.name}
                startTime="10:00"
                endTime="10:30"
                durationMinutes={30}
              />
              <div className="rounded-2xl bg-indigo-50 p-4 text-sm leading-6 text-text-muted">
                {copy.calendarDescription}
              </div>
            </Card>
          </div>
        </ShowcaseSection>

        <ShowcaseSection
          title={copy.inputTitle}
          description={copy.inputDescription}
        >
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="space-y-5">
              <PhoneNumberInput
                value={phone}
                onChange={setPhone}
                label={copy.phone}
              />
              <OTPInput value={otp} onChange={setOtp} />
              <RatingStars
                value={rating}
                onChange={setRating}
                label={copy.rating}
              />
            </Card>
            <Card className="space-y-5">
              <SearchInput
                value={search}
                onChange={setSearch}
                onSearch={(value) =>
                  notify({
                    title: value
                      ? `${messages.common.search}: ${value}`
                      : messages.common.noResults,
                    tone: "info",
                  })
                }
                placeholder={copy.searchPlaceholder}
                label={copy.search}
                filterButton={
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label={messages.common.filters}
                    withArrow={false}
                  >
                    <SlidersHorizontal className="size-5" />
                  </Button>
                }
              />
              <FilterBar
                hasActiveFilters={Boolean(search)}
                onReset={() => setSearch("")}
              >
                <Select
                  value={selectedService}
                  onValueChange={setSelectedService}
                  options={serviceOptions}
                  label={copy.sampleSelect}
                />
                <Input
                  label={copy.sampleName}
                  placeholder={copy.samplePlaceholder}
                  value={sampleName}
                  onChange={(event) => setSampleName(event.target.value)}
                />
              </FilterBar>
            </Card>
          </div>
        </ShowcaseSection>

        <ShowcaseSection
          title={copy.tableTitle}
          description={copy.tableDescription}
        >
          <ResponsiveDataTable
            data={tableData}
            columns={tableColumns}
            getRowId={(row) => row.id}
            caption={copy.tableTitle}
          />
        </ShowcaseSection>

        <ShowcaseSection
          title={copy.statesTitle}
          description={copy.statesDescription}
        >
          <div className="grid gap-5 lg:grid-cols-2">
            <LoadingSkeleton variant="card" rows={2} />
            <EmptyState
              title={copy.empty}
              description={copy.emptyDescription}
              action={
                <Button type="button" variant="outline" withArrow={false}>
                  {messages.common.findBarber}
                </Button>
              }
            />
            <ErrorState
              title={copy.error}
              description={copy.errorDescription}
              onRetry={showSuccess}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="flex flex-col items-center text-center">
                <ShieldCheck
                  aria-hidden="true"
                  className="mb-3 size-7 text-warning"
                />
                <h3 className="text-sm font-bold">{copy.accessDenied}</h3>
                <p className="mt-2 text-xs leading-6 text-text-muted">
                  {copy.accessDeniedDescription}
                </p>
              </Card>
              <Card className="flex flex-col items-center text-center">
                <Search
                  aria-hidden="true"
                  className="mb-3 size-7 text-indigo-600"
                />
                <h3 className="text-sm font-bold">
                  {messages.common.notFound}
                </h3>
                <p className="mt-2 text-xs leading-6 text-text-muted">
                  {messages.common.notFoundDescription}
                </p>
              </Card>
            </div>
          </div>
        </ShowcaseSection>

        <ShowcaseSection
          title={copy.navigationTitle}
          description={copy.navigationDescription}
        >
          <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
            <CustomerSidebar
              role="CUSTOMER"
              activePath={routes.customer.appointments}
              className="block w-full"
            />
            <Card className="overflow-hidden bg-indigo-50">
              <CardHeader>
                <CardTitle>{copy.mobileNavigation}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mx-auto max-w-sm rounded-[2.5rem] border border-indigo-200 bg-surface p-4 pb-5 shadow-soft">
                  <div className="mb-5 flex items-center justify-between rounded-2xl bg-indigo-950 p-4 text-white">
                    <div>
                      <p className="text-xs text-indigo-200">
                        {messages.common.appName}
                      </p>
                      <p className="mt-1 text-sm font-bold">{copy.dashboard}</p>
                    </div>
                    <LayoutDashboard
                      aria-hidden="true"
                      className="size-6 text-indigo-300"
                    />
                  </div>
                  <div className="mb-5 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-indigo-100 p-3">
                      <CalendarDays
                        aria-hidden="true"
                        className="size-5 text-indigo-700"
                      />
                      <p className="mt-2 text-xs font-bold text-indigo-950">
                        {copy.appointments}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-peach-100 p-3">
                      <Home
                        aria-hidden="true"
                        className="size-5 text-indigo-950"
                      />
                      <p className="mt-2 text-xs font-bold text-indigo-950">
                        {copy.home}
                      </p>
                    </div>
                  </div>
                  <MobileBottomNavigation
                    role="CUSTOMER"
                    activePath={routes.customer.appointments}
                    className="static inset-x-auto bottom-auto md:flex"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </ShowcaseSection>
      </div>

      <ConfirmationDialog
        open={confirmationOpen}
        onOpenChange={setConfirmationOpen}
        title={copy.confirmationTitle}
        description={copy.confirmationDescription}
        confirmLabel={messages.common.confirm}
        onConfirm={() => {
          setConfirmationOpen(false);
          showSuccess();
        }}
      />
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          title={copy.openSheet}
          description={copy.description}
          side="end"
        >
          <div className="space-y-4 rounded-3xl bg-indigo-50 p-5">
            <Sparkles aria-hidden="true" className="size-7 text-indigo-600" />
            <p className="text-sm leading-7 text-text-body">
              {copy.description}
            </p>
          </div>
          <SheetClose asChild>
            <Button type="button" className="mt-6" fullWidth withArrow={false}>
              {messages.common.close}
            </Button>
          </SheetClose>
        </SheetContent>
      </Sheet>
      <DelayDialog
        open={delayOpen}
        onOpenChange={setDelayOpen}
        scheduledTime="10:00"
        onSubmit={(minutes) => {
          setDelayOpen(false);
          notify({
            title: `${messages.components.dialogs.updateDelay}: ${toPersianDigits(minutes)} ${messages.common.minute}`,
            tone: "success",
          });
        }}
      />
      <CancellationDialog
        open={cancellationOpen}
        onOpenChange={setCancellationOpen}
        appointmentSummary={
          <p>
            {demoAppointment.serviceName} · {demoAppointment.barberName}
          </p>
        }
        requireReason
        onSubmit={() => {
          setCancellationOpen(false);
          notify({
            title: messages.statuses.appointment.CANCELLED,
            tone: "success",
          });
        }}
      />
    </main>
  );
}

function ShowcaseSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-5">
      <div className="max-w-2xl space-y-2">
        <h2 className="text-xl font-bold text-text-strong sm:text-2xl">
          {title}
        </h2>
        <p className="text-sm leading-6 text-text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}

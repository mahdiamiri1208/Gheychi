# GHEYCHI — Frontend Design and Development Master Prompt

## 1. Project Overview

Design and develop a complete, modern, responsive frontend application called **Gheychi (قیچی)**, a barber appointment booking and management platform.

The application connects customers with barbers and enables barbers to manage appointments, services, working schedules, unavailable periods, customer attendance, delays, and appointment-related interactions.

The platform also includes an administrative workflow for reviewing and approving barber applications.

This specification is based on the existing Gheychi Java Spring Boot backend source code and its implemented business rules.

### Current Development Phase

The backend is still under development. Some business processes may change or require additional implementation.

Therefore:

- Do not connect the frontend to real backend APIs.
- Do not create or modify backend APIs.
- Do not implement a backend server.
- Use realistic mock data.
- Implement client-side state management.
- Make all navigation and core user interactions functional.
- Simulate authentication and role-based permissions.
- Simulate appointment lifecycle transitions.
- Keep business logic separate from presentation components.
- Design reusable components.
- Prepare the frontend architecture for future backend integration.
- Clearly separate currently supported functionality from proposed future features.

The result must be a functional frontend prototype, not simply a collection of static pages.

---

## 2. Visual Design and User Experience

Create a premium, modern, minimal, professional visual identity suitable for a barber marketplace and appointment management platform.

The interface should feel reliable, elegant, and easy to use rather than resembling a generic administrative template.

### Design Requirements

- Mobile-first responsive design.
- Persian RTL interface.
- Architecture supporting English LTR localization.
- Persian typography with a readable typeface such as Vazirmatn.
- Persian and Gregorian calendar support at the presentation layer.
- Iranian mobile phone number formatting.
- Consistent typography and spacing.
- Modern cards, forms, dialogs, tables, and navigation.
- Accessible color contrast.
- Clear visual hierarchy.
- Subtle animations and transitions.
- Skeleton loading states.
- Empty states.
- Error states.
- Toast notifications.
- Confirmation dialogs for important actions.
- Consistent appointment status indicators.
- Responsive desktop and mobile layouts.

Use a neutral color palette with charcoal, cream, white, and an appropriate accent color. The branding and color palette should remain configurable.

Do not use excessive gradients, unnecessary animations, oversized cards, or decorative elements that reduce usability.

---

## 3. User Roles

The system contains three authenticated roles:

### CUSTOMER

A registered user who can discover barbers, book appointments, manage personal appointments, claim guest bookings, submit ratings, and apply to become a barber.

### BARBER

An approved barber who can manage appointments, service offerings, working schedules, blocked times, delays, and customer attendance.

A barber may also retain the CUSTOMER role.

Provide a workspace switcher for users who have both roles.

### ADMIN

An administrator responsible for reviewing barber applications and approving or rejecting applicants.

### Unauthenticated Visitor

A visitor can browse public barber information, view available services and appointment availability, and start authentication.

### Guest Customer

A guest customer is not an authenticated user role.

A guest is a person for whom a barber manually creates an appointment.

A guest appointment may later be linked to a registered customer through the appointment claim process.

---

# PART I — PUBLIC WEBSITE

## 4. Landing Page

Route: `/`

Create the public homepage for Gheychi.

### Required Sections

**Header**

- Gheychi logo
- Home
- Discover barbers
- Become a barber
- Login / Register
- User account menu when authenticated

**Hero Section**

- Main headline introducing Gheychi
- Short description of the platform
- Primary CTA: Find a Barber
- Secondary CTA: Become a Barber
- Suitable barber-related visual elements

**Barber Discovery Preview**

Display a selection of barber cards containing:

- Barber display name
- Placeholder avatar
- Working hours
- View profile button
- Book appointment button

**How It Works**

Explain the booking process:

1. Find a barber.
2. Select a service.
3. Choose an available time.
4. Book an appointment.
5. Attend the appointment.

**Become a Barber Section**

Explain the benefits of using Gheychi as a barber and provide a button to start the application process.

**Footer**

Include navigation, branding, help, contact, and policy placeholders.

Do not present unsupported platform statistics, fabricated customer counts, verified badges, or invented reviews as real information.

---

## 5. Discover Barbers Page

Route: `/barbers`

Create a public barber discovery page.

### Components

- Search input for barber name
- Responsive barber card grid
- Result count
- Loading state
- Empty search state
- Reset search button

Each barber card should contain:

- Barber ID internally
- Barber display name
- Placeholder profile image
- Default working hours
- Available service preview
- View profile button
- Book appointment button

Search and filtering should operate on mock data.

The current backend supports public barber names and default working hours. Advanced filters such as location, distance, gender, popularity, and shop categories are not currently established.

Do not make these advanced filters mandatory.

Do not expose a barber's private authentication phone number.

---

## 6. Public Barber Profile

Route: `/barbers/:barberId`

Create a detailed public profile for an individual barber.

### Header

- Barber display name
- Placeholder avatar
- Default working hours
- Book appointment CTA

### Services Section

Display available services as cards or rows.

Each service should contain:

- Service name
- Duration in minutes
- Price
- Select service button

Example mock services:

- Classic Haircut — 30 minutes
- Haircut and Beard — 60 minutes
- Beard Trimming — 30 minutes
- Full Grooming — 90 minutes

### Availability Section

Provide:

- Date picker
- Selected service indicator
- Available appointment intervals
- Unavailable date state
- Fully booked state
- Closed-day state

Availability must depend on the selected service duration.

### Booking CTA

Selecting a service and appointment time should initiate the booking process.

Unauthenticated visitors should be redirected to authentication while preserving their booking selections.

Profile biographies, galleries, shop addresses, public rating aggregates, and social links may be designed as optional future components but must not be treated as currently supported backend functionality.

---

# PART II — AUTHENTICATION

## 7. Phone Login Page

Route: `/auth/login`

Implement phone-based authentication.

### Components

- Gheychi logo
- Mobile phone input
- Iranian country code
- Phone validation
- Continue button
- Error message area

The system uses Iranian mobile phone numbers.

Accept common Iranian mobile formats and normalize them internally.

Examples:

- 09123456789
- +989123456789

Do not implement password-based login.

Do not require email addresses.

---

## 8. OTP Verification Page

Route: `/auth/verify`

Create a six-digit OTP verification interface.

### Components

- Six-digit code input
- Masked phone number
- Change phone number button
- Verify button
- Resend code button
- Resend countdown
- Validation messages

### Current Business Rules

- OTP expiration: 5 minutes.
- Maximum verification attempts: 5.
- Resend cooldown: 60 seconds.

Support mock scenarios for:

- Correct OTP
- Incorrect OTP
- Expired OTP
- Too many verification attempts
- Resend requested too early

Authentication must be simulated locally.

For development purposes, a predefined mock OTP may be used.

Do not connect to a real SMS provider.

After successful verification:

- Load the mock account.
- Determine its available roles.
- Check whether a customer profile exists.
- Resume an interrupted booking when applicable.
- Redirect to the appropriate workspace.

---

## 9. Complete Customer Profile

Route: `/auth/complete-profile`

A verified phone identity and a customer profile are separate concepts.

Allow authenticated users to create their customer profile.

### Required Fields

- Customer display name
- Verified mobile number, read-only

### Actions

- Save profile
- Continue to the customer workspace or interrupted booking

Do not require unnecessary registration fields.

A username, password, email, national ID, address, or date of birth is not required by the existing customer profile model.

---

# PART III — CUSTOMER WORKSPACE

## 10. Customer Dashboard

Route: `/customer/dashboard`

Create a personalized customer home screen.

### Main Sections

**Welcome Section**

- Customer display name
- Quick booking button

**Next Appointment**

- Barber name
- Service name
- Appointment date
- Scheduled start time
- Expected arrival time, if delayed
- Current status
- View details button

**Upcoming Appointments**

Display upcoming appointments in chronological order.

**Action Required**

Highlight:

- Claimable guest appointments
- Pending no-show responses
- Historical appointment confirmation requests
- Barber application decisions

**Quick Actions**

- Find a barber
- My appointments
- Appointment claims
- My profile
- Become a barber

Do not include wallet balances, loyalty points, or payment statistics as active functionality.

---

## 11. Appointment Booking Wizard

Route: `/customer/book/:barberId`

Create a multi-step booking flow.

### Step 1 — Select Barber

Display the selected barber.

Allow the user to return to the barber discovery page.

### Step 2 — Select Service

Display all available services belonging to the selected barber.

Show:

- Service name
- Duration
- Price
- Selected service state

The current booking model supports one service per appointment.

Do not implement multi-service booking.

### Step 3 — Select Date

Provide a calendar with:

- Current date
- Selected date
- Disabled past dates
- Closed days
- Dates with no availability

### Step 4 — Select Time

Display available appointment start and end times.

Availability must consider:

- Barber's weekly working schedule
- Selected service duration
- Existing active appointments
- Blocked time intervals
- Valid appointment time boundaries

Appointments use a 30-minute scheduling grid.

A longer service must fit across all required consecutive available slots.

For example, a 90-minute service requires three consecutive available 30-minute slots.

### Step 5 — Booking Review

Display:

- Barber name
- Selected service
- Service price
- Duration
- Date
- Start time
- End time
- Customer identity

Provide:

- Edit selection
- Confirm booking
- Cancel booking process

### Step 6 — Booking Success

After successful mock booking, display:

- Success message
- Appointment reference ID
- Appointment summary
- View appointment button
- Return to dashboard button

Customer-created appointments must be initialized with:

- `status = BOOKED`
- `bookingSource = CUSTOMER`
- `confirmationStatus = NOT_REQUIRED`
- `customerAccepted = true`

Do not require an additional confirmation OTP for modern customer-created appointments.

Do not implement payment, deposits, or checkout.

---

## 12. My Appointments

Route: `/customer/appointments`

Create a complete appointment history and management page.

### Tabs and Filters

- All
- Upcoming
- Arrived
- Completed
- Cancelled
- No-show
- Action required

### Appointment Card

Each card should display:

- Appointment ID
- Barber name
- Service name
- Duration
- Date
- Scheduled start and end time
- Appointment status
- Delay information, when applicable
- View details button

Provide status-specific contextual actions.

For example:

- Reschedule
- Cancel
- Submit rating
- Respond to no-show report

Provide appropriate empty states for every tab.

---

## 13. Customer Appointment Details

Route: `/customer/appointments/:appointmentId`

This is one of the most important pages in the customer workspace.

### Appointment Information

Display:

- Appointment reference
- Barber name
- Service name
- Service duration
- Appointment date
- Scheduled start time
- Scheduled end time
- Current operational status
- Current confirmation status, when relevant
- Announced delay
- Expected arrival time
- Cancellation reason, when applicable
- Cancellation note, when applicable

### Appointment Progress

Provide a visual lifecycle indicator.

Normal progression:

BOOKED → ARRIVED → COMPLETED

Alternative outcomes:

BOOKED → CANCELLED

BOOKED → NO_SHOW

### Available Actions

Actions must depend on appointment status and eligibility.

For BOOKED appointments:

- Reschedule, when allowed
- Cancel
- View delay information

For ARRIVED appointments:

- Display arrival confirmation and current status.

For COMPLETED appointments:

- Submit rating, when eligible and not previously rated.

For CANCELLED appointments:

- Display cancellation details.

For NO_SHOW appointments:

- Display the no-show report and review state when available.
- Allow a response only when eligible.

Do not display actions that are invalid for the current appointment state.

---

## 14. Reschedule Appointment

Route: `/customer/appointments/:appointmentId/reschedule`

Allow customers to select a new appointment date and time.

### Components

- Existing appointment summary
- New date picker
- Available time slots
- Old versus new appointment comparison
- Confirm reschedule button

### Business Rules

- Only eligible BOOKED appointments can be rescheduled.
- The original appointment ID must remain unchanged.
- The barber and service must remain unchanged.
- Normal rescheduling is restricted within 120 minutes before the appointment.
- At exactly the cutoff boundary, normal rescheduling is still allowed if other conditions are satisfied.
- A normal reschedule consumes the existing rescheduling allowance.
- A barber delay can restore rescheduling eligibility and provide a delay-related remedy.
- A delay-related remedy can bypass the normal time restriction.
- Claimed guest bookings must not automatically receive normal rescheduling eligibility.
- The new time must be valid and available.

Represent rescheduling eligibility as explicit mock state.

Do not infer eligibility only from the displayed appointment status.

---

## 15. Cancel Appointment Dialog

Use a modal or dedicated confirmation view.

Display:

- Appointment summary
- Cancellation warning
- Confirm cancellation button
- Keep appointment button

The cancellation classification must be determined automatically.

Supported customer cancellation outcomes:

- `CUSTOMER_EARLY`
- `CUSTOMER_LATE`
- `BARBER_DELAY`

Default cutoff: 120 minutes before the appointment.

Late cancellation is still possible, but it receives a different classification.

If an eligible barber delay remedy exists, classify the cancellation as `BARBER_DELAY`.

Do not invent monetary penalties, refunds, or cancellation fees.

Do not ask customers to manually select internal cancellation classifications.

---

## 16. Appointment Claims

Route: `/customer/claims`

Create a dedicated appointment claim page.

This is different from ordinary booking confirmation.

When a barber manually creates a guest appointment with a phone number, a registered customer with the same verified phone number may later receive a claimable appointment.

### Claim Card

Display:

- Barber name
- Service
- Guest appointment date
- Appointment time
- Current appointment status
- Guest name
- Confirm claim button
- Reject claim button

### Claim Confirmation

Explain that claiming an appointment links the guest appointment to the customer's registered profile.

### Business Rules

- The verified phone number must match the guest phone number.
- The appointment must not already belong to a registered customer.
- A previous claim decision must not be overwritten.
- A customer profile is required to confirm a claim.
- Confirming a claim links the appointment to the customer.
- Rejecting a claim records the rejection and removes it from the actionable claim list.
- Rejecting a claim does not cancel the underlying appointment.
- Confirming a claim does not change `bookingSource` from BARBER to CUSTOMER.
- Confirming a claim does not establish prior customer acceptance.

Keep the following concepts independent:

- Appointment ownership
- Appointment claim decision
- Booking source
- Customer acceptance
- Booking confirmation status
- Operational appointment status

A claimed appointment must not automatically become eligible for ratings or customer penalties.

---

## 17. No-Show Response

Route: `/customer/appointments/:appointmentId/no-show-response`

This can also be implemented as a section inside the appointment details page.

If a barber reports a customer as absent, display the report and allow an eligible customer to respond.

### Information

- Barber name
- Appointment date
- Scheduled time
- Expected arrival time, if applicable
- Report date
- Current review status

### Actions

**Confirm Absence**

Record that the customer confirms the reported absence.

**Dispute Report**

Record that the customer disagrees with the no-show report.

Require a confirmation dialog before submitting either decision.

### Review States

- `PENDING_CUSTOMER`
- `CUSTOMER_CONFIRMED_ABSENCE`
- `DISPUTED`
- `NOT_APPLICABLE`

### Business Rules

- Only a verified customer associated with an accepted appointment is eligible for a customer response.
- A confirmed absence applies the relevant reputation consequence once.
- A disputed report does not apply the customer no-show penalty.
- A pending report is not proof of customer absence.
- Guest appointments without genuine customer acceptance are not eligible for this review process.
- The response can only be submitted once.

Do not automatically classify every NO_SHOW appointment as proven customer misconduct.

Do not implement an administrator dispute resolution workflow as an existing feature. It is not currently supported.

---

## 18. Customer Rating

Implement a rating modal within completed appointment details.

### Components

- Barber name
- Completed service
- Five-star rating selector
- Submit rating button
- Success message

### Business Rules

- Only COMPLETED appointments can be rated.
- The customer must have a verified identity.
- Genuine customer acceptance must exist.
- Ratings must be integers between 1 and 5.
- Each eligible customer can rate the corresponding appointment once.
- Claiming a guest appointment does not automatically grant rating eligibility.

Do not require a written review because the current rating model supports a numeric rating.

---

## 19. Customer Profile

Route: `/customer/profile`

### Profile Information

- Customer display name
- Verified phone number
- Available account roles

### Editable Fields

- Display name

### Read-Only Fields

- Verified phone
- Account identity
- Assigned roles

### Actions

- Save profile
- Become a barber
- Switch workspace, when available
- Sign out of the mock session

Do not implement unsupported phone-changing or password-changing processes.

---

## 20. Become a Barber Application

Route: `/customer/become-a-barber`

Create an application form for customers who want to become barbers.

### Required Fields

- Requested public barber name
- Default working start time
- Default working end time

### Validation

- Barber name is required.
- Start time must be before end time.
- Working time boundaries must align with 30-minute intervals.
- The working interval must be at least 30 minutes.
- The applicant must have a verified phone identity.
- A customer with an existing pending application cannot submit another one.
- An existing barber cannot submit another barber application.

### Actions

- Submit application
- Cancel
- View previous applications

Do not require identity document uploads, licenses, certificates, business addresses, or shop images as mandatory fields.

---

## 21. Barber Application Status and History

Route: `/customer/barber-applications`

Display current and previous barber applications.

### Application Information

- Application ID
- Requested barber name
- Requested working hours
- Submission date
- Review date
- Review note
- Current status

### Statuses

PENDING:

- Show that administrative review is in progress.
- Disable duplicate application submission.

APPROVED:

- Display an approval success message.
- Inform the user that OTP authentication must be completed again to activate barber workspace permissions.
- Provide a Reauthenticate button.

REJECTED:

- Display the administrator's rejection note.
- Allow a new application when eligible.

Approval adds the BARBER role to the account, but the existing authenticated session retains its previously issued permissions.

Simulate the distinction between account roles and active session roles.

---

# PART IV — BARBER WORKSPACE

## 22. Barber Dashboard

Route: `/barber/dashboard`

Create a professional operational dashboard for barbers.

### Dashboard Summary

Calculate the following from local mock appointments:

- Today's total appointments
- Upcoming appointments
- Arrived customers
- Completed appointments
- Cancelled appointments
- No-show appointments

### Main Components

- Today's appointment timeline
- Next appointment card
- Current working hours
- Announced delays
- Quick manual booking button
- Manage calendar button
- Manage services button
- Block time button

Use operational statistics only.

Do not display calculated revenue, payouts, commissions, or wallet balances as implemented backend functionality.

---

## 23. Barber Calendar

Route: `/barber/calendar`

This should be the main operational interface for the barber.

### Views

- Daily calendar
- Weekly visual calendar composed from daily mock data
- Date navigation
- Today button

### Calendar Slot Types

- `AVAILABLE`
- `BOOKED`
- `BLOCKED`

Use distinct colors for each slot type.

### Calendar Behavior

- Use 30-minute scheduling intervals.
- Display the barber's working interval.
- Show a closed-day state when no working interval exists.
- Display multi-slot appointments as continuous appointment blocks.
- Show appointment duration visually.
- Show blocked intervals.
- Display the selected appointment details in a side panel or modal.

### Interactions

Clicking an available slot:

- Open the manual appointment creation form.
- Alternatively, allow the barber to block that time.

Clicking a booked slot:

- Open appointment details.

Clicking a blocked slot:

- Open blocked time details.
- Allow editing or deletion when applicable.

Do not automatically reschedule appointments through drag-and-drop because a barber rescheduling operation is not currently supported.

---

## 24. Barber Appointment List

Route: `/barber/appointments`

Create an appointment management table on desktop and a card list on mobile.

### Filters

- Date
- Operational status
- Customer or guest name, through local mock filtering
- Booking source, through local mock filtering

### Columns

- Appointment ID
- Customer or guest name
- Service
- Date
- Start time
- End time
- Status
- Booking source
- Current delay
- Actions

Barbers must only access appointments belonging to their own barber profile.

Distinguish between:

- Customer self-bookings
- Manual guest bookings
- Claimed guest bookings

Use a clear source indicator without confusing it with customer acceptance.

---

## 25. Barber Appointment Details

Route: `/barber/appointments/:appointmentId`

### Appointment Information

- Appointment ID
- Customer or guest name
- Authorized phone information, when available
- Service name
- Duration
- Scheduled date
- Scheduled start and end time
- Booking source
- Customer acceptance state
- Confirmation status
- Operational status
- Current delay
- Expected arrival time

### Contextual Actions

For an eligible BOOKED appointment:

- Mark as arrived
- Announce delay
- Update delay
- Remove delay
- Cancel appointment
- Mark as no-show, when allowed

For ARRIVED:

- Mark as completed

For COMPLETED:

- Rate customer, when eligible

For CANCELLED:

- Display cancellation reason and note

For NO_SHOW:

- Display no-show report state when available

Use confirmation dialogs for important lifecycle transitions.

Prevent invalid transitions and duplicate submissions.

---

## 26. Create Manual Appointment

Route: `/barber/appointments/new`

Allow a barber to manually reserve an appointment for a guest.

### Required Fields

- Guest name
- Selected service
- Appointment date
- Appointment start time

### Optional Field

- Guest mobile phone

### Booking Preview

- Guest name
- Selected service
- Duration
- Price
- Appointment start and end time

### Business Rules

- The authenticated barber owns the appointment.
- The selected service must belong to that barber.
- The appointment must fit the working schedule.
- The appointment must not overlap active appointments.
- The appointment must not overlap blocked times.
- A provided guest phone must be a valid Iranian mobile number.
- A guest phone number must not automatically link an appointment to an existing customer account.

Initialize the appointment with:

- `status = BOOKED`
- `bookingSource = BARBER`
- `confirmationStatus = NOT_REQUIRED`
- `customerAccepted = false`

Manual bookings are guest-only bookings.

Do not provide an existing registered customer selector as an implemented manual booking feature.

If the guest phone later matches a verified customer, the appointment may appear in that customer's claim inbox.

---

## 27. Announce or Update Appointment Delay

Implement a delay management dialog.

### Fields

- Delay duration in whole minutes

### Preview

- Original appointment time
- Delay duration
- New expected arrival time

### Actions

- Announce delay
- Update delay
- Remove delay

### Business Rules

- Delay duration must be a positive integer.
- Delay management is restricted to eligible booked appointments.
- Expected arrival time is calculated from the original scheduled start time plus the current delay.
- Updating the delay does not automatically change the original scheduled appointment slot.
- A barber delay may enable a customer to reschedule or cancel under the delay-remedy policy.
- Preserve relevant delay history and remedy eligibility as separate mock state.
- Removing the current delay must not blindly erase historical delay consequences.

Show the delay immediately in the customer's appointment interface.

---

## 28. Mark Customer as Arrived

Implement an appointment action and confirmation dialog.

Transition:

BOOKED → ARRIVED

Display a confirmation message after successful arrival registration.

Disable arrival registration for invalid appointment states or inactive historical confirmations.

---

## 29. Complete Appointment

Implement a completion confirmation dialog.

Transition:

ARRIVED → COMPLETED

Only an arrived appointment can be completed.

Do not allow a direct BOOKED → COMPLETED transition.

After completion, eligible customer and barber rating actions become available.

---

## 30. Mark Appointment as No-Show

Implement a no-show action with a confirmation dialog.

Transition:

BOOKED → NO_SHOW

### Business Rules

- The default no-show grace period is 15 minutes.
- Do not allow marking an appointment as no-show before its applicable no-show deadline.
- The deadline must account for the appointment's delay-related policy.
- Do not assume that removing or reducing a delay automatically shortens the previously established deadline.
- A no-show report must be created with the appropriate review state.
- Eligible accepted customer appointments require a customer response.
- Unaccepted guest appointments receive a non-applicable customer review state.

Use a configurable mock clock to demonstrate scenarios before and after the deadline.

---

## 31. Barber Cancellation

Implement a cancellation modal.

### Required Field

- Human-readable cancellation reason

The reason must be non-empty and contain no more than 255 characters.

### Business Rules

- Only eligible BOOKED appointments may be cancelled.
- Set the operational status to CANCELLED.
- Set the cancellation classification to `BARBER_REQUEST`.
- Preserve the human-readable reason.
- Show the cancellation reason to the affected customer when applicable.

Do not implement automatic refunds.

---

## 32. Barber Rates Customer

Implement a customer rating dialog.

### Components

- Customer name
- Appointment information
- Five-star selector
- Submit button

### Rules

- Only completed appointments are eligible.
- The appointment must belong to the authenticated barber.
- The customer must have a verified identity.
- Genuine customer acceptance must exist.
- Rating must be an integer from 1 to 5.
- The barber may rate the same appointment only once.

Do not allow rating an anonymous guest or an appointment that was merely claimed without customer acceptance.

---

## 33. Service Management

Route: `/barber/services`

Create a service catalog management page.

### Service List

Display:

- Service name
- Duration
- Price
- Edit button
- Delete button

### Add and Edit Service

Fields:

- Service name
- Duration in minutes
- Price

### Validation

- Service name must not be empty.
- Duration must be positive.
- Duration must be a multiple of 30 minutes.
- Price must be a non-negative integer.
- A service belongs to the currently authenticated barber.

Example duration choices:

30, 60, 90, 120, 150, and 180 minutes.

Longer valid durations may also be supported.

### Actions

- Create service
- Edit service
- Delete service

Use a confirmation dialog before deletion.

Simulate errors when deletion or modification conflicts with stored data.

Do not assume the backend uses a specific currency unit without verification. Keep price formatting configurable.

---

## 34. Weekly Working Schedule

Route: `/barber/schedule`

Create a weekly working schedule editor.

### Seven-Day Editor

Display all seven days of the week.

For each day:

- Active / inactive switch
- Start time selector
- End time selector
- Closed-day indicator

### Business Rules

- Active days must have valid start and end times.
- Start time must be earlier than end time.
- Time boundaries must align with 30-minute intervals.
- A working interval must be at least 30 minutes.
- Inactive days represent closed days.
- Schedule updates must not conflict with existing active appointments.

Provide:

- Save schedule button
- Unsaved changes warning
- Validation messages
- Existing appointment conflict message

Copying a schedule from one day to another may be implemented as a frontend convenience.

Do not assume multiple separate working shifts per day are currently supported.

Use one working interval per active day.

---

## 35. Blocked Time Management

Route: `/barber/blocked-times`

Create a blocked time management page.

Blocked times represent periods when a barber is unavailable despite normally working during that interval.

### Views

- List view
- Weekly view
- Selected-day view

### Create Blocked Time

Fields:

- Date
- Start time
- End time
- Optional private reason

### Actions

- Create a blocked interval
- Create multiple blocked intervals
- Edit blocked interval
- Delete blocked interval

### Business Rules

- Start time must precede end time.
- Blocked intervals must satisfy applicable scheduling validation.
- Blocked times must not overlap active appointments.
- Blocked times must not overlap other blocked intervals.
- Blocked periods must be excluded from appointment availability.
- Private blocked-time reasons are visible only to authorized barber workflows.

Public customers should only see the time as unavailable.

Do not expose private reasons such as personal appointments, breaks, or medical visits.

Bulk creation should support a collection of blocked intervals rather than assuming a recurring schedule feature exists.

---

## 36. Barber Profile

Route: `/barber/profile`

Display the barber's private profile.

### Information

- Barber ID
- Public display name
- Private account phone number
- Default working start time
- Default working end time
- Account roles

### Navigation

- Manage services
- Manage working schedule
- Manage blocked times
- Switch to customer workspace

The current backend provides a private barber profile view but does not establish a general barber profile editing workflow.

Therefore, display the currently supported profile information as read-only.

Profile photo uploads, biography editing, portfolio management, and shop address editing should be treated as future functionality.

---

# PART V — ADMIN WORKSPACE

## 37. Admin Dashboard

Route: `/admin/dashboard`

Create a focused administration dashboard for barber application management.

### Summary Cards

Calculate from mock application data:

- Pending applications
- Approved applications
- Rejected applications
- Total applications

### Main Section

- Recently submitted applications
- Applications awaiting review
- View all applications button

Do not implement unrestricted access to customer appointments, financial transactions, or user account modification.

The current administrative scope is barber application review.

---

## 38. Barber Application Management

Route: `/admin/barber-applications`

Create a management table for barber applications.

### Filters

- All
- Pending
- Approved
- Rejected

### Columns

- Application ID
- Applicant account ID
- Requested barber name
- Verified phone number
- Requested working hours
- Submission date
- Review date
- Application status
- Actions

### Actions

- View application
- Approve pending application
- Reject pending application

Only PENDING applications can be reviewed.

---

## 39. Admin Application Details

Route: `/admin/barber-applications/:applicationId`

### Applicant Information

- Application ID
- User account ID
- Verified phone number
- Requested barber name
- Requested work start time
- Requested work end time
- Submission timestamp
- Review timestamp
- Status
- Review note

### Approve Action

Open a confirmation dialog.

On successful mock approval:

- Update application status to APPROVED.
- Create the corresponding mock barber profile.
- Add the BARBER role to the applicant's account.
- Initialize the barber working schedule.
- Require the applicant to reauthenticate before activating barber permissions.

### Reject Action

Open a rejection dialog.

Require:

- Non-empty rejection note

On successful rejection:

- Update status to REJECTED.
- Save the rejection note.
- Save the review timestamp.
- Make the rejection reason visible to the applicant.

Reviewed applications should become read-only.

---

# PART VI — HISTORICAL CONFIRMATION WORKFLOW

## 40. Historical Appointment Confirmation

Route: `/appointments/:appointmentId/confirm`

The backend still supports a historical booking confirmation mechanism.

Modern customer self-bookings and barber-created guest bookings do not require this mechanism.

Create a separate compatibility page for historical appointments with pending confirmation.

### Components

- Appointment reference
- Six-digit confirmation code input
- Confirm button
- Expired confirmation state
- Invalid code state
- Attempts exceeded state

Historical customer-owned pending proposals may also be rejected from the authenticated customer workspace.

The historical confirmation validity period is 15 minutes.

### Confirmation Statuses

- `NOT_REQUIRED`
- `PENDING`
- `CONFIRMED`
- `EXPIRED`
- `REJECTED`

Do not include this confirmation step in the default modern booking wizard.

---

# PART VII — SHARED DOMAIN MODELS

## 41. Appointment State Model

Use the following exact operational appointment statuses:

- BOOKED
- ARRIVED
- COMPLETED
- CANCELLED
- NO_SHOW

Supported normal state transitions:

- BOOKED → ARRIVED
- ARRIVED → COMPLETED
- BOOKED → CANCELLED
- BOOKED → NO_SHOW

Keep appointment status independent of confirmation status and no-show review status.

BOOKED and ARRIVED are operationally active statuses.

Expired or rejected historical confirmations must not be treated as valid active reservations.

---

## 42. Booking Source

Use:

- CUSTOMER
- BARBER

Booking source represents permanent booking provenance.

Never change booking source after:

- Appointment claim
- Rescheduling
- Cancellation
- Completion
- No-show reporting

---

## 43. Cancellation Classification

Use the existing cancellation reason values:

- CUSTOMER_REQUEST
- CUSTOMER_EARLY
- CUSTOMER_LATE
- BARBER_REQUEST
- BARBER_DELAY
- OTHER

Use customer early, customer late, and barber delay classifications according to the current customer cancellation policy.

Use BARBER_REQUEST for the modern barber cancellation workflow.

Other values may appear in historical mock records.

---

## 44. Mock Data Models

Create shared domain models representing:

### User

- id
- phone
- phoneVerified
- roles

### Mock Session

- userId
- activeSessionRoles
- authenticated

### Customer

- id
- userId
- name
- phone

### Barber

- id
- userId
- name
- phone
- workStartTime
- workEndTime

### Service Offering

- id
- barberId
- name
- durationMinutes
- price

### Appointment

- id
- barberId
- barberName
- serviceId
- serviceName
- durationMinutes
- date
- time
- endTime
- customerId
- customerName
- customerPhone
- guestName
- guestPhone
- status
- cancellationReason
- cancellationNote
- confirmationStatus
- delayMinutes
- expectedArrivalTime
- bookingSource
- customerAccepted

### Additional Internal Mock Appointment State

Maintain separate internal state for:

- rescheduleAvailable
- barberDelayRemedyAvailable
- maximum announced delay
- customer rating eligibility
- barber rating eligibility
- no-show deadline
- existing rating decisions

These fields are useful for frontend simulation but must not be assumed to exist in the current public appointment response.

### Weekly Schedule

- day
- startTime
- endTime
- active

### Blocked Time

- id
- barberId
- date
- startTime
- endTime
- reason

### Barber Application

- id
- userId
- name
- workStartTime
- workEndTime
- status
- submittedAt
- reviewedAt
- reviewNote

### Appointment Claim

- appointmentId
- userId
- status

### Appointment Rating

- appointmentId
- raterType
- rating
- createdAt

### No-Show Report

- id
- appointmentId
- reportingBarberId
- status
- reportedAt
- respondedAt

Do not invent mandatory backend fields beyond the currently established domain models.

---

# PART VIII — SHARED COMPONENTS

## 45. Reusable UI Components

Create a consistent component library containing:

- PublicHeader
- PublicFooter
- CustomerSidebar
- BarberSidebar
- AdminSidebar
- MobileBottomNavigation
- WorkspaceSwitcher
- UserAccountMenu
- BarberCard
- ServiceCard
- AppointmentCard
- AppointmentStatusBadge
- BookingSourceBadge
- ConfirmationStatusBadge
- ApplicationStatusBadge
- NoShowReviewStatusBadge
- CalendarGrid
- CalendarSlot
- AppointmentCalendarBlock
- PersianDatePicker
- TimeSlotPicker
- TimeRangeInput
- PhoneNumberInput
- OTPInput
- RatingStars
- DelayDialog
- CancellationDialog
- ConfirmationDialog
- EmptyState
- ErrorState
- LoadingSkeleton
- ToastNotification
- SearchInput
- FilterBar
- ResponsiveDataTable
- BookingStepper
- UnsavedChangesDialog
- AccessDeniedView
- NotFoundView

All components must support RTL and LTR layouts where applicable.

---

## 46. Appointment Status Colors

Use consistent semantic colors:

- BOOKED: Blue
- ARRIVED: Amber
- COMPLETED: Green
- CANCELLED: Neutral gray
- NO_SHOW: Red or muted warning

Application statuses:

- PENDING: Amber
- APPROVED: Green
- REJECTED: Red

Calendar slots:

- AVAILABLE: Neutral or light green
- BOOKED: Blue
- BLOCKED: Gray

Do not rely exclusively on color. Always display status labels.

---

# PART IX — FRONTEND ARCHITECTURE

## 47. Architecture Requirements

Organize the frontend into independent modules.

Suggested structure:

- app/
- routes/
- layouts/
- components/
- features/auth/
- features/discovery/
- features/appointments/
- features/booking/
- features/claims/
- features/ratings/
- features/no-show/
- features/customer/
- features/barber/
- features/admin/
- features/services/
- features/schedule/
- features/blocked-times/
- domain/
- mocks/
- services/
- store/
- hooks/
- utils/
- localization/
- styles/

Keep presentation, application state, business rules, and data access separate.

Create local mock service abstractions for:

- Authentication
- Customer profiles
- Barber discovery
- Appointment booking
- Appointment management
- Appointment availability
- Barber applications
- Service offerings
- Weekly schedules
- Blocked times
- Appointment claims
- Ratings
- No-show reviews

These services must operate entirely on local mock data.

No HTTP requests should be made.

Do not hardcode the current backend endpoint structure into UI components.

---

## 48. Mock Data and Scenario Requirements

Provide realistic interconnected mock data.

Include at least:

- 3 barbers
- 5 customers
- 1 administrator
- Multiple services for each barber
- Several weekly working schedules
- Multiple blocked intervals
- Upcoming appointments
- Arrived appointments
- Completed appointments
- Cancelled appointments
- No-show appointments
- Delayed appointments
- Unclaimed guest appointments
- Confirmed and rejected claim scenarios
- Pending, approved, and rejected barber applications
- Eligible and ineligible rating scenarios
- Pending, confirmed, disputed, and non-applicable no-show reviews
- Historical appointment confirmation scenarios

All datasets must share consistent IDs and relationships.

Implement a development-only account switcher to test the customer, barber, and administrator workspaces.

Include a configurable simulated clock to test OTP expiration, rescheduling cutoffs, delays, and no-show deadlines.

Persist mock data locally if the chosen frontend framework supports it.

Provide a reset demo data action.

---

## 49. Mock Business Logic

Implement functional simulations for:

- OTP login
- Customer profile creation
- Role-based navigation
- Barber application submission
- Admin approval and rejection
- Reauthentication after approval
- Service creation, editing, and deletion
- Working schedule updates
- Blocked time creation, editing, and deletion
- Appointment availability calculation
- Customer booking
- Barber guest booking
- Customer cancellation
- Customer rescheduling
- Guest appointment claiming
- Arrival registration
- Appointment completion
- No-show reporting
- No-show responses
- Appointment delays
- Customer ratings
- Barber ratings
- Historical booking confirmation

Changes in one workspace must be reflected in other relevant workspaces.

For example:

- A customer booking must appear on the barber's calendar.
- A blocked interval must remove affected customer availability.
- A barber delay must appear in the customer's appointment details.
- An approved barber application must update the applicant's account roles.
- A completed appointment must enable eligible rating actions.
- A claimed appointment must appear in the customer's appointment history while retaining BARBER provenance.

Use domain-level validation to prevent contradictory mock states.

---

## 50. Security and Privacy Simulation

Implement simulated route guards.

- Public routes are accessible without authentication.
- Customer routes require an appropriate authenticated customer session.
- Barber routes require an active BARBER session role.
- Admin routes require an ADMIN session role.
- A customer can only manage their own appointments.
- A barber can only manage appointments, services, schedules, and blocked times belonging to that barber.
- Public pages must not expose private phone numbers.
- Public blocked times must not expose private reasons.
- Role changes must not automatically modify an existing session's permissions.

Frontend authorization is for prototype behavior only and must not be considered actual backend security.

---

## 51. Required Error and Empty States

Design and simulate:

- Invalid phone number
- Incorrect OTP
- Expired OTP
- OTP attempts exceeded
- OTP resend cooldown
- Missing customer profile
- Access denied
- Page not found
- No barbers found
- No services available
- Barber is closed
- No available appointment times
- Selected appointment slot already booked
- Appointment overlaps blocked time
- Invalid appointment time
- Service does not belong to barber
- Invalid service duration
- Invalid working hours
- Schedule conflicts with existing appointments
- Overlapping blocked intervals
- Appointment cannot be cancelled
- Appointment cannot be rescheduled
- Appointment cannot be marked arrived
- Appointment cannot be completed
- Appointment cannot be marked no-show
- Invalid appointment claim
- Claim already decided
- Duplicate rating
- Rating not eligible
- No-show response already submitted
- Barber application already pending
- Barber application already reviewed
- Reauthentication required

All destructive or irreversible actions should have confirmation dialogs.

---

# PART X — FUTURE FEATURES AND CURRENT EXCLUSIONS

## 52. Financial Functionality

The backend documentation establishes a future commission policy:

- Customer-originated bookings: 10% of realized barber revenue.
- Barber-originated manual bookings: zero platform commission.
- Claiming a barber-originated booking does not change its commission provenance.

However, no financial calculation is implemented yet.

Do not implement:

- Payment gateway
- Checkout
- Customer wallet
- Barber wallet
- Deposits
- Refunds
- Payout requests
- Commission calculations
- Financial settlement
- Cancellation fee calculations
- Transaction history

A NO_SHOW status does not establish whether revenue was realized.

A pending or disputed no-show report must not automatically trigger financial consequences.

Financial functionality may be added later after the backend business rules are finalized.

---

## 53. Other Future Features

Do not implement the following as active product requirements:

- Real-time chat
- SMS delivery
- Push notification infrastructure
- Geolocation search
- Map-based barber discovery
- Shop branch management
- Multiple barbers under one shop organization
- Customer loyalty programs
- Discount codes
- Subscription plans
- Multi-service bookings
- Barber-side appointment rescheduling
- Public review comments
- Public reputation leaderboards
- Customer relationship management
- Administrative dispute resolution
- Identity document verification
- Advanced user administration
- Barber profile image and portfolio uploads

These features may be considered in future product iterations but are not established by the current backend workflows.

---

# PART XI — FINAL ROUTE MAP

## Public

- `/`
- `/barbers`
- `/barbers/:barberId`
- `/auth/login`
- `/auth/verify`
- `/auth/complete-profile`
- `/appointments/:appointmentId/confirm`

## Customer

- `/customer/dashboard`
- `/customer/book/:barberId`
- `/customer/appointments`
- `/customer/appointments/:appointmentId`
- `/customer/appointments/:appointmentId/reschedule`
- `/customer/appointments/:appointmentId/no-show-response`
- `/customer/claims`
- `/customer/profile`
- `/customer/become-a-barber`
- `/customer/barber-applications`

## Barber

- `/barber/dashboard`
- `/barber/calendar`
- `/barber/appointments`
- `/barber/appointments/new`
- `/barber/appointments/:appointmentId`
- `/barber/services`
- `/barber/schedule`
- `/barber/blocked-times`
- `/barber/profile`

## Admin

- `/admin/dashboard`
- `/admin/barber-applications`
- `/admin/barber-applications/:applicationId`

## Shared

- `/403`
- `/404`

Cancellation, rating, delay management, appointment lifecycle actions, service editing, and blocked-time editing can be implemented as dialogs, drawers, or nested views rather than independent pages.

---

# PART XII — IMPLEMENTATION PRIORITY

## Phase 1 — Foundation

- Design system
- Shared components
- Responsive layouts
- Routing
- Localization
- Mock data models
- Mock state management
- Authentication and role guards

## Phase 2 — Customer Booking

- Landing page
- Barber discovery
- Public barber profile
- Customer profile creation
- Booking wizard
- Customer dashboard
- Appointment list
- Appointment details

## Phase 3 — Barber Operations

- Barber dashboard
- Calendar
- Service management
- Weekly schedule
- Blocked times
- Manual booking
- Appointment lifecycle operations

## Phase 4 — Advanced Appointment Interactions

- Appointment claims
- Rescheduling
- Cancellation classification
- Delay management
- No-show reporting
- No-show responses
- Two-sided ratings
- Historical confirmation compatibility

## Phase 5 — Administration and Onboarding

- Barber application form
- Application history
- Admin dashboard
- Application review
- Role activation through reauthentication

## Phase 6 — Quality Assurance

- Responsive design testing
- RTL testing
- Navigation testing
- Mock scenario testing
- State transition testing
- Validation testing
- Accessibility improvements
- Visual consistency review

---

# Final Deliverable

Deliver a complete, coherent, responsive, interactive frontend prototype for Gheychi.

The frontend must allow users to navigate and demonstrate the entire currently supported product lifecycle without requiring a running backend.

Prioritize business process correctness, intuitive navigation, reusable components, maintainability, and realistic interactions.

Do not simply generate disconnected static screens.

Do not create APIs.

Do not connect to the existing backend.

Do not silently expand the project into a larger marketplace with unsupported business processes.

When a business rule is not established by the current backend, keep it configurable, clearly identify it as a frontend assumption, or defer it.

The final application should be ready for future API integration without requiring a complete frontend rewrite.
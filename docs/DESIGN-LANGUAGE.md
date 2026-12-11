# LifeStash — design language (v0.5 "clear + touch")

Flat surfaces, hairlines, one accent, fast. The visual reference is the "LifeStash Design Language" canvas (Tokens board); this file is the source of truth for code.

v0.5 adds a **phone layer** (below 48rem): grouped lists on a darker canvas, a docked labelled tab bar, one hero per screen, tinted category icons and native-feeling motion. Desktop is unchanged. Where the phone rules depart from a principle below, the principle says so and "Phones (v0.5)" has the details.

## Principles

1. **Hairlines, not shadows.** Borders separate things. Only overlays (dialogs, menus, popovers) get a shadow. _Phones depart:_ cards drop their outline and sit on a darker canvas (row dividers stay); Quick add and the done tick carry a soft shadow.
2. **One accent.** Indigo (`primary`, in the spirit of Linear; neutrals lean very slightly violet) marks the primary action, links and focus. Everything else is greyscale. Icons and avatars are neutral, not tinted. _Phones depart:_ category icons (Transactions, car Timeline, To confirm) take a tint from a small fixed palette, and a car without a photo gets a hero gradient in its own tint. Tints never mark actions or status; the indigo still does.
3. **Lists over cards.** Content is rows under a small heading (`ListSection`). Boxes (`Panel`) only frame charts, tables and form fields.
4. **Status is a shape.** Four shapes only: an empty ring (later), a ring with a dot (due soon), a solid "!" disc (overdue), a check (done). No partial fills. Colour is the second cue.
5. **15px is the base** on desktop and on touch (the default "comfortable" size; ⌘K switches to "compact": 13/14px and tighter spacing, via `data-density` in `styles.css`). Phones keep the native 4px grid in comfortable, so about eight two-line rows fit a screen. Hierarchy comes from weight and grey level, not size jumps, except the one hero figure per phone screen (see "Phones (v0.5)").
6. **Fast by default.** 100 ms hover, 150 ms dialogs, 120 ms menus, 100 ms exits, no bounce. Every frequent action has a key, but only the page's primary button shows its key hint; the rest are found in ⌘K.
7. **One word per idea.** Creating anything is **Add …** (Add car, Add service, Add transaction, Add invoice). Things that come due are **Reminders**. Everything that needs you now is **Today**. Copy talks about what the user sees ("transactions"), never how it's stored ("ledger").

## Tokens (`src/client/styles.css`)

| Token | Use |
| --- | --- |
| `background` / `card` | canvas / raised surface (white in light mode) |
| `accent` | hover and selected surfaces (sidebar item, pill tab, menu row) |
| `border` / `divider` | outer hairlines / row separators inside a box |
| `foreground`, `subtle-foreground`, `muted-foreground` | text levels (primary, secondary, tertiary) |
| `primary` | the one accent |
| `destructive`, `warning`, `success` | status; use `warning-foreground` / `success-foreground` for warning / success **text** (income amounts) |
| `chart-1…5` | indigo ramp (chart-5 is a deep indigo for a fourth series) |
| `tint-blue…slate` | phone category icons and car hero gradients (`TINTS` / `TINT_TILE` in `components/app/tint.ts`); tuned per theme |

Radii: `--radius` is 0.5rem, giving `rounded-sm` 4 · `md` 6 · `lg` 8 · `xl` 12. Phones: surfaces (`surface` utility) and sheets are 16px. Shadows: `shadow-xs`/`sm` are none; `shadow-md`/`lg`/`xl` are the overlay shadow. Font: Inter Variable (self-hosted, optical sizing, `cv11 ss01 ss03`).

Utilities in `styles.css`: `surface` (a card, list box or panel: hairline + 8px on desktop, no outline + 16px on phones), `money-code` (the smaller, lighter currency in `Money`), `tabbar-float`, `pb-safe-*` / `pt-safe-*` (spacing plus the safe-area inset), `auth-glow`, `car-hero-*`, `animate-done-tick`.

All of this is set at the theme level, so shadcn components stay unedited. When a design needs something new, add a **variant** in `components/ui` (examples: `Button` `compact` / `icon-compact` / `chip` (rounded suggestion pill, `aria-pressed` when chosen), `Toggle` `segmented`, `TabsList` `pill`, `SelectTrigger` size `chip` (filter chips) and variant `ghost` (plain "EUR · tap to change"), `Button` sizes `submit` (a form's primary: full-width 48px on phones, compact on desktop) and `block` (full-width 48px on phones, default on desktop: sign-in screens), `Button` variant `glass` (frosted, over a photo)).

## Layout

- **Desktop:** the sidebar sits on the canvas: the household name (a label), Search as a quiet row (⌘K), **Today** (with its count), then a small "Modules" label and one row per module (**Garage**, **Finances**, **Fitness**). Only the module you're in shows its pages (Garage: Service history; Finances: Transactions, Invoices, Clients; Fitness: Trainings, Weight), hanging off a thin guide line without icons; the others stay closed. Cars are not listed (they live on the Garage home and in ⌘K). Every row is 28px with the same 16px icon column; the current page is a quiet filled pill, hover a lighter one, module names in medium weight. At the bottom: **Settings**, then your name (menu: Log out, which asks to confirm) and a theme button (System → Light → Dark). On phones Settings opens from your avatar at the right of each module home's top row (`PageHeader account`), and Log out is the last thing on the Settings page (never a header action). Badges follow one rule: a number means "needs action", muted, red only when overdue; a closed module shows its count on its row (Garage: cars with an overdue reminder; Finances: overdue invoices; Fitness: trainings still to do today).
- Pages render inside one white bordered panel; below the 44px `PageHeader` bar (crumb › title, actions) the content uses the full panel width except on Today, which has its own header and desktop dashboard; a side panel such as the car details keeps a fixed width beside a flexible main column. Module home pages are titled with the module name, not "Overview".
- **Phones:** a Today / Garage / + / Finances / Fitness bottom bar (Today carries the count), docked above the home indicator (see "Phones (v0.5)"). `PageHeader` draws a top row (back or `mobileTop`, actions) above a large title. Pages the sidebar links to that the bottom bar has no room for (Service history) are listed under "Browse" at the end of the Garage home (`BrowseLinks`), and get a back arrow to Garage.
- **Today** (`/`) on desktop pairs an agenda with Finances, Fitness and Garage summaries. Quick add opens the same choices as the phone tab bar. The agenda uses tinted category icons and keeps due dates and amounts together on the right. On phones, Today starts with counts for Overdue and Next 30 days. Nonzero counts move focus to the matching section. The invoice total opens unpaid invoices. Overdue items lead the list, followed by planned trainings, income confirmations, Next 30 days and Later. Later shows three rows until expanded. Settled trainings move to the end.
- **Lists vs padded pages:** list pages wrap content in `PageStack`. A `ListSection` there is a grey band heading with full-width rows on desktop (it carries `data-bleed`) and an inset box on phones; any other child gets a desktop margin. Form and settings pages use `PageContent` (padded, full width).
- The Garage home and Today read `GET /api/garage/overview` (household name, reminders across cars, monthly spending, totals, km this year) — one request for the whole page.

## Building blocks (`src/client/components/app`)

| Component | When |
| --- | --- |
| `ListSection`, `ListRow`, `ListRowText` | any list: heading + count + action, rows 52px touch / 40px desktop; `ListRow swipe` adds phone swipe actions, `after` renders beside the row (a dialog it opens) |
| `Money` (`components/app/money`) | any amount where the figure should lead: the currency is smaller and lighter on phones, plain text on desktop; `variant="ledger"` keeps cents, `sign` prefixes + / − |
| `FitText` (`components/app/fit-text`) | one line that shrinks its font to fit instead of clipping (figures in `Stat`, the Finances tiles) |
| `SwipeActions` (`components/app/swipe-actions`) | phone swipe-left actions on a row; the tap path still works. `SwipeToDelete` is built on it |
| `useScrub` + `ScrubRange` | tap or drag across a bar chart to read one month; the hidden range input gives keyboard and screen-reader access |
| `showDoneTick()` (`lib/done-tick`) + `DoneTickHost` | the check that draws itself when an entry completes a reminder, with a success haptic |
| `haptic()` (`lib/haptics`) | a short vibration where supported (Android); a no-op on iOS |
| `CarHero` (garage) | phone car header: photo or tinted gradient (darker in dark mode), the name with the plate as a pill that never truncates, the model below, photo menu |
| `AllClear` (today) | Today with nothing to do; `compact` above a Later-only list |
| `SectionHeading` | a heading above a box when you build the box yourself |
| `Panel` | a box for charts, tables, form fields; optional title and description |
| `StatPanel`, `Stat` | exactly 2 or 4 figures side by side (odd counts leave a gap: use a list) |
| `StatusRing` + `STATUS_TEXT_TONE` | reminder status (four shapes, see principle 4) |
| `CarMonogram` (garage) | car initials in a neutral square (desktop car header, rows) |
| `SettingsSection`, `SettingsRow`, `SettingsActionRow`, `ChoiceSelect` (settings) | settings group: heading above an inset box of rows; a row has its control on the right, or a value + chevron that opens a sheet / download |
| `Kbd` (`components/ui`) | key hints; hide on touch with `hidden md:inline-flex` |
| `DialogContent variant="bare"` | dialogs with their own header and footer; `size="lg"` for long forms |
| `FormDialog` + `DialogForm` / `FormSection` / `FormNotice` | every create/edit form (see "Forms and dialogs") |
| `AmountInput` (`components/form`) | the big amount at the top of every money dialog |
| `FormDisclosure` (`components/form`) | "› More details": rare optional fields, open when editing a record that has them |
| `DatePicker` / `field.DateField` (`components/form`) | every date, one calendar everywhere (`Calendar variant="popover"`): a popover on desktop (with typed `19.11.2026`), its own bottom sheet on phones (44px days, nested in a form sheet); Today / Yesterday under it. `variant="chip"` inline (short `02.11` this year); `quickDates` shows just the icon while a neighbouring Today / Yesterday chip is chosen. Ranges (`RangeDialog`) use the same calendar |
| `ResponsivePicker` (`components/form`) | searchable `Command` lists (category, client): a popover on desktop, a fixed-height bottom sheet on phones (a popover over a sheet can't take focus) |
| `LoadingState` (`list` / `rows` / `block`), `PageSkeleton` / `BodySkeleton`, `FormSkeleton`, `ErrorState`, `EmptyState` | in-between states (see below) |
| `CompleteReminderButton variant` | `button`, `circle` (phones) or `hover` ("Mark done" on desktop row hover) |
| `useConfirm()` (`components/app/confirm`) | imperative yes/no: `await confirm({ title, tone })` |
| `useAppMutation` (`lib/mutation`) | every mutation: one toast, optional Undo / action, invalidation |
| Toasts (sonner) | small neutral cards, Linear-style: status only in the icon colour, one line, a quiet action button; bottom-right on desktop, a narrow card centred above the tab bar on phones (styles in `styles.css`) |
| `PagedList` + `paginate` (`lib/paginate`) | any list that can grow past a screen: desktop 12 rows a page, "‹ Newer · 13–24 of 79 · Older ›"; phones grow as you scroll (`useGrowingList`, `paginate(…, growing)`) |
| `FilterBar`, `FilterSelect` (`components/app/filter-bar`) | a list's filters: one row on desktop; phones put the status tabs full width on their own row and the filter chips in one sideways-scrolling row, pinned under the top bar. A chip opens a bottom sheet; a set filter fills in with × to clear |
| `DrawerHeader align="start"` | sheet titles read top-left like their dialogs |

## Forms and dialogs

- Create and edit always open in a dialog over the current page (bottom sheet on phones), never a page. There are no `/new` or `/edit` routes.
- The open dialog lives in the URL on the `_app` route: `?dialog=car|service|expense|reminder`, plus `car`, `id` (edit) and `reminder` (the reminder a new entry completes). Open one with `EntryDialogLink` (keeps ⌘-click / new tab) or `useEntryDialog().open(...)`; `EntryDialogHost` in the app shell renders it. Back closes a dialog opened in-app; a deep link closes by dropping the keys.
- Layout: a 44px crumb bar (car monogram › title, ×), a scrolling body split into `FormSection`s by hairlines, and a pinned footer (`form.FormFooter`): `esc to cancel` or a slot such as Delete on the left, Cancel and Save `⌘↵` on the right. ⌘↵ / Ctrl+↵ submits from anywhere in the dialog. On phones the footer is one full-width 48px Save (sheets close by swiping down, so no Cancel), with Delete or a secondary action beside it; sheets that use `SubmitButton` (Skip) match it with `size="submit"`.
- **Money dialogs share one order:** amount (`AmountInput`) → what it was for (category chips) → when (date chip) → the rest. Finances › Add transaction and Garage › Add expense both follow it.
- **Common case first.** Rare options sit behind a link or `FormDisclosure`: the date field shows "Only know the month or year?" instead of the Exact / Month / Year toggle; the service form keeps shop, previous owner and notes under "More details".
- The dialog opens on the first field. Closing with unsaved changes asks "Discard changes?". After a save: one toast, close, stay on the page (a new service offers "View" in the toast; a new car opens its page).
- Edit dialogs load their own data and show `FormSkeleton` meanwhile, or `ErrorState` with retry. Opening one waits up to 400 ms for that data (`prefetch*Dialog`, also started on touch / hover of a dialog link), so it usually opens at its final size.
- Native `<input type="date">` is not used anywhere: every date uses the app calendar, so it looks the same on every phone and in both themes.

## In-between states

- **Launch:** `index.html` paints a launch screen (`#launch`, styled inline, in both themes: the Today shape and the docked tab bar on phones, the sidebar and panel on desktop) before any script or stylesheet arrives, and keeps it up until the router has loaded the first page (or the sign-in screen); then it fades in 120 ms (`lib/launch.ts`, `finishLaunch`, with a 10 s fallback). The first load never swaps in a pending view underneath. The account requests are preloaded in `index.html` and the module homes' data by `boot.js`, so they run while the scripts download; the dialog hosts load after launch, when the browser is idle.

- **Loading:** skeletons shaped like the content they replace: `PageSkeleton` (header bars at the real line heights, the page's panels from `LOADING_LAYOUTS`, then list rows) for routes, `FormSkeleton` (sections + pinned Save) for dialogs. They fade in after 150 ms (`animate-reveal`), so fast loads show nothing. Never a spinner for a whole page.
- **Navigating:** the current page stays up; a 2px progress bar runs along the top of the panel after 150 ms. A route only swaps to the pending skeleton after 800 ms.
- **Refetching:** keep the old data on screen (`placeholderData: keepPreviousData`) instead of returning to a skeleton.
- **Saving:** the Save button keeps its label and width; a small spinner replaces the `⌘↵` hint and the button is disabled.
- **Empty:** a neutral 40px icon tile, optional title, one line of help and the main action (with its key hint). No dashed boxes.
- **Errors:** inline where the content would be: icon, "Couldn't load this", the reason and Retry. A failed route shows the same, centred, via the router's `defaultErrorComponent`.

## Motion

Subtle by default: motion explains a change the user just made; it never decorates, and nothing moves on its own. Opacity over movement — no slides, no rises (_phones depart_ for navigation and gestures, below). Tokens in `styles.css`: `--motion-fast` 100 ms (hover, press, exits, indicators), `--motion-base` 150 ms (overlays, content fading in), on `--ease-out`; `--motion-slide` 280 ms on `--ease-slide` for the phone drill-down slide-in (the same curve as swipe-back). `prefers-reduced-motion` turns them all off, including scroll-driven effects.

- **Pages:** on desktop, when the path changes the content panel cross-fades (150 ms, no movement) via the View Transitions API (`defaultViewTransition` in `main.tsx`, `view-transition-name: page` in `PageOutlet`). **Phones use no view transitions** (they freeze the screen on snapshots until the next page renders and fight iOS's own back swipe): a page you drill into slides in from the right as it renders (`animate-page-enter` on the live page, `phonePageEnters` in `lib/nav-transition`), so it can be tapped and scrolled at once; Back, tab-bar switches and tabs inside a page (Settings) are instant, as in iOS. Search-only changes (dialogs, tabs, filters, pages of a list) never animate. Sidebar and bottom bar stay still.
- **Lists:** static by default. Only short lists the user edits in place animate rows in and out: `ListRows animated` / `OverviewSection animated` ("To confirm"), `MotionList` / `useListMotion()` (service items editor, categories, recurring, attachments). Data lists that refetch, filter or page (transactions, timeline, invoices, Today) never animate.
- **Optimistic:** quick, reversible mutations update the cache before the request (`optimistic: [optimisticUpdate(key, fn)]` on `useAppMutation`); errors roll back (or refetch, when other mutations are in flight). Never empty a page optimistically: wait for the server instead. Used for Confirm / Skip recurring income and deleting a transaction.
- **Figures:** headline numbers in `Stat`s roll to a new value only when it changes after the page has settled (`AnimatedMoney`, `AnimatedTotals`, `AnimatedDistance`, `AnimatedCount`), on phones too; multi-currency totals stay plain text so they can truncate.
- **Tabs:** pill tabs slide one indicator (100 ms); panels swap without animation.
- **Sidebar:** one pill slides to the current page (150 ms, `ActiveIndicator`), following the rows while groups move; a module's pages open and close by animating their height (150 ms), and closed groups are `inert`. The page itself never scrolls just because the panel is a few pixels too tall: the shell sizes the panel with the same spacing units as its padding, and the Fitness month grid sizes its rows to the window (the day column beside it scrolls on its own if it holds more).
- **Small things:** buttons scale to .985 while pressed; disclosures and empty states fade in (`animate-fade`); chevrons rotate.
- **Phone gestures:** rows swipe left to reveal actions (200 ms settle, a haptic tick when the swipe will open); charts scrub with a haptic tick per month; completing a reminder shows the done tick (900 ms) with a success haptic. Phone rows darken (`accent`) while pressed.

## Long lists

- Every long list uses `PagedList`. Desktop pages ("‹ Newer · 13–24 of 79 · Older ›"); phones grow as you scroll: rows stay on screen and the next page loads as the end comes into view (a "Load older" button does the same for keyboards and screen readers). Lists built on the client (car Timeline, the household history) show **12 rows a page**; Transactions pages through the API, 25 at a time. Short capped lists (Today's "Later", paid invoices, "Last done") use "Show all N" / "Show less". The page lives in the URL (`?page=2`, absent on page 1) so refresh and Back from a detail return to it; switching car tabs or the Timeline filter starts at page 1. Turning the page scrolls back to the top of the list.
- **Car page tabs:** Overview · Timeline (services, expenses and odometer readings in one list, filter All / Services / Expenses / Odometer in `?show=`) · Reminders · Details (car facts, mileage, costs, last done per item). Old `?tab=history|mileage|expenses|spending` links redirect.
- Paginate the flat, sorted list, then group the page (by year or month). A group heading's count and total describe the **whole** group, even when it continues on the next page.
- Rows under a year or month heading use `format.shortDate` ("19.07"), so the meta line keeps room for the odometer and kind instead of repeating the year.
- Summaries above a list stay compact: a strip (Expenses "This year by category") rather than a row per entry. Side lists cap at 8 with "Show all N".
- A service's "Work done" is a list of typed lines (what was done, optional cost); Enter in a line adds the next one. The total shows the lines' sum while left blank.

## Keyboard

- ⌘K / Ctrl+K or `/` opens the command menu (scoped to the car you are on) (`CommandMenuProvider` in the app shell; `useCommandMenu().open()` from buttons).
- Single-key shortcuts live in `lib/shortcuts.ts` and are bound with `useHotkey`, which ignores keys while typing, with modifiers, or while a dialog is open. Car page: L odometer (opens the reading dialog on Timeline), S service, E expense, R reminder. Garage: C add car. Show the key with `Kbd` on the page's primary button only.

## Phones (v0.5)

Everything here applies below 48rem only; desktop renders exactly as before.

- **Canvas and surfaces:** the canvas is a shade darker (light `#f2f2f4`, dark `#070709`) and cards are white (dark: a raised grey) without an outline, 16px radius, like a native grouped list. Row dividers stay. Pill tabs show the active tab as a raised white chip; sheets are white with a 16px top radius and a 36 × 4 grabber, and never draw a focus ring around the whole sheet.
- **Density and targets:** comfortable keeps 4px spacing and a 15px body; rows are 52px, icon buttons, compact buttons and form fields 44px. Every other small control (chips, segmented options, compact selects, inline row buttons such as Confirm / Mark paid, section links such as "All") gets an invisible 44 × 44 hit area on touch screens (`@media (pointer: coarse)` in `styles.css`), so it stays visually crisp but easy to hit. Controls that draw their own `::after` are left alone.
- **One hero per screen.** Today shows the date above the title, two counts and a full-width invoice total when money is waiting. Garage uses a 36px spending figure. The Finances net figure uses the 3xl and 4xl type sizes. A car page opens on `CarHero` and moves reminders above mileage when maintenance is overdue.
- **Header actions:** one pattern: bare 44px icon buttons (search, +, …). No labelled buttons in the phone top row (a service page shows a pencil and a bin); Log out lives at the end of Settings.
- **One way to add:** the tab bar's Quick add is the place to add things. A header + appears only where it adds something Quick add doesn't (Garage: Add car; a car page: log an entry; Fitness: a session on the chosen day; list pages). No inline Add chips on module homes.
- **Quick add:** a sheet of tinted tiles, three to a row, in labelled groups: Money (Expense, Income, Invoice), Car (Fuel & costs, Service) and Fitness (Training, Weight). Car tiles go to the car whose page you're on, otherwise the one used last (per device); the Car heading shows that car and changes it.
- **Rows:** the title always wins. Long status ("10 days ago · 1,232 km over") moves into the meta line in its status colour, so the trailing slot holds at most a short figure (an amount). Transactions and Timeline amounts use `Money`, so "−MKD" reads as a light prefix.
- **Swipe actions:** reminder rows (Skip, Done), fitness sessions (Skip, Done), unpaid invoices (Mark paid), recurring income to confirm (Skip, Confirm), transactions (Delete). They reuse the same dialogs, mutations, confirmations and toasts as the tap path, which keeps working.
- **Tab bar:** docked to the bottom edge (`tabbar-dock`: solid card colour, a hairline and a soft lift on top, the home-indicator inset below, never less than 12px): Today · Garage · Quick add (a round indigo button in the middle) · Finances · Fitness, each an icon over a 12px label; the current tab is in the accent colour and Today carries a count badge. Settings is not a tab (avatar on each module home). It keeps `view-transition-name: tabbar`, so it never animates with the page.
- **Top row:** sticks for the whole page on a solid canvas (nothing shows through; the large title collapses into it); list filters (`FilterBar`) and the car tabs (`TabsList variant="bar"`: full-width equal tabs with a sliding underline) pin right under it.
- **One target per row:** reminder rows on phones show the done button only (a filled round tile with a visible check, so it never reads as a second status ring); Edit, Skip and Done are on the swipe and Delete is in the edit sheet. Long meta lines wrap (`ListRowText wrapMeta`) instead of ending in "…".
- **Sheet heights:** a phone sheet is capped at 80dvh (`styles.css`); that rule outranks utilities, so a sheet that needs more sets `data-sheet-size` on its `DrawerContent`: `tall` (92dvh, every `FormDialog`) or `full` (96dvh, `FormDialog size="full"` and the invoice preview). A sheet with text fields keeps them at the top, with Done in its header, so the keyboard covers only empty space.
- **A failed submit scrolls to the problem:** `DialogForm` brings the first invalid field into view (`scrollToFirstInvalid`; keyboards also get focus). A row that stands for fields shown elsewhere marks itself `data-invalid`.
- **Add invoice (phones):** a full-width "Write it here / Made elsewhere" switch, the client (a searchable sheet), then the lines as compact rows in one box ("Design work · 10 h × €50 · €500"). A row opens its line in a sheet (unit suggestions as chips, Return moves to the next field, Up / Down / Remove at the end) and swipes left to remove; "Add line" opens a new line at once and drops it again if it is left blank. The total is pinned above the footer's buttons. Everything defaulted (number, period, purchase order, project, dates, currency, shipping) sits under one "Details" row that shows its values ("2026-016 · 01.12.2026 · due 15.12.2026") and opens by itself when one of its fields has an error. The eye opens the preview in a sheet (tap the page to zoom) with Issue & download in it. The due date's calendar offers +7 / +14 / +30 days instead of Today / Yesterday (`DateField quickPicks`). Desktop keeps the in-place editor with the live preview.
- **Add transaction (phones):** a full-width Expense / Income switch, categories as one sideways-scrolling row of pills (tinted icon and the full name, the most used first, a pick from "More…" first), then one details box (For, Date with Today / Yesterday chips, Client, Receipt), so the sheet fits a 360 × 760 screen. "For" is optional: left blank it saves as the category's name.
- **Car expense (phones):** the same layout: centred amount, the categories as tinted pills, then one details box (Date, Odometer, Litres for fuel with the price per litre) and a note.
- **Long forms (phones):** the field that matters comes first and defaulted ones go under "More details": a service starts with Work done, then Date and Odometer side by side (Type under More details); an invoice is Client, then the lines, then "Number, dates and purchase order".
- **Focus on open (phones):** sheets don't focus their first field (the keyboard would cover them). A money sheet focuses its empty amount once it has slid up (`data-phone-autofocus` on `AmountInput`); `TextField autoFocus` applies on desktop only.
- **Confirms (phones):** `ConfirmDialog` / `useConfirm()` render as an action sheet docked at the bottom: title and one line top-left, a 48px primary above a 48px Cancel.
- **Sheet footers with several actions** (an issued invoice): the main action full width, the rest in a "…" menu beside it.
- **Sign-in screens** never auto-focus a field on phones (the keyboard would cover the screen on load).
- **Key hints** (`Kbd`, menu and command shortcuts) are hidden on touch screens at the theme level, wherever they appear.
- **Offline:** one toast that stays ("You're offline · showing what was already loaded") while there's no connection; queries run `offlineFirst` and retry once, so a page shows its cached data or its error with Retry instead of a skeleton that waits.
- **Module homes.** Finances starts with period, category and client filters above the net card. The comparison belongs to earnings. The currency switch controls the chart. Transactions, Invoices and Clients follow as three tiles, then To confirm and Waiting. Highlights appear on desktop. Fitness shows the month with a status key on small screens, the chosen day's sessions and quick picks, then the week's figures. A wide month grid shows workout names and places the selected day alongside it. Garage shows spending, cars and reminders.
- **Figures never clip:** a `Stat` value shrinks to fit (`FitText`) instead of ending in "…"; labels may wrap to two lines. Transactions' month bands show one figure on phones, the month's net in the main currency.
- **Keyboard (Android):** the page shrinks when the keyboard opens (`interactive-widget=resizes-content` in `index.html`), so sheets (80dvh) keep Save above it; the tab bar hides while a page field has focus; `scroll-padding-bottom` keeps scrolled-to fields clear of the tab bar.
- **Charts:** the Garage spending and Finances net cards scrub (tap or drag); Finances shows month initials and a readout line for the chosen month.
- **Tints:** a fixed palette of eight (`tint-*`), one per category icon (`categoryTint`, expense categories) or car (`carTint`), as a 15% tile with the tint as the icon colour.
- **Installed app:** the manifest, `index.html`, `boot.js` and the theme switch share `THEME_COLORS` (the phone canvas), so the status bar and splash match the page in both themes (Chrome also reads the manifest's dark-scheme override).
- **Sign-in screens:** no card on phones: the mark and name in a row on a soft accent glow, a large title, a full-width form with 48px buttons, all in the optical centre of the screen.

## Rules of thumb

- Primary actions use `size="compact"`; icon buttons in rows use `size="icon-compact"`. A form's Save uses `size="submit"` (FormFooter does this for you).
- Boxes use the `surface` utility with their `rounded-lg border`, so they become borderless grouped cards on phones.
- Horizontal strips that scroll on phones use `scrollbar-none` and `-mx-4 px-4` to bleed to the screen edge.
- Prefer one meta line (`a · b · c`, `tabular-nums`) over badges. On phones keep it to the two or three facts that fit without truncating (put the date before free text such as a client name); the rest can be desktop-only.
- **Summary lines** (a page description, Today's line) show one figure for money: `useSummaryTotals` (finances) gives "≈ MKD 586,320" in the main currency when every rate is known, otherwise the main currency first. Exact per-currency amounts stay in rows and tables.
- **Settings** (v0.7): every tab is one centred column (`max-w-2xl`) of grouped rows, like iOS / Linear. Choices save the moment you pick them (`useSavePreferences`: optimistic, a "Saved" toast with Undo, rollback on error); typed values (name, exchange rates) save on blur or Enter. No Save buttons on the page. Longer or sensitive things open in a sheet from an action row that shows where they stand (Password: Set, Passkeys: 2, Recovery codes: 3 left in amber when low, Your details: the invoice header preview). The route loader fetches everything the rows show, and rows reserve their height with `RowValueSkeleton`, so nothing pops in.

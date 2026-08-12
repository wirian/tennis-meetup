# Tennis Meetup MVP UX Design Specification

**Version:** v1
**Status:** UX proposal based on the approved Product Brief v1
**Source of truth:** [Tennis Meetup MVP Product Brief v1](../product/product-brief.md)

This document defines a deliberately small, mobile-first experience for adults who want to answer one question:

> I want to play tennis. Who can I play with?

It does not introduce multi-sport functionality, in-app chat, payments, court booking, leagues, or other features excluded by the Product Brief. Where the Product Brief leaves a product decision open, this document shows the UX dependency and labels any proposed default as a UX Recommendation.

## Confirmed Requirements

These requirements are inherited directly from the approved Product Brief and constrain this UX design:

- Tennis is the first and only supported sport in the MVP.
- Users must be 18 or older.
- The 18+ gate uses explicit self-attestation with two choices: **I confirm I am 18 or older** and **I am under 18**. It collects no date of birth or identity document, and an under-18 response has no self-service reversal.
- The product is available on web, iOS, and Android.
- Matching primarily uses required self-reported skill with optional UTR, location or proximity, and availability.
- Skill is a required structured choice: **Beginner**, **Developing**, **Intermediate**, or **Advanced**.
- UTR is optional, self-reported, and unverified. When entered, it accepts 1.00 through 16.50 inclusive with no more than two decimal places.
- Display name, skill, and entered UTR are visible only in authenticated matching/request contexts. UTR is labelled **Self-reported**; exact location and contact details remain hidden.
- The initial geography is the 12-area Melbourne pilot: Melbourne CBD, Albert Park, Carlton, Richmond, South Yarra, Toorak, Kooyong, Hawthorn, Kew, Brunswick, Essendon, and Brighton.
- Location stores one approved approximate area and one radius of 5, 10, 15, 25, or 50 km; 15 km is the initial default. Device coordinates may resolve an area transiently but are not saved, returned, or application-logged.
- Manual area entry is available when permission is skipped, denied, restricted, unavailable, fails, or resolves outside the pilot.
- Players can create "Looking for a Hit" requests.
- The system may proactively suggest suitable matches.
- Players can select preferred nearby clubs or courts.
- WhatsApp is used for communication after a match is accepted.
- The MVP has no in-app chat.
- The product should not block future support for other sports, but no multi-sport UI or functionality is included now.

## UX Recommendations

These recommendations make the confirmed product direction easy to use; they are not new confirmed product requirements.

- Use a short, progressive onboarding flow with a visible step indicator and save-and-resume behavior.
- Use the approved required self-reported skill scale with optional self-reported UTR.
- Use approximate location, a user-controlled travel radius, and selected clubs/courts; never show an exact home location.
- Use a curated list of nearby clubs/courts at launch rather than a booking or marketplace experience.
- Represent availability as one or more simple date-and-time windows for an active request. Avoid a full calendar in MVP.
- Use list and card layouts with explicit actions. Do not use swipe or dating-style matching.
- Make the user's own request the primary object for reviewing interested players.
- Use a simple request-owner acceptance flow by default, but keep a mutual-confirmation branch available until the acceptance rule is decided.
- Keep contact details hidden until the product-defined acceptance state is reached, then use a clear "Continue in WhatsApp" handoff.
- Provide a basic My Hits area with status labels such as Awaiting confirmation, Upcoming, Active, Completed, and Cancelled. The exact status rules remain open.
- Collect only matching-relevant profile information in MVP. Do not add profile photos, biographies, ratings, or social feeds without product approval.
- Do not request notification permission during onboarding unless proactive notifications are confirmed as an MVP channel.

## Assumptions

These assumptions are used to make the flows concrete. They must not be treated as approved requirements:

- The first use case is one player looking for one other player, rather than groups or events.
- A player has one profile that supplies default matching information for their requests.
- A player can edit request details without changing their underlying profile.
- A player can select one or more preferred clubs/courts, but exact list coverage is not yet defined.
- Exact time, court confirmation, and conversation logistics happen in WhatsApp after acceptance.
- A request can be shown as active, paused, expired, cancelled, or matched; the final status model is open.
- The app can record that a WhatsApp handoff was opened or copied, but it cannot reliably observe what happens inside WhatsApp.
- Basic report and block actions are needed for an adult stranger-matching product, subject to final moderation policy.
- A player can browse requests without revealing their contact details.

## Open Questions

The UX depends on these unresolved product decisions:

1. What skill/UTR compatibility thresholds will matching use when players have different signals or one player has no UTR?
2. Is acceptance one-sided by the request owner, or must both players confirm before a match and WhatsApp handoff?
3. How are WhatsApp contacts exchanged, and what explicit consent is required before contact details are revealed?
4. What is the source and coverage of the club/court list? Can users add missing locations?
5. How are availability windows represented, edited, expired, and compared?
6. Are proactive suggestions in-product only, or do they include push notifications or email?
7. Which profile fields are visible before and after acceptance?
8. Is a verified phone number needed solely for the WhatsApp handoff? Account access is confirmed as Supabase email/password with verification and recovery.
9. What are the report, block, moderation, and urgent-safety workflows?
10. When is a hit considered Upcoming, Active, Completed, or Cancelled if exact scheduling occurs in WhatsApp?

# UX principles

1. **Lead with the user goal.** The primary Home action is "Find a hit"; the product should make its purpose clear before asking for data.
2. **Ask only for information with a visible benefit.** Explain why skill, location, availability, and preferred courts improve suggestions.
3. **Use plain, consistent language.** Define "Looking for a Hit" and "match" in normal language; do not rely on tennis or product jargon.
4. **One primary action per screen.** Secondary actions remain available but visually subordinate.
5. **Show why a request is relevant.** Every suggestion should expose the matching basis in readable terms, such as "Same level range" or "Within your travel radius," subject to the final matching rules.
6. **Keep control with the player.** Users can edit, pause, cancel, dismiss, report, or block without needing to use WhatsApp for product controls.
7. **Make external handoff explicit.** Tell users when they are leaving Tennis Meetup for WhatsApp and what information will be shared.
8. **Use lists, not games.** Do not hide decisions behind swipes, timed interactions, or unexplained ranking.
9. **Design for recovery.** Preserve entered data through back navigation, permission denial, offline failure, and interrupted onboarding.
10. **Prefer privacy-preserving defaults.** Use approximate locations and reveal contact details only after the agreed acceptance state.
11. **Design for broad adult audiences.** Use large touch targets, high-contrast text, short instructions, and forgiving form behavior.
12. **Keep future sports invisible for now.** Use reusable concepts internally, but do not expose sport selection or multi-sport navigation in the MVP.

# Information architecture

```text
Tennis Meetup
├── Welcome and account access
│   ├── Sign up / Sign in
│   └── 18+ eligibility gate
├── Onboarding
│   ├── Basic profile
│   ├── Skill and UTR
│   ├── Location and travel radius
│   ├── Availability
│   ├── Preferred clubs and courts
│   └── Review profile
├── Home
│   ├── Find a hit
│   │   ├── Nearby Looking for a Hit requests
│   │   ├── Suggested matches
│   │   └── Request detail
│   ├── Create a Looking for a Hit request
│   └── Active request summary
├── My Requests
│   ├── Active requests
│   ├── Paused / expired / cancelled requests
│   ├── Request detail
│   └── Interested players
├── My Hits
│   ├── Awaiting confirmation
│   ├── Upcoming
│   ├── Active
│   ├── Completed
│   └── Cancelled
├── Profile
│   ├── View profile
│   ├── Edit matching details
│   └── Location and privacy controls
└── Safety actions
    ├── Report player
    └── Block player
```

The IA deliberately does not include a separate Chat, Community, Sports, Club Marketplace, or Booking area.

# Main navigation structure

## Mobile

Use a four-item bottom navigation bar:

1. **Home** — find a hit, see suggestions, and create a request.
2. **Requests** — manage the user's own Looking for a Hit requests and interested players.
3. **My Hits** — see accepted matches and their current state.
4. **Profile** — edit matching details and privacy controls.

The active tab is indicated by icon and text, not color alone. The current page title remains visible at the top. Do not add a separate tab for Matches; accepted matches appear in My Hits.

## Web

Use the same four destinations in a left sidebar or horizontal top navigation, depending on the available width. On wide screens, use a two-column list/detail layout for requests and hits. Keep the labels, order, URLs, and page titles consistent with mobile.

The primary action "Find a hit" remains visible on Home. "Create a request" is a prominent secondary action on Home and Requests, not a floating action button that obscures content.

# 1. Step-by-step user journey

## Flow A: Sign up and onboarding

**Sequence:** Welcome → Sign up / Sign in → 18+ gate → Basic profile → Skill and UTR → Location and radius → Availability → Clubs and courts → Review profile → Home

1. **Welcome**
   - **User goal:** Understand what Tennis Meetup does.
   - **Interaction:** Select **Find a tennis hit** or **Sign in**.
   - **System response:** Shows the account access screen and a short explanation that users must be 18+.
   - **Recovery:** A user can leave without creating an account.

2. **Sign up / Sign in**
   - **User goal:** Create or access an account.
   - **Interaction:** Enter email and password to create an account or sign in.
   - **System response:** Creates a new account or returns the user to their saved step.
   - **Recovery:** Email verification and password recovery use the configured Supabase return link. Phone and social sign-in are not shown.

3. **18+ eligibility**
   - **User goal:** Confirm eligibility before entering the matching experience.
   - **Interaction:** Complete the confirmed age control and select **Continue**.
   - **System response:** Eligible users continue; under-18 users are stopped with a clear explanation.
   - **Recovery:** Users with an incomplete answer can correct it. Do not offer a bypass.

4. **Matching profile**
   - **User goal:** Provide the minimum information needed to find a suitable player.
   - **Interaction:** Complete each short step. The user can go back and edit earlier answers.
   - **System response:** Saves each completed step and shows progress.
   - **Recovery:** If interrupted, resume at the last saved step with previously entered values retained.

5. **Review profile**
   - **User goal:** Check what will be used for matching.
   - **Interaction:** Review the summary and select **Save profile**.
   - **System response:** Shows a profile-saved confirmation, then takes the user to Home.
   - **Recovery:** **Edit** returns to the relevant step rather than restarting onboarding.

## Flow B: Browse nearby Looking for a Hit requests

**Sequence:** Home → Find a hit → Nearby requests → Request detail

1. **Home**
   - **User goal:** Find someone suitable without creating a request immediately.
   - **Interaction:** Select **Find a hit**.
   - **System response:** Uses the saved profile values as the initial search context and loads nearby active requests.

2. **Nearby requests**
   - **User goal:** Compare a small set of credible options.
   - **Interaction:** Review request cards. Select **Change filters** only if needed.
   - **System response:** Shows request details using plain language: approximate area, level/UTR signal, availability, and preferred club/court.
   - **Recovery:** A user can clear filters, refresh, or change profile details.

3. **Request detail**
   - **User goal:** Decide whether the request is a reasonable fit.
   - **Interaction:** Select **I’m interested** or **Not for me**.
   - **System response:** Sends one expression of interest, disables the duplicate action, and confirms the new state.
   - **Open dependency:** The visibility of the requester and whether interest is enough to expose contact details depend on the acceptance rule.

## Flow C: Create a Looking for a Hit request

**Sequence:** Home → Create a request → When → Where → Review → Publish → Request published → Home / My Requests

1. **Start request**
   - **User goal:** Tell nearby players that they want to play.
   - **Interaction:** Select **Create a request**.
   - **System response:** Prefills matching information from the profile and clearly marks editable values.

2. **When**
   - **User goal:** State when they can play.
   - **Interaction:** Add one or more date-and-time windows.
   - **System response:** Validates that each window is complete and understandable.
   - **Recovery:** Users can remove or edit a window before publishing.

3. **Where**
   - **User goal:** State the area and preferred place.
   - **Interaction:** Confirm the travel radius and select preferred clubs/courts.
   - **System response:** Shows the approximate area that will be used for matching, not an exact address.

4. **Review**
   - **User goal:** Check what other players will see and how the request will be matched.
   - **Interaction:** Review the summary, select **Edit** beside any section, then select **Publish request**.
   - **System response:** Submits once and shows a progress state.
   - **Recovery:** If submission fails, keep all values and offer **Try again**.

5. **Request published**
   - **User goal:** Know that the request is live and what to do next.
   - **Interaction:** Select **View request**, **Find more requests**, or **Go to My Requests**.
   - **System response:** Shows active state and any suitable matches or interested-player count when available.

## Flow D: Express interest in another player's request

**Sequence:** Home → Find a hit → Nearby requests → Request detail → I’m interested → Interest sent

1. The player reviews a request and the visible matching basis.
2. The player selects **I’m interested**.
3. If no additional confirmation is required, the product shows **Interest sent** and explains that the request owner can review it.
4. If the user has already expressed interest, the action is replaced with **Interest sent** and **Withdraw interest** only if that action is approved.
5. The product does not reveal phone numbers or open WhatsApp at this point unless the final acceptance model explicitly permits it.

## Flow E: Review interested players and accept a match

**Recommended default sequence:** Requests → My request → Interested players → Review player → Accept player → Match confirmed → Continue in WhatsApp

**Mutual-confirmation branch:** Requests → My request → Interested players → Review player → Accept player → Awaiting their confirmation → Match confirmed → Continue in WhatsApp

1. **Interested players**
   - **User goal:** Understand who is interested in the user's request.
   - **Interaction:** Open an active request and select **Interested players**.
   - **System response:** Shows a list of players with the relevant matching information and the reason they were surfaced.

2. **Review player**
   - **User goal:** Decide whether the player is suitable and safe to contact.
   - **Interaction:** Select **Accept player**, **Decline**, **Report**, or **Block**.
   - **System response:** Requires confirmation for acceptance if it creates a meaningful contact event; no swipe-only decision.

3. **Acceptance**
   - **Request-owner default:** The product changes the request to matched and enables the WhatsApp handoff.
   - **Mutual-confirmation branch:** The product changes the state to Awaiting confirmation and does not reveal contact details until the other player confirms.
   - **Open dependency:** The final state transition must follow the agreed product rule.

4. **Match confirmed**
   - **User goal:** Know that the product handoff is complete and what to do next.
   - **Interaction:** Select **Continue in WhatsApp**.
   - **System response:** Opens the approved WhatsApp handoff or shows the approved fallback action. The user is told they are leaving Tennis Meetup.

## Flow F: Continue communication through WhatsApp

**Sequence:** Match confirmed → Handoff explanation → Continue in WhatsApp → WhatsApp → Return to My Hits

1. Show the player, request, availability, and preferred club/court summary before handoff.
2. Explain: "You’re leaving Tennis Meetup to arrange the details in WhatsApp."
3. Show the primary action **Continue in WhatsApp** and a secondary **Not now**.
4. Open the approved WhatsApp route. Do not build or imply an in-app conversation.
5. On return, show the hit in My Hits with the appropriate status.

If WhatsApp is unavailable, show the product-approved fallback, such as a copy action or web handoff. The exact fallback is an Open Question, not an assumed requirement.

## Flow G: View upcoming and active hits

**Sequence:** My Hits → Upcoming / Active → Hit detail

1. The player opens **My Hits** from the main navigation.
2. The product groups accepted matches into clear status sections or filters: **Awaiting confirmation**, **Upcoming**, **Active**, **Completed**, and **Cancelled**.
3. Each hit card shows the other player's display name or alias, the relevant date/time window, preferred club/court, and the next action.
4. The player selects a card to open Hit detail.
5. The player can continue to WhatsApp, cancel the hit, or mark it complete when that control is available.

The exact definitions of Upcoming and Active depend on whether a date/time is confirmed inside Tennis Meetup or only represented as an availability window. Do not claim a precise schedule when the product does not have one.

## Flow H: Cancel or complete a hit

**Cancel sequence:** My Hits → Hit detail → Cancel hit → Confirm cancellation → Cancelled state

1. The player selects **Cancel hit**.
2. A confirmation dialog states the consequence: "This will remove the hit from your active list. You may still need to let the other player know in WhatsApp."
3. The player selects **Keep hit** or **Cancel hit**.
4. The product updates the state and shows **Hit cancelled**.
5. The player can return to My Hits. Do not automatically send a WhatsApp message unless that integration is explicitly approved.

**Complete sequence:** My Hits → Hit detail → Mark hit complete → Confirm completion → Completed state

1. The player selects **Mark hit complete** when the control is available.
2. A lightweight confirmation asks: "Did you play this hit?" with **Yes, mark complete** and **Not yet**.
3. The product marks the hit Completed only after confirmation.
4. Optionally show a short, dismissible follow-up asking whether the hit was arranged or completed. This is a UX Recommendation and not a required rating or review system.

# 2. Screens involved

## Screen inventory

| ID | Screen or state | Purpose | Entry points |
|---|---|---|---|
| S01 | Welcome | Explain the value and provide account access. | First visit, signed-out state |
| S02 | Sign up / Sign in | Create or access an account using the approved auth method. | Welcome, expired session |
| S03 | 18+ eligibility gate | Enforce the adult-only boundary before matching. | New account |
| S04 | Onboarding shell | Show progress, save/resume, and step navigation. | Eligible new user |
| S05 | Basic profile | Capture the minimum player identifier needed in the product. | Onboarding |
| S06 | Skill and UTR | Capture the matching level signal. | Onboarding, Profile edit |
| S07 | Location and travel radius | Set approximate matching area and distance preference. | Onboarding, Profile edit, request creation |
| S08 | Availability | Set date-and-time windows for matching. | Onboarding, request creation |
| S09 | Preferred clubs and courts | Select places relevant to matching. | Onboarding, request creation |
| S10 | Review profile | Confirm matching information before saving. | Onboarding |
| S11 | Home | Make Find a hit and Create a request obvious; show current activity. | Main navigation |
| S12 | Nearby requests | Browse active Looking for a Hit requests. | Home |
| S13 | Request detail | Review a request and express interest. | Nearby requests, My Requests |
| S14 | Create request: When | Create or edit request availability. | Home, My Requests |
| S15 | Create request: Where | Create or edit request area and preferred places. | Create request |
| S16 | Create request: Review | Check request details before publishing. | Create request |
| S17 | Request published | Confirm active publication and next actions. | Publish request |
| S18 | My Requests | Manage active, paused, expired, and cancelled requests. | Main navigation |
| S19 | Interested players | Review people who expressed interest in the user's request. | My Requests, Request detail |
| S20 | Player review | Review a candidate and accept, decline, report, or block. | Interested players |
| S21 | Awaiting confirmation | Show a pending mutual-confirmation state if required. | Player review |
| S22 | Match confirmed | Confirm the accepted state and present WhatsApp handoff. | Player review, incoming confirmation |
| S23 | WhatsApp handoff | Explain external navigation and provide the next action. | Match confirmed |
| S24 | My Hits | View awaiting, upcoming, active, completed, and cancelled hits. | Main navigation |
| S25 | Hit detail | Show status, relevant details, WhatsApp action, and controls. | My Hits |
| S26 | Cancel confirmation | Prevent accidental cancellation. | Hit detail |
| S27 | Complete confirmation | Confirm a hit was played before changing state. | Hit detail |
| S28 | Profile | View and edit matching inputs and privacy choices. | Main navigation |
| S29 | Location permission explainer | Explain why location helps and offer a manual fallback. | Location step |
| S30 | Report / block sheet | Let a user report or block another user safely. | Request detail, Player review, Hit detail |
| S31 | Global offline / session state | Preserve progress and explain recovery when the service or session is unavailable. | Any authenticated screen |

## Meaningful states that must be designed

- Loading: first load, refresh, submitting, and returning from WhatsApp.
- Empty: no nearby requests, no interests, no hits, no search results, no preferred courts selected.
- Error: invalid form, offline, service failure, stale request, expired session, blocked/removed player, and unknown handoff result.
- Confirmation: saved profile, published request, interest sent, match accepted, cancellation, and completion.
- Permission: location allowed, denied, restricted, unavailable, and manually entered.

# 3. Fields and buttons on each screen

## S01-S03: Welcome, account access, and 18+ gate

### Welcome (S01)

**Content:**

- Heading: **Find someone to play tennis with**.
- Supporting text: **Match by level, location, and availability. Arrange the details in WhatsApp after you agree to play.**
- Short adult boundary: **Tennis Meetup is for people aged 18 and over.**

**Controls:**

- **Create account** — starts sign-up.
- **Sign in** — opens account access.
- Optional text link **How it works** — shows the three-step explanation without adding a new product area.

### Sign up / Sign in (S02)

- Email address — required, clearly labeled, with email keyboard/autocomplete where supported.
- Password — required, clearly labeled, with a show/hide control that has an accessible name.
- **Create account** or **Sign in** — validates and submits the selected mode.
- **Back** — returns to Welcome.
- **Forgot password** — sends recovery instructions and shows the same confirmation regardless of whether an account exists.
- Email-verification state — asks the user to check their email without exposing account-existence details.

Do not ask for tennis information on the credential screen. Keep account creation and profile creation conceptually separate.

### 18+ eligibility gate (S03)

- Required single-choice field: **Are you 18 or older?**
- Choice: **I confirm I am 18 or older**.
- Choice: **I am under 18**.
- Short explanation: **You must be 18 or older to use Tennis Meetup MVP.**
- **Continue** — validates eligibility.
- An under-18 response shows a non-judgmental blocked state, does not continue, and cannot be changed through self-service.

Do not use a hidden age gate or allow the user to continue while the answer is incomplete. Do not request or display a date of birth or identity-document control.

## S04-S10: Onboarding and profile

### Onboarding shell (S04)

- Progress indicator: **Step X of Y** plus the step name. Do not rely on a progress bar alone.
- **Back** — returns to the previous step and preserves values.
- **Save and exit** — saves completed values and returns to Home or a resumable onboarding state.
- **Continue** — validates the current step and advances.
- **Skip** — not shown for required fields; only shown for optional inputs and accompanied by the consequence.

### Basic profile (S05)

Recommended minimum field:

- Display name or alias — required to identify the player in requests; use plain helper text such as **This is the name other players will see.**

Not included by default:

- Profile photo, biography, social links, ratings, or public age. Adding these requires product approval.

Actions:

- **Continue** — saves the display name and advances.
- **Back** — returns to the previous step.

### Skill and UTR (S06)

- Skill level — required radio group or accessible select with these ordered choices:
  - **Beginner** — I am learning the basics and building short rallies.
  - **Developing** — I can serve, rally, keep score, and play casual sets.
  - **Intermediate** — I can sustain rallies and play full matches consistently.
  - **Advanced** — I use reliable strokes and tactics in regular competitive play.
- Self-reported UTR — optional decimal field accepting 1.00 through 16.50 inclusive and no more than two decimal places.
- Help text: **Use the level that best describes your current tennis. If you enter a UTR, other players will see it labelled Self-reported.**
- **Continue** — validates the selected level and any UTR value.
- **I don’t know my UTR** — clears UTR and continues with the required skill value.

### Location and travel radius (S07)

- Approximate area — required for matching; choose one approved Melbourne pilot area populated from location permission or manual catalogue search.
- Travel radius — required radio group or accessible select with 5 km, 10 km, 15 km, 25 km, and 50 km; default to 15 km for a new preference. Do not use a slider alone.
- **Use my location** — opens the permission explainer and then the system permission prompt.
- **Enter an area manually** — opens area search or a text/select control.
- **Continue** — validates that an area and radius exist.
- Helper text: **We use an approximate area for matching. Your exact location is not shown to other players.**

### Availability (S08)

Recommended MVP control:

- Availability window — required; date, start time, and end time.
- **Add another time** — adds another window, subject to a configured maximum if one is later agreed.
- Each window has **Edit** and **Remove**.
- **Continue** — validates all windows.
- Helper text: **Choose times when you could realistically play. You can update this later.**

### Preferred clubs and courts (S09)

- Search nearby clubs/courts — searchable list, not a booking interface.
- Selected places — multi-select chips or list with remove controls.
- **Use selected places** or **Continue** — saves selection.
- Recommended optional behavior: **I’m open to nearby courts** when no preferred place is selected.
- Helper text: **These places help us suggest practical matches. They do not reserve a court.**

If selecting a place is required by the product decision, replace the optional behavior with a clear required-state message; do not silently assume it is required.

### Review profile (S10)

Show one summary grouped into:

- About you — display name or alias.
- Level — skill and UTR status.
- Area — approximate area and travel radius.
- When — availability windows.
- Where — preferred clubs/courts.

Controls:

- **Edit** beside each group — returns to the relevant step.
- **Save profile** — commits all values.
- **Back** — returns without losing entries.

Do not show an exact address, phone number, or contact details in this review.

## S11-S13: Home, nearby requests, and request detail

### Home (S11)

Content hierarchy:

1. Heading: **Who can you play tennis with?**
2. Primary CTA: **Find a hit**.
3. Secondary CTA: **Create a request**.
4. Active request card, if present: status, availability, area, preferred place, and **View request**.
5. Suggested matches section, if available: a small number of explainable cards.
6. Upcoming or active hit summary, if present: status and **View hit**.
7. A compact **Update my matching details** link when profile data is stale or incomplete.

Do not make a dashboard full of metrics, social activity, or unrelated content.

### Nearby requests (S12)

Controls:

- Search or filter context — starts from the profile's area, radius, availability, and level.
- **Change filters** — opens a simple filter panel; do not require users to understand matching logic.
- **Clear filters** — restores the profile-based defaults.
- **Refresh** — reloads active requests.

Request card content:

- Display name or alias, subject to visibility rules.
- Level/UTR signal.
- Approximate area and distance band, not exact address.
- One or more availability windows.
- Preferred club/court, if selected.
- Short plain-language match explanation, such as **Matches your area and Saturday morning availability**.
- Status: active only; stale or cancelled requests are not listed.
- **View request**.

### Request detail (S13)

Content:

- Request title: **Looking for a Hit**.
- Request status: Active, Interest sent, Matched, or no longer available.
- Matching summary: level/UTR signal, approximate area, availability, preferred club/court.
- Privacy note: **Contact details are not shared until the agreed match step.**

Actions:

- **I’m interested** — sends one expression of interest.
- **Not for me** or **Back to requests** — dismisses without sending interest.
- **Report** and **Block** — secondary safety actions.
- After interest: **Interest sent** status; optional **Withdraw interest** only if product policy approves it.

Do not add an in-app chat button or a phone number here.

## S14-S18: Create, publish, and manage requests

### Create request: When (S14)

- Reuse current profile availability as the default, with **Edit** rather than asking the user to re-enter it.
- Add/edit date-and-time windows.
- **Continue to where**.
- **Cancel** — warns if there are unsaved changes, then returns without changing the existing request.

### Create request: Where (S15)

- Show approximate area and radius from the profile.
- **Change area** and **Change radius**.
- Select or edit preferred clubs/courts.
- **Continue to review**.
- **Back** — returns to When.

### Create request: Review (S16)

- Summary sections: Level, When, Area and radius, Preferred clubs/courts.
- **Edit** on each section.
- **Publish request** — single primary action.
- **Save and exit** — saves a draft only if drafts are approved; otherwise preserve values locally/session-side and return to the current request state.
- **Cancel** — returns to the previous screen with an unsaved-change warning when needed.

### Request published (S17)

- Success heading: **Your request is live**.
- Explanation: **We’ll show it to suitable nearby players. You can update or cancel it from My Requests.**
- **View my request**.
- **Find a hit**.
- **Go to My Requests**.

### My Requests (S18)

Use simple status filters or sections:

- Active.
- Paused.
- Expired.
- Cancelled.
- Matched, if the acceptance model uses that state.

Each request card includes its key details, status, interested-player count when available, and:

- **View request**.
- **Edit request**.
- **Pause request** or **Resume request**.
- **Cancel request**.
- **View interested players** when there is at least one.

Avoid destructive actions in a card overflow menu without a confirmation step.

## S19-S23: Interest review, acceptance, and WhatsApp

### Interested players (S19)

Content:

- Request summary at the top so the user knows which request they are reviewing.
- Count and status: **3 people are interested** or **No one has expressed interest yet**.
- Player cards with the approved visible fields only.
- Matching explanation for each player.

Actions:

- **Review player**.
- **Decline** — removes the player from the active review list according to the final state model.
- **Report** / **Block**.
- **Back to request**.

### Player review (S20)

Show:

- Display name or alias.
- Skill/UTR signal.
- Approximate area and travel radius relationship.
- Availability overlap.
- Preferred clubs/courts.
- A plain-language explanation of the match.

Actions:

- **Accept player** — primary action.
- **Decline** — secondary action.
- **Report** and **Block** — safety actions with clear consequences.
- **Back to interested players**.

Require a confirmation dialog for acceptance if it reveals contact details, changes another user's state, or creates a match. Do not use a generic "Are you sure?" message; name the consequence.

### Awaiting confirmation (S21)

Use only if mutual confirmation is approved:

- Heading: **Waiting for confirmation**.
- Explanation: **The other player must confirm before you can continue in WhatsApp.**
- **Back to My Hits**.
- Optional **Cancel match request** only if the final state model supports it.

No contact details or WhatsApp action is shown in this state.

### Match confirmed (S22)

- Heading: **You have a tennis match** or the final approved plain-language variant.
- Show both players' relevant matching details, availability, and preferred club/court.
- State what has and has not happened: **You have agreed to connect. Arrange the exact time and court in WhatsApp.**
- **Continue in WhatsApp** — primary action.
- **Not now** — returns to My Hits without losing the match.
- **Cancel this hit** — destructive action, visually secondary.

### WhatsApp handoff (S23)

- External-action explanation.
- Summary of the person and hit context.
- **Continue in WhatsApp**.
- **Not now**.
- If approved, **Copy contact** or another fallback, with a clear notice that the copy action exposes contact information to the user.

The screen must never imply that Tennis Meetup can see or moderate the WhatsApp conversation.

## S24-S30: My Hits, profile, permission, and safety

### My Hits (S24)

Recommended layout:

- Top filter or segmented control: **Needs action**, **Upcoming**, **Active**, **Past**.
- Cards with player, availability/date, preferred court, status, and next action.
- **View details**.
- **Continue in WhatsApp** for accepted matches.

Empty messages:

- No upcoming hits: **No upcoming hits yet. Find a hit or create a request to get started.**
- No active hits: **You do not have an active hit right now.**
- No past hits: **Completed or cancelled hits will appear here.**

### Hit detail (S25)

Show:

- Current status and a short explanation.
- Other player display name or alias.
- Relevant level/UTR, approximate area, availability, and preferred club/court.
- WhatsApp handoff status if measurable: Not opened, Opened, or Unknown.

Actions:

- **Continue in WhatsApp** — available after the approved acceptance state.
- **Cancel hit** — available while cancellable.
- **Mark hit complete** — available when the final status rule permits.
- **Report** / **Block**.
- **Back to My Hits**.

### Profile (S28)

- View the matching summary.
- **Edit profile**.
- **Change location and radius**.
- **Change availability**.
- **Change preferred clubs/courts**.
- **Sign out**.

Do not add social profile controls or sport selection.

### Location permission explainer (S29)

- Heading: **Use your location to find nearby players**.
- Explanation: **Allow location once to find an approximate Melbourne area. Tennis Meetup does not save your device coordinates.**
- **Allow location** — invokes the operating-system permission prompt.
- **Enter an area manually** — continues without device permission.
- **Not now** — same manual fallback, if the user has not yet denied the prompt.

### Report / block sheet (S30)

- **Report player** — opens a short, final-policy-dependent reason list and optional detail.
- **Block player** — explains that the player will no longer be surfaced to this user, subject to final policy.
- **Cancel** — closes without action.

After success, show a confirmation and remove or hide the affected player/request according to the final moderation rules. Do not force the reporting user to explain sensitive details in a long form.

# 4. Validation and error states

## Form validation rules

| Field or action | Trigger | Behaviour and message | Recovery |
|---|---|---|---|
| Account credentials | Continue or blur where appropriate | Identify the specific missing or invalid field in plain language. | Correct the field and retry. Preserve other entries. |
| Age gate | Continue | If incomplete: **Confirm that you are 18 or older to continue.** If under 18: **Tennis Meetup MVP is for people aged 18 and over.** | Choose an answer before submission. After an under-18 response is submitted, stop access and provide no self-service reversal. |
| Display name | Continue | **Enter a name or alias other players can recognize.** | Focus the field and preserve other steps. |
| Skill level | Continue | **Choose the level that best describes your current tennis.** | Select Beginner, Developing, Intermediate, or Advanced. |
| UTR | Continue or field blur | **Enter a UTR from 1.00 to 16.50 using no more than two decimal places, or leave it blank.** | Correct or remove the value; preserve the display name and skill. |
| Approximate area | Continue | **Choose an area so we can find nearby players.** | Use location or enter area manually. |
| Travel radius | Continue | **Choose a travel radius of 5, 10, 15, 25, or 50 km.** | Select one approved value; retain the area selection. |
| Availability window | Add/continue | **Add a date, start time, and end time.** End time must be after start time. | Edit or remove the incomplete window. |
| Preferred club/court | Continue | If optional, allow no selection with an explicit explanation. If required, **Choose at least one preferred club or court.** | Select a place or use the approved nearby-court option. |
| Request publish | Publish | **Check the highlighted details before publishing your request.** Do not lose entered values. | Return to the first invalid section. |
| Expression of interest | Tap action | If already sent: **You have already expressed interest in this request.** | Show current state; prevent duplicate submission. |
| Accept player | Accept | If the request changed: **This request is no longer available.** | Return to Interested players and refresh. |
| Cancel hit | Confirm | Explain consequence, not just a generic warning. | Keep or confirm cancellation. |
| Complete hit | Confirm | **Confirm that this hit is complete before moving it to Past.** | Choose Not yet or confirm. |

## Loading states

- **Initial screen load:** Show the page heading and a skeleton for the main content. Avoid a blank screen.
- **Nearby requests:** Show request-card skeletons and the active filter context. If loading exceeds a useful threshold, offer **Try again**.
- **Profile save:** Keep the button label and add a progress indicator; prevent duplicate submission while saving.
- **Request publish:** Disable **Publish request** after the first tap, show **Publishing...**, and preserve the review data.
- **Interest or acceptance:** Disable the action while the server confirms the state. Do not optimistically show a match if the outcome is unknown.
- **My Hits:** Show status skeletons; do not interpret a temporarily empty response as "no hits" until loading completes.
- **Return from WhatsApp:** Refresh the relevant hit status, but do not claim that a conversation was completed based only on returning.

## Empty states

### No nearby requests

Heading: **No nearby hits yet**
Body: **Try widening your travel radius or create a request so suitable players can find you.**
Actions: **Change filters**, **Create a request**.

### No suitable matches

Heading: **No close matches right now**
Body: **There may not be a player with a similar level, location, and availability yet.**
Actions: **Adjust availability**, **Change radius**, **Create a request**.

### No interested players

Heading: **No one has expressed interest yet**
Body: **Keep your request active or update the time and place to improve the chance of a match.**
Actions: **Edit request**, **Keep request active**.

### No hits

Heading: **No hits yet**
Body: **Find a nearby request or create your own Looking for a Hit request.**
Actions: **Find a hit**, **Create a request**.

Empty states should never imply a system failure. They should distinguish a valid lack of supply from a loading or network error.

## Error states and recovery

| State | Message | Focus and recovery |
|---|---|---|
| Location denied | **We could not use your device location. You can still enter an area manually.** | Focus **Enter an area manually**; allow retry from Profile. |
| Location unavailable | **Your location is not available right now.** | Offer retry and manual area entry. |
| Location outside pilot | **That location is outside the current Melbourne pilot areas.** | Focus manual area search and retain the 15 km default or existing radius. |
| Network offline | **You’re offline. Your changes are saved on this screen and will be sent when you’re connected.** | Keep inputs; show retry when connection returns. Only claim local save if supported. |
| Request load failed | **We couldn’t load nearby requests.** | Offer **Try again** and **Back to Home**. Preserve filter choices. |
| Publish failed | **Your request was not published. Your details are still here.** | Offer **Try again** and **Edit request**. |
| Action result unknown | **We couldn’t confirm whether that action completed.** | Refresh status; do not allow a duplicate action until the status is known or safely retried. |
| Request expired | **This request is no longer active.** | Remove acceptance actions; offer **Find another hit**. |
| Player unavailable | **This player is no longer available for this request.** | Return to the list and refresh. |
| WhatsApp unavailable | **We could not open WhatsApp.** | Use the product-approved fallback, such as retry or copy contact, only if approved. |
| Session expired | **Your session has ended. Sign in again to continue.** | Preserve safe local form data where possible; return to the interrupted step after sign-in. |
| Report failed | **Your report was not sent.** | Allow retry without forcing the user to re-enter the reason. |
| Block failed | **We could not block this player.** | Allow retry and provide a temporary hide action only if supported. |

Technical details such as HTTP codes, stack traces, or provider names must not be shown to users.

## Confirmation states

- **Profile saved:** **Your profile is ready.** Primary action **Find a hit**.
- **Request published:** **Your request is live.** Primary action **View my request**.
- **Interest sent:** **Interest sent. The request owner can review it.** Primary action **Find another hit** or **View My Hits**, depending on the final state model.
- **Player accepted:** **Match confirmed.** Primary action **Continue in WhatsApp**.
- **Awaiting confirmation:** **Waiting for confirmation.** Do not show WhatsApp until the required state is reached.
- **Cancellation:** **Hit cancelled.** Explain that the user may still need to tell the other player in WhatsApp.
- **Completion:** **Hit marked complete.** Make any optional feedback dismissible.
- **Report/block:** **Thanks. Your action has been recorded.** State the immediate product effect without promising an outcome the system cannot guarantee.

## Permission states, especially location

1. **Not requested:** Show S29 before the operating-system prompt. Explain benefit, approximate use, and manual fallback.
2. **System prompt shown:** Keep the product screen behind the prompt simple and do not submit the form until a result is returned.
3. **Allowed:** Use approximate location to prefill the area, show the selected area for confirmation, and allow manual correction.
4. **Denied once:** Do not repeatedly prompt. Offer manual area entry and a **Try location again** action from Profile or the location step.
5. **Permanently denied or restricted:** Explain how to enable it in device settings only if that is helpful, but always keep manual entry available.
6. **Unavailable:** Treat as a valid service limitation; use manual entry.
7. **Manual entry:** Show the area and radius that will be used. Do not claim exact GPS precision.
8. **Notifications:** Do not request notification permission in onboarding until proactive notification channels are confirmed. If later approved, ask in context after the user understands the benefit.

# 5. Accessibility notes

- Use one clear page heading per screen and semantic heading levels for sections such as Level, When, and Where.
- Associate every field with a visible label, helper text, and error message. Do not use placeholder text as the only label.
- Use explicit labels for skill choices, availability controls, filters, and request statuses. Status must not be conveyed by color alone.
- Maintain logical focus order: heading, summary/context, form fields, primary action, secondary actions.
- After a validation error, move focus to the first invalid field and announce the error; do not move focus to a generic banner only.
- After a successful save, publish, interest, or acceptance action, announce the confirmation and move focus to the new state or its primary next action.
- When lists refresh, announce the result count or empty state without forcing screen-reader users to reread the whole page.
- Ensure dialogs and bottom sheets trap focus while open, return focus to the triggering control after close, and expose a clear accessible name.
- Make every action keyboard reachable on web, including card controls, filters, add/remove availability windows, and report/block actions.
- Use touch targets of at least 44 by 44 CSS pixels; keep destructive actions separated from primary actions.
- Support text resizing and dynamic type without clipping field labels, request cards, status chips, or bottom navigation.
- Maintain sufficient contrast for text, controls, focus indicators, disabled states, and status labels.
- Do not rely on swipe, drag, hover, motion, or color as the only way to discover or complete an action. A radius control must have a non-slider alternative.
- Provide a reduced-motion mode. Avoid animated card transitions that obscure status changes.
- Use clear date and time formats that include the day and time zone where needed; do not rely on ambiguous numeric dates.
- Avoid announcing exact location or contact details aloud in contexts where a user may be sharing a screen or device; use the final privacy rule to determine content.
- Use plain language and explain UTR, radius, and WhatsApp handoff at the point of use.
- Test the full flow with keyboard-only navigation, VoiceOver/TalkBack, screen magnification, high-contrast settings, large text, and reduced motion.

# 6. Mobile-first recommendations

- Use a single-column layout with a consistent top title and a fixed bottom navigation bar.
- Keep one primary CTA visible near the bottom of the viewport, above the safe-area inset. Avoid placing two competing full-width primary buttons together.
- Use short, vertical onboarding steps. Keep the step name and **Step X of Y** visible while scrolling.
- Preserve form values when the keyboard opens, the user changes orientation, or the user navigates back.
- Place labels and helper text above inputs so the keyboard does not hide context. Scroll the focused field into view.
- Use native date/time pickers where accessible, with a readable summary after selection.
- Use a searchable list with checkboxes for clubs/courts instead of a dense map-first experience. A map is not required to test the core value.
- Use cards with full-width **View request** or **Review player** actions. Do not require a swipe gesture to reveal actions.
- Use bottom sheets for filters and report/block actions; include a visible close button and preserve the underlying context.
- Use confirmation dialogs for cancellation and acceptance only when the consequence is meaningful; do not over-dialog routine actions.
- Keep the request summary visible during review and after publish so users know what is live.
- Support save-and-resume. If local draft persistence is not supported, clearly state that values are retained only during the current session before the user exits.
- Handle poor connectivity without blanking the current screen. Show stale content with a timestamp only if the product can distinguish stale data.
- Keep external WhatsApp handoff clear on small screens: the person, the request, the preferred place, and the primary handoff button should fit without requiring a long scroll.
- Do not use dense tables, hover-only tooltips, or small overflow menus for core actions.

# 7. Differences between mobile and web

| Area | Mobile | Web |
|---|---|---|
| Main navigation | Four-item bottom navigation: Home, Requests, My Hits, Profile. | Left sidebar or top navigation with the same four labels and order. |
| Home | Stacked cards; one primary action above the fold. | Wider summary layout; active request and suggestions can sit in adjacent columns. |
| Request browse | Full-screen list; filters open in a bottom sheet. | List/detail split view; filters can remain visible in a side panel. |
| Request detail | Full-screen page with sticky primary action where safe. | Detail pane or page with primary action in a consistent right or top area. |
| Create request | Single column with progressive steps. | Single column or narrow centered form; use extra width for a persistent review summary, not extra fields. |
| Interested players | Stacked review cards; one player per screen or expanded card. | List on the left and selected player detail on the right. |
| Hit detail | Full-screen page; cancellation/completion actions near the bottom. | Detail page or side panel; keep status and actions visible without scrolling excessively. |
| Dialogs and sheets | Bottom sheets for filters and safety; dialogs for destructive confirmation. | Modal dialogs or side panels, with full keyboard focus management. |
| Input | Native keyboard, date/time pickers, dynamic type, device permission prompts. | Keyboard-first forms, browser autofill only where safe, explicit focus styles, and no hover-only information. |
| Persistence | Save-and-resume when switching apps; handle interrupted permission prompts. | Preserve progress across refresh only if approved and safe; handle multiple tabs and stale state. |
| WhatsApp | Open the mobile app or approved mobile web fallback. | Open WhatsApp Web or approved browser fallback; show a clear return path to Tennis Meetup. |
| Responsive behaviour | Do not hide core actions behind a hamburger menu if bottom navigation is available. | At narrow widths, switch to the mobile information hierarchy; at wide widths, show list/detail without changing terminology. |

The product should not become a different experience on web. The same task order, terms, status labels, and primary actions must remain consistent.

# 8. UX risks or confusing areas

| Priority | Risk or ambiguity | Why it matters | Mitigation or validation |
|---|---|---|---|
| High | Acceptance and WhatsApp consent are unresolved. | The most important state transition and privacy boundary cannot be finalized without this decision. | Resolve before architecture; prototype both one-sided and mutual-confirmation branches with users. |
| High | Contact visibility remains unresolved. | Users may misunderstand who receives contact details after acceptance. | Keep location approximate and exact coordinates private; resolve contact consent before the handoff story. |
| High | Empty local supply can make the product appear broken. | A valid no-results state may be mistaken for a technical failure. | Use honest empty states, constrained launch geography, and measure qualified-match rate. |
| High | Skill/UTR terminology and scale are not defined. | People may not know which level to choose, producing poor matches and abandonment. | Define the scale, add plain-language examples, and test self-reported versus UTR flows. |
| High | Availability and hit status may be inconsistent with WhatsApp. | Users may see an Upcoming or Active hit without a confirmed time or court. | Define the status model; distinguish availability windows from confirmed logistics. |
| Medium | Users may confuse their profile with a request. | Editing a profile and editing one request can have different effects. | Label them separately, show inherited values, and explain when a request copies profile data. |
| Medium | Onboarding may feel long before the user sees value. | Multi-step forms can cause abandonment. | Show the benefit of each step, save progress, and measure completion by step. |
| Medium | Proactive suggestions may feel intrusive. | Notification timing and frequency are open, and poor suggestions reduce trust. | Start with in-product suggestions and explain why each was shown. |
| Medium | Users may expect Tennis Meetup to mediate WhatsApp conversations. | The external handoff can create unclear responsibility and safety expectations. | State clearly that WhatsApp is external and define report/block support. |
| Medium | Cross-platform differences could fragment the experience. | Web, iOS, and Android need the same core loop but have different permissions and handoff behaviours. | Use a shared IA and content model; test permission and WhatsApp paths on each platform. |
| Low | "Hit", "match", "request", and "interest" may be confused. | Similar terms can make status and next actions unclear. | Use a mini glossary in UX copy and test labels with non-technical adults. |
| Low | Club/court list coverage may be incomplete. | Users may think the product does not support their preferred place. | Offer a clear missing-place path if approved and measure coverage gaps. |

# Important UX edge cases

- A user is under 18 after creating an account: stop access to the MVP and do not show matching data.
- A user denies location permission: continue with manual area entry; do not trap the user in a permission loop.
- A request becomes unavailable while a player is viewing it: replace the interest/accept actions with an unavailable state and offer nearby requests.
- Two users act on the same interested player at nearly the same time: show the confirmed server state and avoid duplicate matches.
- A player expresses interest in their own request: prevent the action with a clear explanation.
- A player already has an active request and tries to create another: allow only if the product decision supports multiple requests; otherwise explain the limit and link to edit the existing request. This is an Open Question.
- A request's availability window has passed: expire or hide it according to the final expiry rule; do not leave a stale card actionable.
- A user's profile changes after a request is published: explain whether the existing request updates automatically or retains a snapshot. Do not silently change a live request until the rule is decided.
- A selected club/court is removed from the available list: preserve the old value as unavailable and ask the user to choose a replacement before republishing.
- A user returns from WhatsApp without sending a message: keep the match valid and do not claim contact was completed.
- WhatsApp opens the wrong account or the handoff is cancelled: return to the handoff screen with a retry or approved fallback.
- The user is offline after entering a form: preserve visible input, clearly distinguish local preservation from server save, and prevent a false success.
- A report or block occurs from an accepted hit: hide the affected user according to the approved policy and keep the reporting path available if the current state requires follow-up.
- A player is blocked or deactivated while another user is reviewing them: remove contact actions and explain that the player is no longer available.
- A user has multiple browser tabs or devices open: refresh the affected request or hit after a state-changing action and explain when another session changed it.
- A user tries to cancel or complete an already-cancelled/completed hit: show the current state and do not apply the action twice.

# Remaining product questions affecting architecture and implementation

Authentication, 18+ self-attestation, core skill/UTR, and approximate-location boundaries are now confirmed. The following decisions still affect data models, permissions, integrations, or state transitions:

1. **Player matching model** — skill/UTR compatibility thresholds, missing-UTR behavior, and how a match is explained.
2. **Club/court data source** — curated data, provider, user-entered places, coverage, and update ownership.
3. **Availability and expiry** — window format, time zone, recurring versus one-off support, request expiry, and stale-state rules.
4. **Acceptance state machine** — one-sided acceptance versus mutual confirmation, duplicate-action handling, and the exact point at which a match exists.
5. **WhatsApp handoff and contact consent** — phone/contact exchange method, deep link or web fallback, what contact data is exposed, and what is measurable.
6. **Hit lifecycle** — definitions for Awaiting confirmation, Upcoming, Active, Completed, Cancelled, and who can change each state.
7. **Proactive suggestions** — in-product only versus push/email, opt-out requirements, frequency, and event triggers.
8. **Safety and moderation** — report/block data, moderation ownership, deactivation behavior, retention, and urgent escalation path.
9. **Profile visibility and privacy** — exact fields visible before and after acceptance, and whether any user verification signal is shown.
10. **Instrumentation boundary** — which events are required to measure activation, qualified matches, acceptance, handoff, and completed hits without observing private WhatsApp conversations.

Future implementation should continue treating the unresolved items above as open decisions rather than confirmed product rules.

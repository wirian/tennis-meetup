# Tennis Meetup MVP Product Brief v1

**Version:** v1
**Last updated:** 12 August 2026
**Status:** Authoritative product-scope baseline for MVP discovery, UX, and technical design

**Product sentence:** For adults who want to play tennis with a suitable nearby person, Tennis Meetup helps them find and arrange a hit by matching skill/UTR, location, availability, and preferred courts, while handing communication to WhatsApp after a match is accepted.

## Product summary

Tennis Meetup is a tennis-first product for adults who want to find a compatible nearby playing partner without relying on existing social networks or club connections. The MVP focuses on one small, testable loop:

1. An eligible player creates a profile with the information needed for matching.
2. The player creates a “Looking for a Hit” request or receives a suitable suggestion.
3. Tennis Meetup surfaces a compatible nearby player/request.
4. A player accepts the match.
5. The players move to WhatsApp to arrange the details.

The MVP must work on web, iOS, and Android. It is tennis-only, but its product concepts should avoid blocking future support for other sports. Multi-sport functionality is not part of this release.

## Confirmed Requirements

These are the current product decisions and are treated as scope constraints for v1.

- The first supported sport is tennis.
- MVP users must be 18 or older.
- Users confirm 18+ eligibility through explicit self-attestation. The MVP stores only the eligibility status, method, and timestamp; it does not collect a date of birth or identity documents. An under-18 decision cannot be reversed through self-service.
- The product is available on web, iOS, and Android.
- Matching primarily uses:
  - required self-reported playing skill, with optional UTR;
  - location or proximity; and
  - availability.
- The matching profile requires one self-reported `SELF_REPORTED_V1` skill value: **Beginner**, **Developing**, **Intermediate**, or **Advanced**.
- UTR is optional, self-reported, and unverified. When entered, it must be from 1.00 through 16.50 inclusive with no more than two decimal places.
- A player's display name, skill, and entered UTR may be shown only in authenticated matching or request contexts. UTR is labelled **Self-reported**; exact location and contact details remain private.
- The initial MVP geography is a Melbourne, Australia pilot using these approved approximate areas: Melbourne CBD, Albert Park, Carlton, Richmond, South Yarra, Toorak, Kooyong, Hawthorn, Kew, Brunswick, Essendon, and Brighton.
- A player stores one approved approximate area and a travel radius of 5, 10, 15, 25, or 50 kilometres; 15 km is the initial default. Device coordinates may be used transiently to resolve an area but are never persisted, returned, or logged by the application. Manual area entry remains available for every permission outcome.
- Players can create “Looking for a Hit” requests.
- The system may proactively suggest suitable matches.
- Players can select preferred nearby clubs or courts.
- WhatsApp is used for communication after a match is accepted.
- The MVP has no in-app chat.
- The product should be designed so other sports can be supported later, but the MVP must not include multi-sport functionality.

## Problem statement

Adults who want to play tennis often have difficulty finding a suitable partner at the right level, in a convenient location, and at a mutually workable time. Existing alternatives commonly depend on personal contacts, club networks, ad-hoc group chats, or broad social platforms. These approaches make the search slow, fragmented, and unreliable—especially for people who are new to an area or do not already have a tennis network.

The MVP should test whether a focused matching flow can reduce the effort from “I want to hit” to “I have a suitable person to contact.”

## Target users

### Primary user

An adult tennis player who:

- wants a singles or general hitting partner nearby;
- can describe their playing level using the required self-reported skill scale and, if available, optional UTR;
- has one or more times when they are available; and
- is willing to continue the conversation in WhatsApp after accepting a match.

### Important early-user contexts

- A player who has recently moved and does not yet have a local tennis network.
- A player whose regular partner is unavailable.
- A player who wants a more suitable level or a more convenient court than their existing contacts provide.

These contexts are working segments, not validated research findings.

### Eligibility and safety boundary

The MVP is for users aged 18+. Users explicitly choose either **I confirm I am 18 or older** or **I am under 18**. Eligible users continue; under-18 users are restricted without a self-service bypass. Only the eligibility status, self-attestation method, and timestamp are retained. Date of birth and identity documents are not collected for the MVP.

## Product goal

Validate the core value proposition: adults can use Tennis Meetup to find and arrange a suitable nearby tennis hit with materially less effort than relying on personal contacts or unstructured groups.

The product goal is not to build a complete tennis community, booking marketplace, or communications platform. It is to establish a reliable matching-and-handoff loop.

## Value proposition

For adult tennis players, Tennis Meetup makes it easier to find a nearby player who is a reasonable match for their level and availability, lets them choose a preferred place to play, and gets them into a familiar communication channel quickly once both sides agree.

The value comes from combining four pieces of context in one focused flow:

- “How well do we play?” — skill/UTR.
- “Can we realistically meet?” — location and availability.
- “Where would we play?” — preferred nearby clubs/courts.
- “How do we arrange it?” — WhatsApp after acceptance.

## MVP definition and boundaries

### MVP must-have features

The confirmed decisions define the product direction. The list below adds the minimum product mechanics needed to make that direction testable. Any item described as proposed, recommended, open, or subject to a decision is not a newly confirmed requirement.

1. **Confirmed baseline: Adult access and basic account setup**
   - A player can create an account and is informed that the MVP is for people aged 18+.
   - A player can access the same core experience on web, iOS, and Android.
   - Account access uses Supabase email/password with verification and recovery.
   - The player completes the approved explicit self-attestation before entering matching features.

2. **Confirmed baseline: Player profile for matching**
   - A player provides a display name and one required self-reported skill value: Beginner, Developing, Intermediate, or Advanced.
   - A player may provide an optional unverified UTR from 1.00 through 16.50 with no more than two decimal places.
   - General location, availability, and preferred nearby clubs/courts remain separate profile sections governed by their own approved contracts.
   - A player can update these details as they change.
   - The profile contains only information needed to support matching and the post-acceptance handoff.

3. **Confirmed capability, with proposed mechanics: “Looking for a Hit” request**
   - A player can create a request with the relevant level, location, availability, and preferred court/club context.
   - A player can edit, pause, or cancel an active request.
   - The product shows the request state clearly so stale requests are not mistaken for active opportunities.

4. **Confirmed capability, with proposed mechanics: Basic suitable-match discovery**
   - The product can surface suitable nearby players or requests using skill/UTR, location, and availability.
   - The MVP supports a simple proactive suggestion of suitable matches, with the exact trigger and notification method still open.
   - The first version should favor understandable criteria over opaque personalization or complex ranking.

5. **Proposed acceptance mechanics for a confirmed match flow**
   - A player can review the relevant match information before accepting, including level, approximate location, availability, and preferred club/court where available.
   - A player can decline or dismiss a suggestion/request.
   - The system records the accepted state needed to enable the WhatsApp handoff.
   - Whether acceptance is one-sided or requires mutual confirmation is an Open Question; the UX and data model must not assume an answer that has not been agreed.

6. **Confirmed channel, with proposed mechanics: WhatsApp handoff**
   - After the product-defined acceptance state is reached, players can continue arranging the hit in WhatsApp.
   - The MVP does not provide in-app chat.
   - The handoff should make the next action obvious and should not expose contact details before the agreed acceptance state.
   - The exact WhatsApp handoff method is a Recommendation pending technical and privacy review.

7. **Recommended safety baseline: Basic account and request controls**
   - A player can update or remove their own profile and active requests.
   - A player can end or cancel an active matching opportunity.
   - The product provides a basic way to report or block another user, subject to final policy and operational decisions.

### Later features — not in MVP

These are valuable directions but are intentionally deferred until the core matching loop is proven.

- Multi-sport support or a sport selector.
- In-app chat, messaging history, typing indicators, or read receipts.
- Court booking, payment, club membership, or club-management workflows.
- Automated scheduling, calendar sync, recurring matches, or reminders.
- Group play, doubles coordination, leagues, ladders, tournaments, or events.
- Public social feeds, follower mechanics, clubs as social communities, or broad community discovery.
- Advanced ratings, reputation scores, player reviews, badges, or achievement systems.
- Sophisticated personalization, ranking optimization, or recommendation models.
- Rich integrations with club systems, UTR providers, or other external sports platforms.

### Explicitly out of scope for MVP

- Any sport other than tennis as a user-selectable or usable product mode.
- In-app chat as an alternative to WhatsApp.
- Payments, subscriptions, commissions, or court reservations.
- A full club/court marketplace or booking directory.
- Competitive event, league, ladder, or tournament management.
- Any requirement for Tennis Meetup to verify or guarantee a player’s skill, identity, conduct, availability, or match outcome beyond the final policy decisions.

## User journeys

### Journey 1: Create a request and arrange a hit

1. An adult player signs up or signs in.
2. The player completes the minimum matching profile: skill/UTR, location, availability, and preferred nearby club/court.
3. The player creates a “Looking for a Hit” request.
4. Tennis Meetup shows suitable nearby opportunities or a suitable suggestion.
5. The player reviews the other player’s relevant matching information and accepts or declines.
6. When the required acceptance state is reached, the player opens WhatsApp or uses the provided handoff action.
7. The players arrange the specific time and court in WhatsApp.

**Desired outcome:** The player moves from an active need to a credible person to contact without needing an existing local network.

### Journey 2: Respond to a suitable match

1. A player receives or discovers a suggestion/request that appears compatible.
2. The player checks level, approximate location, availability, and preferred club/court.
3. The player declines/dismisses it or accepts it.
4. If accepted, Tennis Meetup makes the WhatsApp next step available according to the final acceptance rule.

**Desired outcome:** A player can make a quick, informed decision without entering an in-app conversation.

### Journey 3: Keep matching data current

1. A player notices that their availability, location, skill/UTR, or preferred court has changed.
2. The player updates the profile or request.
3. Future suggestions use the updated information.
4. The player pauses or cancels a request when it is no longer active.

**Desired outcome:** Fewer stale or poor-quality matches.

### Journey 4: Handle an unwanted interaction

1. A player can report or block another player from the relevant profile or match context.
2. The product confirms the action and explains what happens next at a basic level.
3. The reported or blocked user is no longer surfaced to that player according to the final safety rules.

**Desired outcome:** Users have a basic control when a match is inappropriate or unsafe, even though the conversation takes place in WhatsApp.

## Assumptions

These statements are used to make the brief workable, but they are not confirmed requirements and must not be treated as approved scope without product sign-off.

- The first use case is primarily one player looking for one other player, rather than groups or organized events.
- Melbourne is expected to offer stronger early player/club liquidity and better alignment with UTR-based matching than Auckland; this is the launch hypothesis behind the confirmed geography and should be validated with pilot data.
- Availability can initially be represented as a small number of time windows rather than a full calendar.
- Preferred clubs/courts can be represented by a manageable list or location-backed selection rather than a complete booking catalogue.
- Players are willing to manage exact time, court confirmation, and other logistics in WhatsApp.
- The product can measure the handoff action, but it may not be able to observe whether a WhatsApp conversation results in a completed hit.
- A simple match state such as active, dismissed, accepted, cancelled, or expired is sufficient for the first test.
- Basic reporting and blocking are necessary operational controls for an adult stranger-matching product, even though the prompt does not define the policy or workflow.
- The same core product behavior should be available across web, iOS, and Android; the implementation approach is a technical-design decision.
- Concentrating early player and court supply within the approved Melbourne pilot areas may be needed to make matching useful.

## Recommendations

These are proposed defaults for the MVP. They are intentionally separate from Confirmed Requirements and should be accepted, changed, or rejected before they become design or engineering commitments. Any accepted recommendation is explicitly marked and mirrored under Confirmed Requirements.

### Recommendation 1: Use self-reported skill with optional UTR — Accepted

**Accepted decision:** Require a plain-language self-reported skill using Beginner, Developing, Intermediate, or Advanced. Allow an optional unverified UTR from 1.00 through 16.50 with no more than two decimal places; do not require official UTR verification. Skill and entered UTR may be shown in authenticated matching/request contexts, with UTR labelled **Self-reported**. This decision is included under Confirmed Requirements above.

**Reason:** This reduces onboarding friction and supports players who do not have a UTR while still using UTR where available.

**Tradeoff:** Match quality and trust may be weaker than with verified ratings.

**Validate:** Compare acceptance, post-handoff feedback, and reports across self-reported and UTR-provided matches.

**Fallback:** Add verification or a narrower set of level bands if poor match quality is a repeated problem.

### Recommendation 2: Start with approximate location and a user-controlled radius

**Recommendation:** Match using a selected suburb/area or approximate location plus a configurable search radius; do not expose exact home locations.

**Reason:** It supports proximity matching while reducing privacy and safety risk.

**Tradeoff:** A broad area can be less precise, and a narrow radius can produce too few matches.

**Validate:** Measure match availability, acceptance, and location-related complaints by radius.

**Fallback:** Use selected clubs/courts as the primary location signal if personal-area matching creates privacy or quality issues.

### Recommendation 3: Keep proactive suggestions simple and in-product first

**Recommendation:** Include a basic suggestion surface in the MVP, such as a “Suggested matches” list or a suggestion when a player creates a request. Defer sophisticated push campaigns and personalization.

**Reason:** This honors the proactive-matching direction without expanding the MVP into a notification and recommendation platform.

**Tradeoff:** Suggestions may be missed if players do not return to the product.

**Validate:** Compare suggestion views, acceptance, and WhatsApp handoff actions with request browsing.

**Fallback:** Add limited push or email prompts only if the core loop has enough supply and users are failing to return.

### Recommendation 4: Use a clear request-owner acceptance model unless mutual confirmation is required

**Recommendation:** Default to a simple flow in which a request owner reviews a candidate and accepts; then provide the WhatsApp handoff. If the product requires both players to consent before contact details are shared, use a two-sided acceptance state.

**Reason:** One clear owner/action model is easier to understand and keeps the MVP small. Mutual confirmation is safer for privacy but adds another transition.

**Tradeoff:** One-sided acceptance may create unwanted contact unless the handoff itself requires the other player’s consent.

**Validate:** Test comprehension, acceptance completion, and report/block rates.

**Fallback:** Make mutual confirmation the default if user research or safety review shows that one-sided acceptance is inappropriate.

### Recommendation 5: Use a direct WhatsApp handoff, without building a WhatsApp integration

**Recommendation:** After acceptance, provide a controlled action such as opening a WhatsApp conversation or copying an agreed contact route; do not build message synchronization or in-app chat.

**Reason:** It matches the confirmed communication choice and avoids building a second messaging system.

**Tradeoff:** Tennis Meetup will have limited visibility into whether the hit is arranged, and users leave the product for the most important coordination step.

**Validate:** Track handoff action completion and collect lightweight post-match feedback.

**Fallback:** Adjust what is revealed at handoff or add a simple “Did you arrange a hit?” check-in before considering in-app messaging.

### Recommendation 6: Launch in a constrained geographic area

**Recommendation:** Start with one or a small number of areas where enough players and courts can be seeded.

**Reason:** A matching product needs local liquidity; a broad launch with too few nearby players can make the product appear broken.

**Tradeoff:** The early product will not be available everywhere.

**Validate:** Measure the percentage of active requests receiving at least one credible suggestion within a useful time window.

**Fallback:** Expand gradually only where match density remains healthy.

### Recommendation 7: Represent availability as one-off request windows

**Recommendation:** Start with a small number of date-and-time windows attached to an active request; do not build recurring calendars or calendar sync into MVP.

**Reason:** This is enough to test whether players can find a workable time while keeping stale-state and scheduling complexity manageable.

**Tradeoff:** Players with recurring routines will need to create or update requests more often.

**Validate:** Measure request completion, expired requests, and how often players change availability before acceptance.

**Fallback:** Add recurring availability only if repeated use shows that one-off entry is a material barrier.

### Recommendation 8: Use a curated club/court list for the initial launch

**Recommendation:** Start with a reliable, bounded list of nearby clubs/courts, with a simple way to indicate that a preferred place is missing. Do not include booking or a full club marketplace.

**Reason:** It makes place selection useful without making court inventory, booking, or club management part of the MVP.

**Tradeoff:** Coverage will be incomplete and players may not find every place they use.

**Validate:** Track selection coverage and the frequency of missing-place requests.

**Fallback:** Allow user-entered court names or expand the curated list after the matching loop is working.

### Recommendation 9: Use a clear 18+ self-attestation with minimal data collection — Accepted

**Accepted decision:** Require explicit 18+ self-attestation that blocks under-18 users from MVP matching access. Store only status, method, and timestamp; do not collect a date of birth or identity documents. An under-18 decision cannot be self-reversed. This decision is included under Confirmed Requirements above.

**Reason:** It makes the eligibility boundary explicit while keeping onboarding and sensitive-data exposure small.

**Tradeoff:** Self-declared age is not the same as strong age verification.

**Validate:** Review age-related support issues, attempted underage access, and safety reports.

**Fallback:** Add stronger age or identity verification if the risk profile or operating policy requires it.

### Recommendation 10: Minimize information visible before acceptance

**Recommendation:** Show only matching-relevant information before acceptance: a display name or alias, level/UTR signal, approximate location, availability, and preferred club/court. Keep exact contact details and exact location private until the agreed handoff state.

**Reason:** This supports an informed match decision without exposing unnecessary personal information.

**Tradeoff:** Less information can make players more cautious about accepting.

**Validate:** Measure acceptance, profile-view abandonment, and privacy or trust feedback.

**Fallback:** Add narrowly chosen trust signals, such as a profile photo or verified-contact indicator, only where evidence supports them.

### Recommendation 11: Treat a verified contact method as a handoff prerequisite

**Recommendation:** Require a contact method that can support the chosen WhatsApp handoff before a player can complete the acceptance flow, but keep the exact contact-exchange mechanism open.

**Reason:** It reduces dead-end matches and makes the post-acceptance action more reliable.

**Tradeoff:** An extra verification step can reduce activation.

**Validate:** Compare profile activation and handoff completion with and without the prerequisite during a controlled test.

**Fallback:** Make contact verification progressive, requiring it only when a player first accepts a match.

### Recommendation 12: Measure WhatsApp handoff as a proxy for completed play

**Recommendation:** Use the handoff action as the first measurable conversion event and add a lightweight optional follow-up asking whether the hit was arranged or completed.

**Reason:** The product cannot reliably observe the conversation or outcome inside WhatsApp.

**Tradeoff:** Handoff activity will overstate true completed hits unless users provide a follow-up signal.

**Validate:** Compare handoff events with voluntary post-match responses and repeat use.

**Fallback:** Add a simple confirmed-match check-in before considering deeper scheduling or messaging features.

## Open Questions

These items remain unresolved. They should not be converted into Confirmed Requirements by implication. The first five are the most likely to affect UX and technical design.

1. **What are the skill and UTR compatibility thresholds for matching?**
   - How far apart can two self-reported skill values or UTR values be and still be considered compatible?
   - How should matching behave when only one player supplies UTR?

2. **What is the acceptance model?**
   - Does the request owner accept a candidate, do both players need to accept, or is another model intended?
   - Exactly when does the WhatsApp handoff become available?

3. **How is WhatsApp contact enabled safely?**
   - Do users exchange phone numbers, use a WhatsApp link, use a user-controlled contact method, or rely on another handoff?
   - Is explicit consent required from both users before any contact detail is revealed?

4. **What is the source and coverage of clubs/courts?**
   - Is there a curated list, user-entered places, map search, or a club data provider?
   - Can players select a place not already in the product?

5. **How should availability be represented?**
   - Fixed time windows, date-specific slots, recurring availability, or another format?
   - How quickly do requests expire or become stale?

6. **What does “proactively suggest” require in v1?**
   - In-product suggestions only, push notifications, email, or another channel?
   - How frequently can suggestions be sent, and can users opt out?

7. **How will supply be seeded in the confirmed Melbourne pilot?**
   - Will players, clubs, or organizers be seeded before public availability?

8. **What is the minimum safety and moderation policy?**
   - What must be reported, what happens after a report/block, and who handles urgent issues?
   - Is a safety notice or code of conduct required at onboarding?

9. **What player information is visible before and after acceptance?**
    - Display name, profile photo, age band, skill/UTR, approximate location, preferred courts, and availability all need explicit visibility rules.

10. **What is the minimum account and authentication model? — Partially resolved**
    - Supabase Auth with email/password, email verification, and password recovery is confirmed for the MVP. Phone and Apple/Google sign-in are deferred.
    - Whether a phone number is required solely for the WhatsApp handoff remains open.

11. **What is the first success event for a “completed hit”?**
    - WhatsApp handoff, mutual confirmation, a user check-in, or a later feedback signal?

## Success criteria

The following are proposed MVP measures and hypotheses, not committed targets. Targets should be set after Melbourne pilot supply and instrumentation are known.

### Core outcome measures

- **Profile activation:** proportion of eligible new users who complete the minimum matching profile.
- **Request activation:** proportion of activated users who create a valid “Looking for a Hit” request or respond to a suitable suggestion.
- **Qualified-match rate:** proportion of active requests that receive at least one match meeting the product’s basic skill, location, and availability rules within the defined useful time window.
- **Acceptance rate:** proportion of surfaced matches that are accepted.
- **Handoff rate:** proportion of accepted matches for which at least one player takes the WhatsApp handoff action.
- **Repeat intent/use:** proportion of users who return to create or accept another request after their first matching attempt.

### Quality and safety checks

- Users can understand why a match was suggested.
- Stale, cancelled, or unavailable requests are not repeatedly surfaced.
- Report/block actions are discoverable and work as intended.
- No contact details are exposed before the agreed acceptance state.
- The rate of poor-match feedback, unwanted contact, abuse reports, and privacy complaints remains within an agreed tolerance.
- The core loop is usable on web, iOS, and Android at launch.

### MVP learning goal

The MVP should establish whether the product can create enough local, credible matches that players are willing to accept and continue in WhatsApp. Registrations alone are not evidence that the value proposition works.

## Initial product risks

| Risk | Why it matters | Initial response |
|---|---|---|
| Local marketplace liquidity | Without enough players in the same area and time window, matching will feel empty or unreliable. | Constrain the launch geography and seed supply before broadening access. |
| Inaccurate skill/UTR data | Poor level matching can reduce trust and repeat use. | Start with transparent level inputs, show the matching basis, and measure poor-match feedback. |
| Stale availability | An old request can produce frustrating or unwanted contact. | Make request state and expiry visible; allow pause/cancel and keep the first availability model simple. |
| Location privacy and safety | Exact location disclosure can expose users to avoidable risk. | Use approximate areas and preferred courts; define visibility and contact rules before design. |
| WhatsApp handoff loss | The key coordination step leaves the product, limiting observability and recovery when things go wrong. | Instrument handoff actions, collect lightweight outcome feedback, and avoid pretending that a handoff equals a completed hit. |
| Unwanted or unsafe interactions | Matching adults who may not know each other creates abuse, harassment, and trust risks. | Decide age gating, consent, report/block handling, visibility, and moderation ownership before launch. |
| Cross-platform scope | Supporting web, iOS, and Android can multiply design, QA, and release complexity. | Keep one shared core flow and defer platform-specific enhancements. |
| Club/court data gaps | Players may not find their preferred nearby place, weakening the location value proposition. | Use a small reliable starting set and define whether user-added places are allowed. |
| Suggestion fatigue | Proactive suggestions can feel noisy or intrusive, especially before match quality is proven. | Start with simple, explainable, low-frequency suggestions and an opt-out path. |
| Scope expansion into a social product | Chat, leagues, payments, and multi-sport breadth could delay validation of the core loop. | Keep the MVP acceptance criteria tied to finding, accepting, and handing off one suitable tennis match. |

## Scope guardrails for design and technical work

- Design the MVP around one clear tennis matching loop, not a general social network.
- Keep matching inputs limited to skill/UTR, location, availability, and preferred club/court until evidence supports more.
- Treat proactive suggestions as a simple surfacing mechanism, not a machine-learning or notification program.
- Keep WhatsApp as the post-acceptance communication channel and exclude in-app chat.
- Do not make future multi-sport support visible in the MVP UI; only avoid decisions that would make a later sport abstraction unnecessarily difficult.
- Do not assume unresolved answers in Open Questions. UX and technical proposals should state which recommendation they depend on.

## Immediate next step

Before UX or technical design is baselined, resolve the five design-blocking questions: age gating, skill/UTR representation, acceptance model, WhatsApp contact/consent mechanics, and club/court data source. Then test the smallest journey: complete profile → create request → receive a credible match → accept → WhatsApp handoff.

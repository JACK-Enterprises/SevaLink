# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS, with a Node API and PostgreSQL (Supabase). Customer, worker and admin screens live in one web project. The requirements also ask for an Android app (Flutter) and Firebase; on 12 Dec 2026 the owner chose to build the web app on the current database first.

## Users

- Customer: someone at home in an Indian city who needs an electrician, plumber, carpenter, painter, cleaner or other help, often on a mid-range or low-end Android phone.
- Worker: a skilled or general worker who gets jobs on their phone, often outdoors, who may prefer Telugu, Tamil or Hindi.
- Admin: the operator at a desktop who approves workers, settles problems and watches payments.

## Product Purpose

"Find Work. Find Workers." Customers find approved workers nearby, book them now or later at the worker's own rate or a bargained price, pay half, and pay the rest before a code-confirmed completion. Success is a paid job without a dispute, and repeat bookings.

## Positioning

Worker-set hourly, daily or fixed rates with optional bargaining, two-stage payment released by a 6-digit code, 1% from each side.

## Capabilities and Constraints

- Three roles, enforced on the server; the screens only hide what the server refuses.
- Workers appear only after admin approval. Admin sets price limits and cancellation rules.
- Phone numbers and street addresses are not shown before they are needed.
- Payments are simulated. SMS codes are too until a provider is set. Identity is checked by an admin from a photo of the ID; the "test e-KYC" button is a stand-in and is off in live mode.

## Brand Commitments

- Name: LabourSathi (from the requirements, 12 Dec 2026). Domain and trademark not checked.
- Look: royal blue, gold and white, from the partner requirements and UI review (see DESIGN.md). This replaces the earlier lime palette.

## Evidence on Hand

No real users, reviews or workers. Sample accounts are made up.

## Product Principles

1. Money and its current state are always visible and plain.
2. Trust signals (approved, ID checked, rating) sit where the decision is made.
3. One main action per phone screen, reachable by thumb.
4. Simple words that are easy to translate.

## Accessibility & Inclusion

WCAG AA contrast, large touch targets, readable outdoors. English, Telugu, Tamil and Hindi. The translations have not yet been checked by native speakers.

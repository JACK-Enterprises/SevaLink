# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated: Next.js (App Router) + TypeScript + Tailwind CSS, installable PWA. Admin panel lives in the same web project. Matches section 12 of the development plan. Frontend only for now, with local demo data.

## Users

- Client: someone at home in an Indian city who needs an electrician, plumber, maid, carpenter, painter or AC repair, on a mid-range or low-end Android phone.
- Worker: a skilled tradesperson who gets jobs on their phone, often outdoors, who may prefer Hindi or a local language.
- Admin: the operator (super admin, KYC reviewer, support agent, finance admin) working at a desktop.

## Product Purpose

Clients find nearby verified workers, bargain a price in chat, pay 50% in advance into escrow, and pay the rest before an OTP-confirmed job completion. Success is a paid job that completes without a dispute, and repeat bookings.

## Positioning

Negotiated fixed price (as in inDrive) plus two-stage escrow released only by a 6-digit completion OTP, at 1% from the client and 1% from the worker.

## Operating Context

14-step job flow with booking states: Negotiating, Price locked, Advance paid, In progress, Awaiting final payment, Final paid, Completed, Disputed. India launch: INR, UPI, Aadhaar-based eKYC through a licensed provider.

## Capabilities and Constraints

- Roles are enforced on the server; the UI only hides what the server refuses.
- Phone numbers are never shown; calls and chat are masked.
- Location refreshes only while the web app is open.
- Offers expire after 24 hours. Disputes freeze funds. Auto-release 48 hours after work done if no dispute.
- No payment, KYC or backend integration exists yet.

## Brand Commitments

- Name: SevaLink (chosen by the user). Availability of domain and trademark has not been checked.
- Look chosen by the user: the "Bento" style reference (see DESIGN.md), which replaced an earlier Rapido-style yellow.
- Behaviour keeps familiar ride-hailing conventions, with Rapido, Uber and Ola as references.

## Evidence on Hand

No real users, reviews, ratings or workers. All names, prices and counts in the UI are demo data. Source: "On-demand home services marketplace development plan.docx".

## Product Principles

1. Money and its current state are always visible and plain.
2. Trust signals (verified, rating, jobs done) sit where the decision is made.
3. One main action per phone screen, reachable by thumb.
4. Simple words that a worker or client can translate easily.

## Accessibility & Inclusion

WCAG AA contrast, large touch targets, readable outdoors. English first, with Hindi planned.

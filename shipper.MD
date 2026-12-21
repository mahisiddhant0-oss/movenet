# MoveNet Shipper Functionality

## Purpose

This document defines the agreed frontend and future backend functionality for a **Shipper** in MoveNet.

A shipper is a person or business that wants to move goods from a pickup location to a drop-off location by publishing a shipment job and selecting a suitable transport agency.

This file intentionally covers only the currently agreed shipper requirements. Additional systems such as payments, live GPS tracking, disputes, analytics, proof of delivery, and document management are not part of this scope yet.

## 1. Shipper Account and Access

A shipper should be able to:

- Sign up or sign in using Google OAuth.
- Sign up or sign in using Microsoft OAuth.
- Use an official work email as the alternative account method.
- Select **I’m a Shipper — I need to move goods** during onboarding.
- Provide and verify an official phone number.
- Access only the shipper workspace and shipper-authorized information.

The verified official email and phone number should be saved with the shipper profile and automatically available while creating shipments.

## 2. Shipper Workspace

The shipper workspace should provide access to:

- Overview
- Load Board
- Create Shipment
- My Shipments
- Received Bids
- Messages
- Profile and Settings

Only the interface foundation is included in Fragment 1. The remaining pages will be developed in their respective frontend fragments.

## 3. Load Board

The Load Board should display shipment jobs currently published on MoveNet.

For a shipper, it should also provide clear access to:

- Their own published shipments.
- The status of each shipment.
- The number of bids received.
- The selected transport agency, when applicable.
- Actions to view, edit, or withdraw their shipment.

Useful listing information includes:

- Pickup location
- Drop-off location
- Pickup date
- Load type
- Material description
- Weight
- Offered job price
- Listing status
- Number of bids received

## 4. Create Shipment

The shipper should be able to create and publish a shipment job containing the following information.

### Route Information

- Pickup location
- Drop-off location
- Pickup date and time
- Expected delivery date, when available
- Additional stops, when required

### Cargo Information

- Load type
- Material description
- Material weight
- Weight unit
- Length, width, and height, when dimensions are available
- Dimension unit
- Declared shipment value
- Offered price for the transport job

The **declared shipment value** and **offered job price** must remain separate:

- Declared shipment value represents the value of the goods.
- Offered job price represents the amount offered to the transport agency.

### Special Requirements

- Special handling instructions
- Loading or unloading instructions
- Vehicle requirements, when applicable
- Any other specific request related to the shipment

### Contact Information

- Official email ID
- Official phone number
- Pickup contact, when different
- Drop-off contact, when different

The shipper’s verified email and phone number should be filled automatically. A different shipment contact may be entered when required.

## 5. Shipment Draft and Review

Before publishing, the shipper should be able to:

- Save a shipment as a draft.
- Move backward and forward between form steps.
- Review all entered information.
- Edit any section before publishing.
- See validation errors for missing or invalid information.
- Confirm and publish the shipment to the Load Board.

## 6. My Shipments

The shipper should be able to view and manage shipments they created.

Each shipment should display one of the following basic states:

- Draft
- Listed
- Receiving bids
- Carrier selected
- Withdrawn
- Cancelled

The shipper should be able to:

- View shipment details.
- Edit a draft.
- Edit an active listing when no carrier has been selected.
- View all received bids.
- Withdraw or revoke a shipment from the Load Board.
- Provide a reason when withdrawing a listing.
- View the selected transport agency after accepting a bid.

Once a carrier has been selected, the action should be treated as a booking cancellation rather than simply removing the listing.

## 7. Received Bids

Transport agencies should be able to submit bids for a published shipment. The shipper should be able to view and compare those bids.

Each bid should show:

- Agency name
- Bid amount
- Agency verification status
- Load-carrying capacity
- Proposed vehicle type
- Vehicle registration information
- Vehicle availability
- Agency experience
- Completed jobs or trips
- Agency rating, when available
- Proposed pickup time
- Estimated delivery time
- Additional message from the agency
- Bid submission time
- Bid status

## 8. Bid Actions

The shipper should be able to:

- Open a bid and view complete details.
- Compare multiple bids.
- Shortlist a bid.
- Reject a bid.
- Approve and accept a bid.
- Contact or message the transport agency before deciding.

Before approving a bid, the interface should clearly show whether the proposed vehicle’s load-carrying capacity is sufficient for the shipment weight.

After a bid is accepted:

- The selected agency should be attached to the shipment.
- The shipment should no longer accept new bids.
- Other pending bids should be closed or marked as not selected.
- The shipment status should change to **Carrier selected**.

## 9. Withdrawal Rules

A shipper may withdraw a shipment while it is still listed or receiving bids.

The withdrawal workflow should:

- Ask for confirmation.
- Require a withdrawal reason.
- Remove the shipment from available jobs.
- Preserve the shipment record in My Shipments.
- Mark the shipment as **Withdrawn** instead of deleting it permanently.

If a carrier has already been selected, MoveNet should use a separate cancellation workflow and preserve the accepted bid and agency information.

## 10. Frontend Development Notes

During frontend development:

- Use mock shipment, agency, vehicle, and bid data.
- Keep mock-data access separate from visual components.
- Include loading, empty, validation, success, and error states.
- Ensure the interface works on desktop, tablet, and mobile.
- Do not represent OAuth, phone verification, bid acceptance, or shipment publishing as backend-complete until their APIs are connected.

## 11. Current Scope Boundary

The current shipper scope is limited to:

1. Account access and role selection.
2. Shipper profile contact information.
3. Creating a shipment.
4. Publishing it to the Load Board.
5. Viewing and managing personal shipments.
6. Receiving and comparing transport-agency bids.
7. Accepting or rejecting a bid.
8. Withdrawing a shipment listing.
9. Messaging an agency while evaluating a bid.

Any additional shipper functionality should be discussed and added to this document before implementation.

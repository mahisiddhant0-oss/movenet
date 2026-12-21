# MoveNet Truck Agency Functionality

## Purpose

This document defines the agreed frontend and future backend functionality for a **Truck Agency** in MoveNet.

A truck agency is a transport business that owns or manages one or more trucks, registers its fleet and drivers, discovers suitable shipment jobs, and submits truck-specific bids to shippers.

This document intentionally focuses on the current marketplace requirements. Additional systems such as online payments, advanced accounting, maintenance scheduling, fuel management, live GPS tracking, and complex compliance automation are not part of this scope yet.

## 1. Truck Agency Account and Access

A truck agency owner should be able to:

- Sign up or sign in using Google OAuth.
- Sign up or sign in using Microsoft OAuth.
- Use an official work email as the alternative account method.
- Select **I’m a Carrier — I transport loads** during onboarding.
- Provide and verify an official phone number.
- Access only the truck-agency workspace and agency-authorized information.

The agency owner account should manage the agency profile, registered trucks, registered drivers, available shipment jobs, and submitted bids.

## 2. Agency Profile

Before accessing full marketplace functionality, the agency owner should complete an agency profile containing:

- Agency or business name
- Owner or authorized representative name
- Official email ID
- Official phone number
- GST number
- Business address
- Operating regions, when available
- Brief agency description, when available

The GST number should be stored in a normalized format and should have a verification status such as:

- Pending verification
- Verified
- Rejected

The interface should not present an agency as verified until the corresponding backend verification process has been implemented and completed.

## 3. Truck Agency Workspace

The truck-agency workspace should provide access to:

- Overview
- Load Board
- My Fleet
- Drivers
- Available Trucks
- My Bids
- Accepted Jobs
- Messages
- Agency Profile and Settings

Only the shared interface foundation is included in Fragment 1. The remaining pages will be developed in their respective frontend fragments.

## 4. Multiple-Truck Fleet

One truck agency may own or manage multiple trucks. The agency owner should be able to add and manage each truck separately.

Every truck must belong to exactly one truck agency.

The agency owner should be able to:

- Add a truck.
- View all registered trucks.
- Open the details of a particular truck.
- Edit truck information.
- Mark a truck as available or unavailable.
- Retire or deactivate a truck without permanently deleting its history.
- Assign a driver to an available truck.
- Select a specific truck while submitting a bid.

## 5. Truck Information

Each truck profile should contain:

- Truck registration number
- Truck type
- Manufacturer
- Model
- Year of build
- Load-carrying capacity
- Capacity unit, such as kilograms or tonnes
- Current availability status
- Current assigned driver, when assigned
- Optional truck photograph

Relevant truck types may include:

- Mini truck
- Pickup truck
- Container truck
- Open-body truck
- Closed-body truck
- Flatbed truck
- Refrigerated truck
- Tanker
- Trailer
- Other

The truck type list should remain configurable so that more vehicle categories can be added later.

### Truck Status

Each truck should have one of the following basic statuses:

- Available
- Assigned
- In transit
- Unavailable
- Retired

A retired truck should remain in historical job and bid records.

## 6. Driver Management

An agency may manage multiple drivers. Each driver should be registered separately and may be assigned to an agency truck.

The agency owner should be able to:

- Add a driver.
- View all drivers.
- Edit driver information.
- Assign a driver to a truck.
- Change a truck’s assigned driver before a job begins.
- Mark a driver as active or inactive.
- Prevent an unavailable driver from being assigned to a new truck or bid.

### Driver Information

Each driver profile should contain:

- Full name
- Official phone number
- Residential address, when required
- Driving licence number
- Driving licence expiry date
- Driving licence document
- Aadhaar verification information
- Aadhaar card document for private verification, when required
- Driver photograph, when available
- Years of driving experience
- Driver status

### Sensitive Identity Information

Driver Aadhaar information is sensitive and must be handled carefully.

- Do not display the full Aadhaar number to shippers.
- Show only a masked value when necessary, such as `XXXX XXXX 1234`.
- Store uploaded identity documents in private storage rather than public URLs.
- Allow access only to authorized agency owners and platform administrators.
- Show shippers only an identity-verification status, not the Aadhaar document itself.
- Do not treat a frontend upload as verified until backend verification is completed.

The shipper may see the driver’s name, photograph, experience, phone contact when appropriate, licence verification status, and identity verification status after a bid is accepted.

## 7. Truck and Driver Validation

Before a truck can be used for a bid:

- The truck must be active and available.
- The truck’s carrying capacity must be greater than or equal to the shipment weight.
- A valid active driver must be assigned or selected.
- The driver’s licence must not be expired.
- Required agency, truck, and driver information must be complete.

The interface should clearly explain why a truck or driver cannot be used for a particular shipment.

## 8. Load Board for Truck Agencies

The Load Board should display shipment jobs currently available for bidding.

Each shipment listing should show:

- Pickup location
- Drop-off location
- Pickup date and time
- Expected delivery date, when available
- Load type
- Material description
- Shipment weight
- Shipment dimensions, when available
- Declared shipment value
- Shipper’s offered job price
- Special handling requirements
- Additional stops, when applicable
- Current number of bids
- Listing status

The agency owner should be able to:

- Search available shipment jobs.
- Filter by pickup and drop-off location.
- Filter by pickup date.
- Filter by load type.
- Filter by shipment weight.
- Filter by offered price.
- Open a shipment and view complete information.
- See which registered trucks have sufficient carrying capacity.
- Submit a bid using a particular eligible truck.

## 9. Capacity Matching

MoveNet should compare the shipment weight with every available truck in the agency’s fleet.

For each truck, the interface should show:

- Eligible when capacity is sufficient.
- Insufficient capacity when the shipment is too heavy.
- Unavailable when the truck is already assigned or inactive.
- Driver required when no eligible driver is assigned.

A truck with insufficient capacity must not be allowed to submit a bid for that shipment.

## 10. Submit a Bid

The agency owner should be able to submit a price bid against the shipper’s offered job price.

The bid form should include:

- Shipment reference
- Shipper’s offered price
- Agency’s proposed bid price
- Selected truck
- Selected driver
- Truck type
- Truck registration number
- Truck carrying capacity
- Proposed pickup date and time
- Estimated delivery date and time
- Optional message for the shipper

Before submitting, the interface should show a final bid summary containing the shipment, proposed price, selected truck, selected driver, and capacity check.

## 11. Bid Rules

A truck agency should be able to:

- Submit one active bid for an eligible truck against a shipment.
- View its submitted bids.
- Edit or withdraw a bid before the shipper accepts it.
- See whether a bid is pending, shortlisted, accepted, rejected, or withdrawn.
- Message the shipper while the bid is being considered.
- Receive confirmation when the shipper accepts or rejects the bid.

The agency should not be allowed to bid when:

- The shipment is withdrawn or no longer accepting bids.
- The selected truck has insufficient capacity.
- The selected truck is unavailable.
- The selected driver is inactive or has an expired licence.
- The same truck is already committed during the required time period.

## 12. Bid Status

Each bid should have one of the following basic states:

- Draft
- Submitted
- Shortlisted
- Accepted
- Rejected
- Withdrawn
- Closed

After the shipper accepts a bid:

- The bid status should change to **Accepted**.
- Other pending bids for the shipment should be closed or rejected.
- The selected truck should change from **Available** to **Assigned**.
- The selected driver should become assigned to the job.
- The shipment should appear in the agency’s Accepted Jobs section.
- The truck should not be available for conflicting bids or jobs.

## 13. My Fleet

The My Fleet page should display all trucks owned or managed by the agency.

Each fleet card or row should show:

- Truck registration number
- Truck type
- Model
- Year of build
- Carrying capacity
- Assigned driver
- Current status
- Current or accepted job, when applicable

The page should support searching and filtering trucks by type, capacity, and status.

## 14. Drivers

The Drivers page should display:

- Driver name
- Phone number
- Licence number in a safely masked form
- Licence expiry status
- Years of experience
- Assigned truck
- Current status
- Identity-verification status

The full Aadhaar number or Aadhaar document must never appear in a general fleet list.

## 15. My Bids

The My Bids page should show:

- Shipment route
- Shipper’s offered price
- Agency’s bid price
- Selected truck
- Selected driver
- Bid submission time
- Bid status
- Available bid actions

The agency should be able to open a bid and view the complete shipment and bid information.

## 16. Frontend Development Notes

During frontend development:

- Use mock agency, truck, driver, shipment, and bid data.
- Keep mock-data access separate from visual components.
- Support multiple trucks and drivers from the beginning.
- Do not hard-code the interface for only one truck.
- Include loading, empty, validation, success, and error states.
- Include capacity-mismatch and unavailable-truck states.
- Ensure the interface works on desktop, tablet, and mobile.
- Do not represent GST, licence, Aadhaar, OAuth, phone, truck, driver, or agency verification as backend-complete until the corresponding APIs and verification processes are connected.

## 17. Current Scope Boundary

The current truck-agency scope is limited to:

1. Agency account access and carrier-role selection.
2. Agency profile with business name, GST number, email, phone, and address.
3. Registering and managing multiple trucks.
4. Recording truck type, model, year, registration number, and carrying capacity.
5. Registering and managing multiple drivers.
6. Recording driver details, driving licence, Aadhaar verification information, experience, and phone number.
7. Assigning drivers to trucks.
8. Browsing shipment jobs on the Load Board.
9. Checking truck capacity against shipment weight.
10. Selecting a particular eligible truck and driver for a bid.
11. Bidding against the shipper’s offered price.
12. Editing or withdrawing a pending bid.
13. Viewing accepted and rejected bids.
14. Messaging a shipper while a bid is under consideration.

Any additional truck-agency functionality should be discussed and added to this document before implementation.

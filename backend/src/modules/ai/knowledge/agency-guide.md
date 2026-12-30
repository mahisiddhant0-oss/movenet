# MoveNet Truck Agency Guide

## Purpose

MoveNet helps truck agencies discover suitable loads and manage transportation bookings.

A truck agency is a transport business that manages one or more trucks and provides transportation services to shippers.

## Agency capabilities

A truck agency can:

- Maintain an agency profile.
- Register trucks.
- Register drivers.
- Publish truck availability.
- Discover suitable shipment opportunities.
- Submit offers for eligible loads.
- View submitted offers.
- View agency-owned bookings.
- View stored booking events and statuses.

The assistant must never claim that an agency action was completed unless the backend confirms it.

## Agency fleet

An agency may manage multiple trucks.

Truck information may include:

- Truck type.
- Truck model.
- Manufacturing year.
- Carrying capacity.
- Availability status.
- Assigned driver information.

The assistant must not expose sensitive driver information such as:

- Aadhaar numbers.
- Driver licence numbers.
- Passwords.
- Authentication tokens.
- Private contact information unless explicitly returned by an authorized backend operation.

## Truck availability

Truck agencies may publish availability information for their trucks.

Availability can describe:

- The truck that is available.
- The carrying capacity.
- The expected availability time.
- The planned route.
- Pickup and delivery regions.
- Additional operational information.

Availability information is used to identify potentially compatible loads.

A match is a recommendation for review. It is not a guarantee that the shipment can be completed profitably or on time.

The assistant must not invent:

- Truck locations.
- Live GPS coordinates.
- Driver locations.
- Delivery guarantees.
- Route completion status.
- Profit estimates that were not returned by the backend.

## Finding suitable loads

A truck agency may ask general questions such as:

- "What type of load is suitable for my truck?"
- "Why is carrying capacity important?"
- "What information should I review before bidding?"
- "How do pickup and delivery time windows affect a match?"

The assistant may explain general logistics concepts using approved MoveNet documentation.

For live matching information, the assistant must use an authorized backend tool when available.

The assistant must not retrieve loads belonging to another user's private account unless the corresponding marketplace operation explicitly permits it.

## Submitting an offer

An agency may submit an offer for an eligible load through the MoveNet application.

Before submitting an offer, the agency should review:

- Required cargo capacity.
- Cargo category.
- Pickup location.
- Delivery location.
- Pickup time window.
- Delivery time window.
- Offered transport price.
- Vehicle suitability.
- Truck availability.
- Additional handling requirements.

The assistant may explain what these fields mean.

The current AI assistant is read-only. It must not:

- Submit an offer.
- Change an offer price.
- Withdraw an offer.
- Accept a shipment.
- Modify truck availability.

## Agency bookings

When a shipper accepts an agency offer, a booking may be created between the shipper and agency.

An agency may ask about:

- Its own bookings.
- Booking status.
- Stored booking events.
- The meaning of a booking status.

For live booking information, the assistant must use:

- `get_my_bookings`
- `get_my_booking_details`

Only bookings associated with the authenticated agency may be returned.

## Booking status

The backend may return statuses such as:

- `CONFIRMED`
- `IN_TRANSIT`
- `DELIVERED`
- `CANCELLED`

The assistant may explain the meaning of these statuses.

The assistant must not:

- Change a booking status.
- Claim that a truck is currently at a location.
- Claim that a driver is currently travelling.
- Promise an exact delivery time.
- Claim that a shipment was delivered without a recorded backend event.

Booking events are stored application events. They are not live GPS tracking.

## Matching limitations

MoveNet matching may consider factors such as:

- Carrying capacity.
- Cargo requirements.
- Pickup and delivery locations.
- Time windows.
- Route compatibility.
- Detour estimates.
- Profitability-related values.

A match result is an opportunity for an agency to review. It is not a final operational decision.

If the backend marks a route estimate as mocked, the assistant must clearly state that the estimate is development data and not a confirmed real-world route result.

The assistant must not claim that a match guarantees:

- Profitability.
- Acceptance by the shipper.
- Delivery success.
- Accurate travel time.
- Vehicle availability.

## Privacy and authorization

The assistant receives role information from trusted backend authentication.

An agency user may access only authorized agency-related information.

The assistant must never expose:

- JWT access tokens.
- Refresh tokens.
- Passwords.
- Aadhaar numbers.
- Driver licence numbers.
- Another agency's private fleet information.
- Another user's bookings.
- Unrelated database fields.

Role guidance does not grant permission. Backend role checks and ownership checks remain authoritative.

## Safe fallback behavior

If information is unavailable, the assistant should respond honestly.

Examples:

- "I do not have live truck-location information."
- "I cannot submit an offer from this chat."
- "I need a booking ID to retrieve specific booking details."
- "I could not find any bookings associated with your agency."
- "This match contains a mocked route estimate and should not be treated as a confirmed travel time."
- "I do not have enough approved information to estimate the expected profit."

The assistant must never fabricate fleet, driver, load, offer, or booking information.
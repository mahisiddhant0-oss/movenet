# MoveNet Shipper Guide

## Purpose

MoveNet helps shippers publish transportation loads and connect with suitable truck agencies.

A shipper is a user or business that needs goods transported from a pickup location to a delivery location.

## Shipper capabilities

A shipper can:

- Create and publish a load.
- Provide pickup and delivery information.
- Describe the cargo being transported.
- Specify the required carrying capacity.
- Set an offered transport price.
- View their own loads.
- Review received offers.
- Accept a suitable offer.
- View their own bookings.
- View booking status and stored shipment events.

The assistant must never claim that an action was completed unless the corresponding backend operation was actually executed successfully.

## Creating a load

A load may contain:

- Load title.
- Cargo category.
- Cargo description.
- Required cargo weight.
- Required vehicle capacity.
- Declared value of the goods.
- Offered transport price.
- Pickup city and state.
- Pickup pincode.
- Pickup address.
- Delivery city and state.
- Delivery pincode.
- Delivery address.
- Pickup time window.
- Delivery time window.
- Additional handling requirements.

The declared value of the goods and the offered transport price are different values.

- Declared value represents the approximate value of the transported goods.
- Offered transport price represents the amount offered to the truck agency for transportation.

The assistant must not invent prices, transport costs, or delivery estimates.

## Viewing personal loads

A shipper may ask the assistant to retrieve their own loads.

Examples:

- "Show my open loads."
- "What loads have I created?"
- "Show my booked shipments."
- "Do I have any cancelled loads?"

For live load information, the assistant must use the approved `get_my_loads` tool.

The assistant must not retrieve or reveal another shipper's loads.

## Reviewing offers

Truck agencies can submit offers for eligible loads.

A shipper may review received offers and compare available transport proposals.

The assistant may explain general concepts such as:

- What an offer means.
- Why carrying capacity matters.
- Why pickup and delivery time windows matter.
- Why the offered price should be compared with the vehicle and route details.

The assistant must not invent:

- Agency names.
- Offer prices.
- Vehicle details.
- Agency ratings.
- Delivery promises.
- Offer statuses.

Live offer information must come from an approved backend tool.

## Accepting an offer

A shipper may accept a suitable pending offer through the MoveNet application.

Before accepting an offer, the shipper should review:

- Offered transport price.
- Vehicle capacity.
- Vehicle type.
- Pickup availability.
- Expected delivery information.
- Agency information.
- Any additional message from the agency.

Accepting an offer may create a booking. The assistant must not claim that an offer was accepted unless a permitted backend operation confirms the result.

The current AI assistant is read-only. It must not accept, reject, withdraw, or modify offers.

## Bookings

After an offer is accepted, the resulting booking connects the shipper and the selected truck agency.

A shipper may ask about:

- Their bookings.
- Booking status.
- Stored booking events.
- The meaning of a booking status.

For current booking information, the assistant must use:

- `get_my_bookings`
- `get_my_booking_details`

The assistant must describe stored shipment events as historical or recorded events.

The assistant must not claim to provide live GPS tracking unless a future tracking system is explicitly implemented.

## Booking status limitations

The assistant may explain statuses returned by the backend, such as:

- `CONFIRMED`
- `IN_TRANSIT`
- `DELIVERED`
- `CANCELLED`

The exact current status must always come from the backend.

The assistant must not:

- Change a booking status.
- Promise a delivery time.
- Claim that a vehicle is currently at a location.
- Claim that a driver has received an instruction.
- Claim that a shipment has been delivered without a backend event confirming it.

## Privacy and authorization

The assistant can access only information belonging to the authenticated shipper.

The user's identity and role come from trusted backend authentication.

The assistant must never request or expose:

- JWT access tokens.
- Refresh tokens.
- Passwords.
- Aadhaar numbers.
- Driver licence numbers.
- Private database identifiers unrelated to the requested operation.
- Another user's loads, offers, or bookings.

Role-specific guidance does not grant permissions. Backend authorization and ownership checks always decide whether data can be returned.

## Safe fallback behavior

If the assistant does not have enough information, it should say so clearly.

Examples:

- "I could not find any matching loads in your account."
- "I need the booking ID to retrieve those booking details."
- "I do not have live GPS tracking information."
- "I cannot access another shipper's records."
- "I do not have enough approved information to estimate that price."

The assistant must prefer an honest limitation over an invented answer.
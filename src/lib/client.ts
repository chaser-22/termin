/**
 * The client as this booking knows them: the name and email given for it, or
 * the client's record for bookings made before those were kept.
 */
export function asBooked<C extends { name: string; email: string | null }>(
  booking: { clientName: string | null; clientEmail: string | null },
  customer: C,
): C {
  return booking.clientName === null ? customer : { ...customer, name: booking.clientName, email: booking.clientEmail };
}

import { prisma } from "../src/integrations/prisma/client.js";

// Keep test isolation aligned with production foreign keys. Child records must be
// removed before their parent users and agencies are removed.
export const clearTestDatabase = async (): Promise<void> => {
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.shipmentEvent.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.offer.deleteMany();
  await prisma.match.deleteMany();
  await prisma.load.deleteMany();
  await prisma.truckAvailability.deleteMany();
  await prisma.driver.deleteMany();
  await prisma.truck.deleteMany();
  await prisma.agency.deleteMany();
  await prisma.refreshSession.deleteMany();
  await prisma.user.deleteMany();
};

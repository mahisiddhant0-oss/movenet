import type { NextFunction, Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error.js";
import {
  getPlatformOverview,
  listPlatformAgencies,
  listPlatformAuditLogs,
  listPlatformBookings,
  listPlatformLoads,
  listPlatformTrucks,
  listPlatformUsers,
  updateAgencyVerification,
  updateUserStatus
} from "./admin.service.js";
import {
  parseAgencyId,
  parseAgencyList,
  parseAgencyVerification,
  parseAuditLogList,
  parseBookingList,
  parseLoadList,
  parseTruckList,
  parseUserId,
  parseUserList,
  parseUserStatus
} from "./admin.schemas.js";

const adminId = (request: Request): string => {
  const user = request.auth?.user;
  if (!user) throw new AppError({ code: "AUTHENTICATION_REQUIRED", message: "A valid access token is required.", statusCode: 401 });
  return user.id;
};

const respond = <T>(response: Response, data: T): void => { response.status(200).json({ success: true, data }); };

export const getUsers = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { respond(response, await listPlatformUsers(parseUserList(request.query))); } catch (error) { next(error); } };
export const getAgencies = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { respond(response, await listPlatformAgencies(parseAgencyList(request.query))); } catch (error) { next(error); } };
export const getLoads = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { respond(response, await listPlatformLoads(parseLoadList(request.query))); } catch (error) { next(error); } };
export const getTrucks = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { respond(response, await listPlatformTrucks(parseTruckList(request.query))); } catch (error) { next(error); } };
export const getBookings = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { respond(response, await listPlatformBookings(parseBookingList(request.query))); } catch (error) { next(error); } };
export const getAuditLogs = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { respond(response, await listPlatformAuditLogs(parseAuditLogList(request.query))); } catch (error) { next(error); } };
export const getOverview = async (_request: Request, response: Response, next: NextFunction): Promise<void> => { try { respond(response, await getPlatformOverview()); } catch (error) { next(error); } };

export const patchUserStatus = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { respond(response, { user: await updateUserStatus(adminId(request), parseUserId(request.params), parseUserStatus(request.body)) }); } catch (error) { next(error); } };
export const patchAgencyVerification = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { respond(response, { agency: await updateAgencyVerification(adminId(request), parseAgencyId(request.params), parseAgencyVerification(request.body)) }); } catch (error) { next(error); } };

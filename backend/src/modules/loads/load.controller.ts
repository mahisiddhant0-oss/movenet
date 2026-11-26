import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../shared/errors/app-error.js";
import { parseCreateLoad, parseListLoads, parseLoadId, parseUpdateLoad } from "./load.schemas.js";
import { createLoad, getLoad, listLoads, updateLoad } from "./load.service.js";
const userId = (request: Request): string => { const id = request.auth?.user.id; if (!id) throw new AppError({ code: "AUTHENTICATION_REQUIRED", message: "A valid access token is required.", statusCode: 401 }); return id; };
export const createMyLoad = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { response.status(201).json({ success: true, data: { load: await createLoad(userId(request), parseCreateLoad(request.body)) } }); } catch (error) { next(error); } };
export const getMyLoad = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { response.status(200).json({ success: true, data: { load: await getLoad(userId(request), parseLoadId(request.params)) } }); } catch (error) { next(error); } };
export const listMyLoads = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { response.status(200).json({ success: true, data: await listLoads(userId(request), parseListLoads(request.query)) }); } catch (error) { next(error); } };
export const updateMyLoad = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { response.status(200).json({ success: true, data: { load: await updateLoad(userId(request), parseLoadId(request.params), parseUpdateLoad(request.body)) } }); } catch (error) { next(error); } };

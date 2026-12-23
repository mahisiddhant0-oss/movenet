import { AppError } from "../../shared/errors/app-error.js";
import { invalidateCacheScope } from "../../integrations/redis/cache.js";
import { loadRepository } from "./load.repository.js";
import { toLoadSummary, type CreateLoadInput, type ListLoadInput, type LoadList, type LoadSummary, type UpdateLoadInput } from "./load.types.js";

const notFound = () => new AppError({ code: "LOAD_NOT_FOUND", message: "Load not found.", statusCode: 404 });
const conflict = (message: string) => new AppError({ code: "LOAD_CONFLICT", message, statusCode: 409 });

const validateWindows = (input: UpdateLoadInput, current?: { pickupWindowStart: Date; pickupWindowEnd: Date; deliveryWindowStart: Date; deliveryWindowEnd: Date }) => {
  const pickupWindowStart = input.pickupWindowStart ?? current?.pickupWindowStart;
  const pickupWindowEnd = input.pickupWindowEnd ?? current?.pickupWindowEnd;
  const deliveryWindowStart = input.deliveryWindowStart ?? current?.deliveryWindowStart;
  const deliveryWindowEnd = input.deliveryWindowEnd ?? current?.deliveryWindowEnd;
  if (!pickupWindowStart || !pickupWindowEnd || !deliveryWindowStart || !deliveryWindowEnd) return;
  if (pickupWindowEnd <= pickupWindowStart || deliveryWindowEnd <= deliveryWindowStart || deliveryWindowStart < pickupWindowStart) {
    throw new AppError({ code: "VALIDATION_ERROR", message: "Load time windows are not feasible.", statusCode: 400 });
  }
};

export const createLoad = async (shipperUserId: string, input: CreateLoadInput): Promise<LoadSummary> => {
  validateWindows(input);
  const load = await loadRepository.create(shipperUserId, input);
  await invalidateCacheScope("matches");
  return toLoadSummary(load);
};
export const getLoad = async (shipperUserId: string, loadId: string): Promise<LoadSummary> => {
  const load = await loadRepository.findByIdAndShipperId(loadId, shipperUserId);
  if (!load) throw notFound();
  return toLoadSummary(load);
};
export const listLoads = async (shipperUserId: string, input: ListLoadInput): Promise<LoadList> => {
  const { loads, total } = await loadRepository.findPageByShipperId(shipperUserId, input);
  return { loads: loads.map(toLoadSummary), pagination: { page: input.page, pageSize: input.pageSize, total, totalPages: Math.ceil(total / input.pageSize) } };
};
export const listOpenMarketplaceLoads = async (input: ListLoadInput): Promise<LoadList> => {
  const { loads, total } = await loadRepository.findOpenMarketplacePage(input);
  return {
    loads: loads.map(toLoadSummary),
    pagination: {
      page: input.page,
      pageSize: input.pageSize,
      total,
      totalPages: Math.ceil(total / input.pageSize)
    }
  };
};
export const updateLoad = async (shipperUserId: string, loadId: string, input: UpdateLoadInput): Promise<LoadSummary> => {
  const load = await loadRepository.findByIdAndShipperId(loadId, shipperUserId);
  if (!load) throw notFound();
  if (load.status !== "OPEN") throw conflict("Only open loads can be changed or cancelled.");
  validateWindows(input, load);
  const updated = await loadRepository.update(load, input);
  await invalidateCacheScope("matches");
  return toLoadSummary(updated);
};

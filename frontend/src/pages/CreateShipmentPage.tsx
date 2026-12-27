import {
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  IndianRupee,
  LayoutDashboard,
  Mail,
  PackageCheck,
  Phone,
  Plus,
  Route,
  Save,
  ShieldCheck,
  Trash2,
  Truck,
} from "lucide-react";
import L from "leaflet";
import { cities } from "indian-cities-json";
import { MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useState
} from "react";
import { useNavigate } from "react-router";

import { useAuth } from "../app/providers/AuthProvider";
import {
  DashboardShell,
  type DashboardNavigationItem
} from "../components/layout/DashboardShell";
import { formatInr } from "../features/load-board/loadBoardData";
import { createLoad, getDrivingRoute, type RouteEstimate } from "../features/marketplace/marketplaceApi";
import {
  clearShipmentDraft,
  emptyShipmentDraft,
  loadShipmentDraft,
  saveShipmentDraft,
  type ShipmentDraft
} from "../features/shipments/shipmentDraftStorage";
import { loadShipperProfile } from "../features/shipments/shipperProfileStorage";
import { getApiErrorMessage } from "../lib/api";

type WizardStep = 1 | 2 | 3 | 4;
type FieldErrors = Record<string, string>;

const navigationItems: DashboardNavigationItem[] = [
  { icon: LayoutDashboard, label: "Overview", to: "/dashboard/shipper" }
];

const steps: Array<{ number: WizardStep; label: string }> = [
  { number: 1, label: "Route" },
  { number: 2, label: "Cargo" },
  { number: 3, label: "Contact & Requirements" },
  { number: 4, label: "Review" }
];

const inputClass =
  "min-h-12 w-full rounded-xl border bg-white px-4 text-sm text-movenet-text shadow-sm placeholder:text-slate-400 focus:border-movenet-emerald focus:outline-none";

const Field = ({
  children,
  error,
  hint,
  label,
  required = false
}: {
  children: ReactNode;
  error?: string | undefined;
  hint?: string | undefined;
  label: string;
  required?: boolean;
}) => (
  <label className="block">
    <span className="mb-2 block text-sm font-bold text-movenet-text">
      {label}
      {required ? <span className="ml-1 text-movenet-emerald">*</span> : null}
    </span>
    {children}
    {error ? (
      <span className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-red-700">
        <CircleAlert className="size-3.5" /> {error}
      </span>
    ) : hint ? (
      <span className="mt-2 block text-xs leading-5 text-movenet-muted">{hint}</span>
    ) : null}
  </label>
);

const SummaryRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-start justify-between gap-4 border-b border-movenet-border py-3 last:border-b-0">
    <dt className="text-xs text-movenet-muted">{label}</dt>
    <dd className="max-w-[65%] text-right text-xs font-bold text-movenet-text">{value || "Not provided"}</dd>
  </div>
);

const formatDraftMoney = (value: string): string =>
  Number(value) > 0 ? formatInr(Number(value)) : "Not provided";

const indianStates = [...new Set(cities.map((city) => city.state))].sort((left, right) => left.localeCompare(right));
const pinIcon = L.divIcon({ className: "movenet-map-pin", html: '<span style="font-size:30px;line-height:30px">📍</span>', iconAnchor: [15, 30] });

const PinDrop = ({ onChange, value }: { onChange: (latitude: number, longitude: number) => void; value: { latitude: number; longitude: number } | null }) => {
  const map = useMap();
  useMapEvents({ click: (event) => onChange(event.latlng.lat, event.latlng.lng) });
  useEffect(() => { if (value) map.flyTo([value.latitude, value.longitude], Math.max(map.getZoom(), 12), { duration: 0.5 }); }, [map, value]);
  return value ? <Marker draggable eventHandlers={{ dragend: (event) => { const point = event.target.getLatLng(); onChange(point.lat, point.lng); } }} icon={pinIcon} position={[value.latitude, value.longitude]} /> : null;
};

const LocationPicker = ({ label, onChange, value }: { label: string; onChange: (latitude: number, longitude: number) => void; value: { latitude: number; longitude: number } | null }) => (
  <div className="overflow-hidden rounded-xl border border-movenet-border">
    <div className="flex items-center justify-between bg-movenet-surface px-4 py-2"><p className="text-xs font-extrabold text-movenet-text">{label}</p><p className="text-[11px] text-movenet-muted">Click or drag the pin</p></div>
    <MapContainer center={[22.9734, 78.6569]} className="h-64 w-full" scrollWheelZoom zoom={5}>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <PinDrop onChange={onChange} value={value} />
    </MapContainer>
  </div>
);

const RouteBounds = ({ points }: { points: Array<{ latitude: number; longitude: number }> }) => {
  const map = useMap();
  useEffect(() => { if (points.length > 1) map.fitBounds(points.map((point) => [point.latitude, point.longitude]), { padding: [22, 22] }); }, [map, points]);
  return null;
};

const formatRouteDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.max(1, Math.round((seconds % 3600) / 60));
  return hours ? `${hours} hr ${minutes} min` : `${minutes} min`;
};

const DrivingRoutePreview = ({ accessToken, dropoff, pickup }: { accessToken: string | null; dropoff: { latitude: number; longitude: number } | null; pickup: { latitude: number; longitude: number } | null }) => {
  const [route, setRoute] = useState<RouteEstimate | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!accessToken || !pickup || !dropoff) { setRoute(null); return; }
    let active = true;
    void getDrivingRoute(accessToken, pickup, dropoff).then((result) => { if (active) { setRoute(result.route); setError(null); } }).catch(() => { if (active) { setRoute(null); setError("Route estimate is temporarily unavailable."); } });
    return () => { active = false; };
  }, [accessToken, dropoff, pickup]);
  const center: [number, number] = pickup ? [pickup.latitude, pickup.longitude] : [22.9734, 78.6569];
  const routePoints = route?.geometry ?? [];
  return <div className="relative h-52 overflow-hidden bg-[#eef1e9]">
    <MapContainer center={center} className="h-full w-full" dragging={false} scrollWheelZoom={false} zoom={pickup ? 9 : 5} zoomControl={false}>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <RouteBounds points={routePoints} />
      {routePoints.length > 1 ? <Polyline pathOptions={{ color: "#f15a24", weight: 5 }} positions={routePoints.map((point): [number, number] => [point.latitude, point.longitude])} /> : null}
      {pickup ? <Marker icon={pinIcon} position={[pickup.latitude, pickup.longitude]} /> : null}
      {dropoff ? <Marker icon={pinIcon} position={[dropoff.latitude, dropoff.longitude]} /> : null}
    </MapContainer>
    <span className="absolute bottom-3 right-3 rounded-lg bg-movenet-forest px-3 py-2 text-xs font-bold text-white shadow-md">{route ? `${(route.distanceMeters / 1000).toFixed(1)} km · ${formatRouteDuration(route.durationSeconds)}` : error ?? "Drop both pins to calculate route"}</span>
  </div>;
};

const fullAddress = (addressLine: string, city: string, state: string, pincode: string): string => [addressLine, city, state, pincode].filter(Boolean).join(", ");

const toWindowIso = (date: string, time: string, hoursAfter = 0): string => {
  const value = new Date(`${date}T${time || "09:00"}:00`);
  value.setHours(value.getHours() + hoursAfter);
  return value.toISOString();
};

const cargoCategoryFor = (draft: ShipmentDraft): "general" | "perishable" | "liquid" | "hazardous" | "oversized" => {
  const text = `${draft.loadType} ${draft.materialDescription}`.toLowerCase();
  if (text.includes("refrigerated") || text.includes("food") || text.includes("perishable")) return "perishable";
  if (text.includes("liquid") || text.includes("tanker")) return "liquid";
  if (text.includes("hazard") || text.includes("chemical")) return "hazardous";
  if (text.includes("oversized") || text.includes("machinery")) return "oversized";
  return "general";
};

const validateStep = (step: WizardStep, draft: ShipmentDraft): FieldErrors => {
  const errors: FieldErrors = {};

  if (step === 1) {
    if (!draft.pickupState) errors.pickupState = "Select the pickup state.";
    if (!draft.pickupCity) errors.pickupCity = "Select the pickup city.";
    if (!draft.pickupAddressLine.trim()) errors.pickupAddressLine = "Enter the pickup address line.";
    if (!/^\d{6}$/.test(draft.pickupPincode)) errors.pickupPincode = "Enter a valid six-digit Indian PIN code.";
    if (!draft.pickupLatitude || !draft.pickupLongitude) errors.pickupPin = "Drop the pickup pin on the map.";
    if (!draft.dropoffState) errors.dropoffState = "Select the drop-off state.";
    if (!draft.dropoffCity) errors.dropoffCity = "Select the drop-off city.";
    if (!draft.dropoffAddressLine.trim()) errors.dropoffAddressLine = "Enter the drop-off address line.";
    if (!/^\d{6}$/.test(draft.dropoffPincode)) errors.dropoffPincode = "Enter a valid six-digit Indian PIN code.";
    if (!draft.dropoffLatitude || !draft.dropoffLongitude) errors.dropoffPin = "Drop the drop-off pin on the map.";
    if (!draft.pickupDate) errors.pickupDate = "Select a pickup date.";
    if (!draft.pickupTime) errors.pickupTime = "Select a pickup time.";
    if (draft.deliveryDate && draft.pickupDate && draft.deliveryDate < draft.pickupDate) {
      errors.deliveryDate = "Delivery cannot be before pickup.";
    }
    if (draft.additionalStops.some((stop) => !stop.trim())) {
      errors.additionalStops = "Enter a location for each added stop or remove the empty stop.";
    }
  }

  if (step === 2) {
    if (!draft.loadType) errors.loadType = "Select a load type.";
    if (draft.materialDescription.trim().length < 10) {
      errors.materialDescription = "Describe the material in at least 10 characters.";
    }
    if (!draft.weight || Number(draft.weight) <= 0) errors.weight = "Enter a valid weight.";
    const dimensionValues = [draft.length, draft.width, draft.height];
    const hasAnyDimension = dimensionValues.some(Boolean);
    if (hasAnyDimension && !dimensionValues.every((value) => Number(value) > 0)) {
      errors.dimensions = "Complete all three dimensions or leave all dimensions empty.";
    }
    if (!draft.declaredValue || Number(draft.declaredValue) <= 0) {
      errors.declaredValue = "Enter the declared value of the goods.";
    }
    if (!draft.offeredPrice || Number(draft.offeredPrice) <= 0) {
      errors.offeredPrice = "Enter the price offered for this job.";
    }
  }

  if (step === 3) {
    if (!/^\S+@\S+\.\S+$/.test(draft.officialEmail)) {
      errors.officialEmail = "Enter a valid official email address.";
    }
    if (draft.officialPhone.replace(/\D/g, "").length < 10) {
      errors.officialPhone = "Enter a valid official phone number.";
    }
    if (
      (draft.pickupContactName && !draft.pickupContactPhone) ||
      (!draft.pickupContactName && draft.pickupContactPhone)
    ) {
      errors.pickupContact = "Provide both the pickup contact name and phone number.";
    }
    if (draft.pickupContactPhone && draft.pickupContactPhone.replace(/\D/g, "").length < 10) {
      errors.pickupContact = "Enter a valid pickup contact phone number.";
    }
    if (
      (draft.dropoffContactName && !draft.dropoffContactPhone) ||
      (!draft.dropoffContactName && draft.dropoffContactPhone)
    ) {
      errors.dropoffContact = "Provide both the drop-off contact name and phone number.";
    }
    if (draft.dropoffContactPhone && draft.dropoffContactPhone.replace(/\D/g, "").length < 10) {
      errors.dropoffContact = "Enter a valid drop-off contact phone number.";
    }
  }

  return errors;
};

export const CreateShipmentPage = () => {
  const { accessToken, user } = useAuth();
  const navigate = useNavigate();
  const restoredDraft = useMemo(() => loadShipmentDraft(), []);
  const storedProfile = useMemo(() => loadShipperProfile(), []);
  const [draft, setDraft] = useState<ShipmentDraft>(() => ({
    ...(restoredDraft ?? emptyShipmentDraft),
    officialEmail: restoredDraft?.officialEmail || storedProfile?.email || user?.email || "",
    officialPhone: restoredDraft?.officialPhone || storedProfile?.phone || ""
  }));
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saveState, setSaveState] = useState<"saving" | "saved" | "failed">(
    restoredDraft ? "saved" : "saving"
  );
  const [publishedShipmentId, setPublishedShipmentId] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    if (publishedShipmentId) return;

    setSaveState("saving");
    const timeout = window.setTimeout(() => {
      setSaveState(saveShipmentDraft(draft) ? "saved" : "failed");
    }, 450);
    return () => window.clearTimeout(timeout);
  }, [draft, publishedShipmentId]);

  // Session restoration can finish after this page initially renders. Only
  // fill a blank field so a previously saved draft is never overwritten.
  useEffect(() => {
    if (!user?.email || draft.officialEmail) return;
    setDraft((current) => ({ ...current, officialEmail: user.email }));
  }, [draft.officialEmail, user?.email]);

  useEffect(() => {
    if (!storedProfile?.phone || draft.officialPhone) return;
    setDraft((current) => ({ ...current, officialPhone: storedProfile.phone }));
  }, [draft.officialPhone, storedProfile?.phone]);

  const updateField = <K extends keyof ShipmentDraft>(
    field: K,
    value: ShipmentDraft[K]
  ) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      if (["length", "width", "height"].includes(String(field))) delete next.dimensions;
      if (field === "additionalStops") delete next.additionalStops;
      return next;
    });
  };

  const inputHandler =
    (field: keyof ShipmentDraft) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      updateField(field, event.target.value as never);
    };

  const nextStep = () => {
    const nextErrors = validateStep(currentStep, draft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (currentStep < 4) setCurrentStep((currentStep + 1) as WizardStep);
    window.scrollTo({ behavior: "smooth", top: 0 });
  };

  const previousStep = () => {
    if (currentStep > 1) setCurrentStep((currentStep - 1) as WizardStep);
    setErrors({});
    window.scrollTo({ behavior: "smooth", top: 0 });
  };

  const addStop = () => {
    if (draft.additionalStops.length >= 4) return;
    updateField("additionalStops", [...draft.additionalStops, ""]);
  };

  const updateStop = (index: number, value: string) => {
    updateField(
      "additionalStops",
      draft.additionalStops.map((stop, stopIndex) => (stopIndex === index ? value : stop))
    );
  };

  const removeStop = (index: number) => {
    updateField(
      "additionalStops",
      draft.additionalStops.filter((_, stopIndex) => stopIndex !== index)
    );
  };

  const saveNow = () => {
    setSaveState(saveShipmentDraft(draft) ? "saved" : "failed");
  };

  const publishShipment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const routeErrors = validateStep(1, draft);
    const cargoErrors = validateStep(2, draft);
    const contactErrors = validateStep(3, draft);
    const allErrors = { ...routeErrors, ...cargoErrors, ...contactErrors };
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      setCurrentStep(Object.keys(routeErrors).length ? 1 : Object.keys(cargoErrors).length ? 2 : 3);
      return;
    }

    if (!accessToken) {
      setPublishError("Your session has expired. Please sign in again before publishing.");
      return;
    }

    setIsPublishing(true);
    setPublishError(null);
    try {
      const pickupStart = toWindowIso(draft.pickupDate, draft.pickupTime);
      const deliveryDate = draft.deliveryDate || draft.pickupDate;
      const deliveryStart = toWindowIso(deliveryDate, "18:00", draft.deliveryDate ? 0 : 24);
      const pickupLabel = fullAddress(draft.pickupAddressLine, draft.pickupCity, draft.pickupState, draft.pickupPincode);
      const deliveryLabel = fullAddress(draft.dropoffAddressLine, draft.dropoffCity, draft.dropoffState, draft.dropoffPincode);
      const result = await createLoad(accessToken, {
        cargoCategory: cargoCategoryFor(draft),
        cargoDescription: draft.materialDescription.trim(),
        deliveryAddressLine: draft.dropoffAddressLine.trim(),
        deliveryCity: draft.dropoffCity,
        deliveryCoordinates: { latitude: Number(draft.dropoffLatitude), longitude: Number(draft.dropoffLongitude) },
        deliveryLabel,
        deliveryPincode: draft.dropoffPincode,
        deliveryState: draft.dropoffState,
        deliveryWindowEnd: toWindowIso(deliveryDate, "18:00", draft.deliveryDate ? 2 : 26),
        deliveryWindowStart: deliveryStart,
        pickupAddressLine: draft.pickupAddressLine.trim(),
        pickupCity: draft.pickupCity,
        pickupCoordinates: { latitude: Number(draft.pickupLatitude), longitude: Number(draft.pickupLongitude) },
        pickupLabel,
        pickupPincode: draft.pickupPincode,
        pickupState: draft.pickupState,
        pickupWindowEnd: toWindowIso(draft.pickupDate, draft.pickupTime, 2),
        pickupWindowStart: pickupStart,
        quotedBudgetPaise: Math.round(Number(draft.offeredPrice) * 100),
        requiredCapacityKg: Math.round(Number(draft.weight) * (draft.weightUnit === "tonnes" ? 1000 : 1)),
        title: `${draft.pickupCity} to ${draft.dropoffCity}`
      });
      clearShipmentDraft();
      setPublishedShipmentId(result.load.id);
    } catch (error) {
      setPublishError(getApiErrorMessage(error, "We could not publish this shipment. Please try again."));
    } finally {
      setIsPublishing(false);
    }
  };

  if (publishedShipmentId) {
    return (
      <DashboardShell navigationItems={navigationItems} roleLabel="Shipper workspace" title="Shipment published">
        <section className="mx-auto max-w-2xl rounded-2xl border border-green-200 bg-white p-8 text-center shadow-sm sm:p-12">
          <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-green-50 text-movenet-success">
            <CheckCircle2 className="size-8" />
          </span>
          <p className="mt-6 text-xs font-extrabold uppercase tracking-[0.16em] text-movenet-success">Shipment published</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-movenet-forest">Your shipment is on the Load Board</h1>
          <p className="mt-3 text-sm leading-6 text-movenet-muted">
            Shipment <strong>{publishedShipmentId}</strong> is now saved in MoveNet's database and visible to truck agencies on their Load Board.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button className="min-h-12 rounded-xl bg-movenet-emerald px-5 text-sm font-extrabold text-white hover:bg-[#d94a17]" onClick={() => navigate("/dashboard/shipper/load-board")} type="button">View on Load Board</button>
            <button className="min-h-12 rounded-xl border border-movenet-border px-5 text-sm font-bold text-movenet-text hover:bg-movenet-cloud" onClick={() => { setDraft({ ...emptyShipmentDraft, officialEmail: user?.email ?? "" }); setCurrentStep(1); setPublishedShipmentId(null); }} type="button">Create another shipment</button>
          </div>
        </section>
      </DashboardShell>
    );
  }

  const dimensions = [draft.length, draft.width, draft.height].every(Boolean)
    ? `${draft.length} × ${draft.width} × ${draft.height} ${draft.dimensionUnit}`
    : "Optional";

  return (
    <DashboardShell navigationItems={navigationItems} roleLabel="Shipper workspace" title="Create Shipment">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm leading-6 text-movenet-muted">
          Post a freight job and receive competitive bids from verified truck agencies.
        </p>
        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${saveState === "failed" ? "bg-red-50 text-red-700" : "bg-green-50 text-movenet-success"}`}>
          {saveState === "saving" ? <Clock3 className="size-3.5" /> : saveState === "saved" ? <CheckCircle2 className="size-3.5" /> : <CircleAlert className="size-3.5" />}
          {saveState === "saving" ? "Saving draft…" : saveState === "saved" ? "Draft saved locally" : "Draft could not be saved"}
        </span>
      </div>

      <ol className="mb-6 grid gap-2 rounded-2xl border border-movenet-border bg-white p-3 shadow-sm sm:grid-cols-4">
        {steps.map((step) => {
          const isActive = currentStep === step.number;
          const isCompleted = currentStep > step.number;
          return (
            <li key={step.number}>
              <button className={`flex w-full items-center gap-3 rounded-xl p-3 text-left ${isActive ? "bg-movenet-mint text-movenet-emerald" : "text-movenet-muted"}`} onClick={() => { if (isCompleted || currentStep === 4) { setCurrentStep(step.number); setErrors({}); } }} type="button">
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${isActive ? "bg-movenet-emerald text-white" : isCompleted ? "bg-movenet-success text-white" : "bg-movenet-cloud text-movenet-muted"}`}>
                  {isCompleted ? <Check className="size-4" /> : step.number}
                </span>
                <span className="text-xs font-extrabold sm:text-sm">{step.label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,0.65fr)]">
        <section className="rounded-2xl border border-movenet-border bg-white p-5 shadow-sm sm:p-7">
          {currentStep === 1 ? (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-movenet-emerald">Step 1 of 4</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-movenet-text">Route and schedule</h2>
              <p className="mt-2 text-sm text-movenet-muted">Enter both addresses, then click the map to drop an exact pickup and drop-off pin.</p>
              <div className="mt-7 grid gap-5 sm:grid-cols-2">
                <Field error={errors.pickupState} label="Pickup state" required><select className={inputClass} onChange={(event) => { updateField("pickupState", event.target.value); updateField("pickupCity", ""); }} value={draft.pickupState}><option value="">Select state / UT</option>{indianStates.map((state) => <option key={state}>{state}</option>)}</select></Field>
                <Field error={errors.dropoffState} label="Drop-off state" required><select className={inputClass} onChange={(event) => { updateField("dropoffState", event.target.value); updateField("dropoffCity", ""); }} value={draft.dropoffState}><option value="">Select state / UT</option>{indianStates.map((state) => <option key={state}>{state}</option>)}</select></Field>
                <Field error={errors.pickupCity} label="Pickup city" required><select className={inputClass} disabled={!draft.pickupState} onChange={inputHandler("pickupCity")} value={draft.pickupCity}><option value="">Select city</option>{cities.filter((city) => city.state === draft.pickupState).map((city) => <option key={city.id}>{city.name}</option>)}</select></Field>
                <Field error={errors.dropoffCity} label="Drop-off city" required><select className={inputClass} disabled={!draft.dropoffState} onChange={inputHandler("dropoffCity")} value={draft.dropoffCity}><option value="">Select city</option>{cities.filter((city) => city.state === draft.dropoffState).map((city) => <option key={city.id}>{city.name}</option>)}</select></Field>
                <Field error={errors.pickupAddressLine} label="Pickup address line" required><input className={inputClass} onChange={inputHandler("pickupAddressLine")} placeholder="Building, street, locality" value={draft.pickupAddressLine} /></Field>
                <Field error={errors.dropoffAddressLine} label="Drop-off address line" required><input className={inputClass} onChange={inputHandler("dropoffAddressLine")} placeholder="Building, street, locality" value={draft.dropoffAddressLine} /></Field>
                <Field error={errors.pickupPincode} label="Pickup PIN code" required><input className={inputClass} inputMode="numeric" maxLength={6} onChange={inputHandler("pickupPincode")} placeholder="248001" value={draft.pickupPincode} /></Field>
                <Field error={errors.dropoffPincode} label="Drop-off PIN code" required><input className={inputClass} inputMode="numeric" maxLength={6} onChange={inputHandler("dropoffPincode")} placeholder="110001" value={draft.dropoffPincode} /></Field>
                <div className="sm:col-span-2"><LocationPicker label="Drop pickup pin" onChange={(latitude, longitude) => { updateField("pickupLatitude", String(latitude)); updateField("pickupLongitude", String(longitude)); }} value={draft.pickupLatitude && draft.pickupLongitude ? { latitude: Number(draft.pickupLatitude), longitude: Number(draft.pickupLongitude) } : null} />{errors.pickupPin ? <p className="mt-2 text-xs font-semibold text-red-700">{errors.pickupPin}</p> : null}</div>
                <div className="sm:col-span-2"><LocationPicker label="Drop drop-off pin" onChange={(latitude, longitude) => { updateField("dropoffLatitude", String(latitude)); updateField("dropoffLongitude", String(longitude)); }} value={draft.dropoffLatitude && draft.dropoffLongitude ? { latitude: Number(draft.dropoffLatitude), longitude: Number(draft.dropoffLongitude) } : null} />{errors.dropoffPin ? <p className="mt-2 text-xs font-semibold text-red-700">{errors.dropoffPin}</p> : null}</div>
                <Field error={errors.pickupDate} label="Pickup date" required><input className={inputClass} onChange={inputHandler("pickupDate")} type="date" value={draft.pickupDate} /></Field>
                <Field error={errors.pickupTime} label="Pickup time" required><input className={inputClass} onChange={inputHandler("pickupTime")} type="time" value={draft.pickupTime} /></Field>
                <div className="sm:col-span-2"><Field error={errors.deliveryDate} hint="Optional when the exact delivery date is flexible." label="Expected delivery date"><input className={inputClass} onChange={inputHandler("deliveryDate")} type="date" value={draft.deliveryDate} /></Field></div>
              </div>
              <div className="mt-7 border-t border-movenet-border pt-6">
                <div className="flex items-center justify-between gap-4"><div><h3 className="text-sm font-extrabold text-movenet-text">Additional stops</h3><p className="mt-1 text-xs text-movenet-muted">Add up to four intermediate stops.</p></div><button className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-extrabold text-movenet-emerald hover:bg-movenet-mint disabled:opacity-50" disabled={draft.additionalStops.length >= 4} onClick={addStop} type="button"><Plus className="size-4" />Add stop</button></div>
                <div className="mt-4 space-y-3">{draft.additionalStops.map((stop, index) => <div className="flex gap-2" key={`stop-${index}`}><div className="relative flex-1"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-extrabold text-movenet-muted">{index + 1}</span><input aria-label={`Additional stop ${index + 1}`} className={`${inputClass} pl-10`} onChange={(event) => updateStop(index, event.target.value)} placeholder="Enter intermediate stop" value={stop} /></div><button aria-label={`Remove stop ${index + 1}`} className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-red-100 text-red-700 hover:bg-red-50" onClick={() => removeStop(index)} type="button"><Trash2 className="size-4" /></button></div>)}</div>
                {errors.additionalStops ? <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-red-700"><CircleAlert className="size-3.5" />{errors.additionalStops}</p> : null}
              </div>
            </div>
          ) : null}

          {currentStep === 2 ? (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-movenet-emerald">Step 2 of 4</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-movenet-text">Cargo details</h2>
              <p className="mt-2 text-sm text-movenet-muted">Accurate cargo information helps agencies choose the right truck and quote correctly.</p>
              <div className="mt-7 space-y-5">
                <Field error={errors.loadType} label="Load type" required><select className={inputClass} onChange={inputHandler("loadType")} value={draft.loadType}><option>Full Truck Load</option><option>Part Truck Load</option><option>Mini truck load</option><option>Container load</option><option>Refrigerated load</option><option>Other</option></select></Field>
                <Field error={errors.materialDescription} hint={`${draft.materialDescription.length}/500 characters`} label="Material description" required><textarea className={`${inputClass} min-h-28 resize-y py-3`} maxLength={500} onChange={inputHandler("materialDescription")} placeholder="Describe the goods, packaging, and material type." value={draft.materialDescription} /></Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field error={errors.weight} label="Material weight" required><div className="flex"><input className={`${inputClass} rounded-r-none`} min="0" onChange={inputHandler("weight")} placeholder="8500" type="number" value={draft.weight} /><select aria-label="Weight unit" className="rounded-r-xl border border-l-0 bg-movenet-surface px-3 text-sm font-bold" onChange={inputHandler("weightUnit")} value={draft.weightUnit}><option value="kg">kg</option><option value="tonnes">tonnes</option></select></div></Field>
                  <Field error={errors.declaredValue} hint="Value of the goods for liability purposes." label="Declared shipment value" required><div className="relative"><IndianRupee className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-movenet-muted" /><input className={`${inputClass} pl-10`} min="0" onChange={inputHandler("declaredValue")} placeholder="1800000" type="number" value={draft.declaredValue} /></div></Field>
                </div>
                <Field error={errors.dimensions} hint="Complete all fields only when dimensions are available." label="Dimensions (optional)"><div className="grid grid-cols-[1fr_auto_1fr_auto_1fr_auto] items-center gap-2"><input aria-label="Length" className={inputClass} min="0" onChange={inputHandler("length")} placeholder="L" type="number" value={draft.length} /><span>×</span><input aria-label="Width" className={inputClass} min="0" onChange={inputHandler("width")} placeholder="W" type="number" value={draft.width} /><span>×</span><input aria-label="Height" className={inputClass} min="0" onChange={inputHandler("height")} placeholder="H" type="number" value={draft.height} /><select aria-label="Dimension unit" className="min-h-12 rounded-xl border bg-movenet-surface px-2 text-xs font-bold" onChange={inputHandler("dimensionUnit")} value={draft.dimensionUnit}><option>m</option><option>cm</option></select></div></Field>
                <Field error={errors.offeredPrice} hint="The transport job price agencies can bid against." label="Offered job price" required><div className="relative"><IndianRupee className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-movenet-emerald" /><input className={`${inputClass} pl-10 text-base font-extrabold`} min="0" onChange={inputHandler("offeredPrice")} placeholder="46000" type="number" value={draft.offeredPrice} /></div></Field>
              </div>
            </div>
          ) : null}

          {currentStep === 3 ? (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-movenet-emerald">Step 3 of 4</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-movenet-text">Contact and requirements</h2>
              <p className="mt-2 text-sm text-movenet-muted">Add the responsible contacts and any instructions agencies must know.</p>
              <div className="mt-7 grid gap-5 sm:grid-cols-2">
                <Field error={errors.officialEmail} hint="Prefilled from your MoveNet account." label="Official email" required><div className="relative"><Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-movenet-muted" /><input className={`${inputClass} pl-11`} onChange={inputHandler("officialEmail")} placeholder="name@company.com" type="email" value={draft.officialEmail} /></div></Field>
                <Field error={errors.officialPhone} hint="Backend phone verification will be connected later." label="Official phone number" required><div className="relative"><Phone className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-movenet-muted" /><input className={`${inputClass} pl-11`} onChange={inputHandler("officialPhone")} placeholder="+91 98765 43210" type="tel" value={draft.officialPhone} /></div></Field>
              </div>
              <div className="mt-7 grid gap-6 border-t border-movenet-border pt-6 lg:grid-cols-2">
                <div><h3 className="text-sm font-extrabold text-movenet-text">Pickup contact <span className="font-normal text-movenet-muted">(optional)</span></h3><div className="mt-3 space-y-3"><input aria-label="Pickup contact name" className={inputClass} onChange={inputHandler("pickupContactName")} placeholder="Contact name" value={draft.pickupContactName} /><input aria-label="Pickup contact phone" className={inputClass} onChange={inputHandler("pickupContactPhone")} placeholder="Phone number" type="tel" value={draft.pickupContactPhone} />{errors.pickupContact ? <p className="text-xs font-semibold text-red-700">{errors.pickupContact}</p> : null}</div></div>
                <div><h3 className="text-sm font-extrabold text-movenet-text">Drop-off contact <span className="font-normal text-movenet-muted">(optional)</span></h3><div className="mt-3 space-y-3"><input aria-label="Drop-off contact name" className={inputClass} onChange={inputHandler("dropoffContactName")} placeholder="Contact name" value={draft.dropoffContactName} /><input aria-label="Drop-off contact phone" className={inputClass} onChange={inputHandler("dropoffContactPhone")} placeholder="Phone number" type="tel" value={draft.dropoffContactPhone} />{errors.dropoffContact ? <p className="text-xs font-semibold text-red-700">{errors.dropoffContact}</p> : null}</div></div>
              </div>
              <div className="mt-7 space-y-5 border-t border-movenet-border pt-6">
                <Field label="Vehicle requirement"><select className={inputClass} onChange={inputHandler("vehicleRequirement")} value={draft.vehicleRequirement}><option value="">No specific vehicle requirement</option><option>Closed-body truck</option><option>Open-body truck</option><option>Container truck</option><option>Refrigerated truck</option><option>Flatbed truck</option><option>Tanker</option><option>Trailer</option></select></Field>
                <div className="grid gap-3 sm:grid-cols-2"><label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${draft.loadingAssistance ? "border-movenet-emerald bg-movenet-mint" : "border-movenet-border"}`}><input checked={draft.loadingAssistance} className="size-4 accent-[#f15a24]" onChange={(event) => updateField("loadingAssistance", event.target.checked)} type="checkbox" /><span className="text-sm font-bold text-movenet-text">Loading assistance required</span></label><label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${draft.unloadingAssistance ? "border-movenet-emerald bg-movenet-mint" : "border-movenet-border"}`}><input checked={draft.unloadingAssistance} className="size-4 accent-[#f15a24]" onChange={(event) => updateField("unloadingAssistance", event.target.checked)} type="checkbox" /><span className="text-sm font-bold text-movenet-text">Unloading assistance required</span></label></div>
                <Field hint={`${draft.specialRequests.length}/500 characters`} label="Special instructions"><textarea className={`${inputClass} min-h-28 resize-y py-3`} maxLength={500} onChange={inputHandler("specialRequests")} placeholder="Fragile material, entry restrictions, handling requests, or other information." value={draft.specialRequests} /></Field>
              </div>
            </div>
          ) : null}

          {currentStep === 4 ? (
            <form onSubmit={publishShipment}>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-movenet-emerald">Step 4 of 4</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-movenet-text">Review your shipment</h2>
              <p className="mt-2 text-sm text-movenet-muted">Check every section before publishing the job to the Load Board.</p>
              <div className="mt-7 space-y-4">
                <ReviewSection icon={<Route className="size-5" />} onEdit={() => setCurrentStep(1)} title="Route"><SummaryRow label="Pickup" value={`${fullAddress(draft.pickupAddressLine, draft.pickupCity, draft.pickupState, draft.pickupPincode)} · ${draft.pickupDate} ${draft.pickupTime}`} /><SummaryRow label="Drop-off" value={fullAddress(draft.dropoffAddressLine, draft.dropoffCity, draft.dropoffState, draft.dropoffPincode)} /><SummaryRow label="Expected delivery" value={draft.deliveryDate} /><SummaryRow label="Additional stops" value={draft.additionalStops.filter(Boolean).join(" → ")} /></ReviewSection>
                <ReviewSection icon={<Box className="size-5" />} onEdit={() => setCurrentStep(2)} title="Cargo"><SummaryRow label="Load type" value={draft.loadType} /><SummaryRow label="Material" value={draft.materialDescription} /><SummaryRow label="Weight" value={`${draft.weight} ${draft.weightUnit}`} /><SummaryRow label="Dimensions" value={dimensions} /><SummaryRow label="Declared value" value={formatDraftMoney(draft.declaredValue)} /><SummaryRow label="Offered job price" value={formatDraftMoney(draft.offeredPrice)} /></ReviewSection>
                <ReviewSection icon={<Phone className="size-5" />} onEdit={() => setCurrentStep(3)} title="Contact & requirements"><SummaryRow label="Official contact" value={`${draft.officialEmail} · ${draft.officialPhone}`} /><SummaryRow label="Pickup contact" value={[draft.pickupContactName, draft.pickupContactPhone].filter(Boolean).join(" · ")} /><SummaryRow label="Drop-off contact" value={[draft.dropoffContactName, draft.dropoffContactPhone].filter(Boolean).join(" · ")} /><SummaryRow label="Vehicle" value={draft.vehicleRequirement} /><SummaryRow label="Instructions" value={draft.specialRequests} /></ReviewSection>
              </div>
              <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-movenet-border bg-movenet-surface p-4"><input className="mt-1 size-4 accent-[#f15a24]" required type="checkbox" /><span className="text-sm leading-6 text-movenet-muted">I confirm that the shipment information is accurate. Publishing will create a live database record visible to truck agencies.</span></label>
              {publishError ? <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{publishError}</p> : null}
              <button className="mt-6 flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-movenet-emerald px-5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(241,90,36,0.22)] hover:bg-[#d94a17] disabled:cursor-not-allowed disabled:bg-slate-300" disabled={isPublishing} type="submit"><PackageCheck className="size-5" />{isPublishing ? "Publishing live shipment…" : "Publish shipment"}</button>
            </form>
          ) : null}

          {currentStep < 4 ? (
            <div className="mt-8 flex flex-col-reverse justify-between gap-3 border-t border-movenet-border pt-6 sm:flex-row">
              <button className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-movenet-border px-5 text-sm font-bold text-movenet-text hover:bg-movenet-cloud disabled:opacity-40" disabled={currentStep === 1} onClick={previousStep} type="button"><ArrowLeft className="size-4" />Back</button>
              <div className="flex gap-3"><button className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-movenet-border px-5 text-sm font-bold text-movenet-text hover:bg-movenet-cloud sm:flex-none" onClick={saveNow} type="button"><Save className="size-4" />Save draft</button><button className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-movenet-emerald px-5 text-sm font-extrabold text-white hover:bg-[#d94a17] sm:flex-none" onClick={nextStep} type="button">Continue<ArrowRight className="size-4" /></button></div>
            </div>
          ) : (
            <button className="mt-5 flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-movenet-muted hover:bg-movenet-cloud" onClick={previousStep} type="button"><ArrowLeft className="size-4" />Back to requirements</button>
          )}
        </section>

        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <section className="overflow-hidden rounded-2xl border border-movenet-border bg-white shadow-sm">
            <div className="relative h-52 bg-[#eef1e9]">
              <DrivingRoutePreview accessToken={accessToken} dropoff={draft.dropoffLatitude && draft.dropoffLongitude ? { latitude: Number(draft.dropoffLatitude), longitude: Number(draft.dropoffLongitude) } : null} pickup={draft.pickupLatitude && draft.pickupLongitude ? { latitude: Number(draft.pickupLatitude), longitude: Number(draft.pickupLongitude) } : null} />
              <span className="absolute bottom-4 left-4 max-w-[45%] truncate rounded-lg bg-white px-3 py-2 text-xs font-extrabold shadow">{draft.pickupCity || "Pickup"}</span><span className="absolute right-4 top-4 max-w-[45%] truncate rounded-lg bg-white px-3 py-2 text-xs font-extrabold shadow">{draft.dropoffCity || "Drop-off"}</span>
            </div>
            <div className="p-5"><div className="flex items-center justify-between"><h3 className="text-lg font-extrabold text-movenet-text">Shipment summary</h3><Truck className="size-5 text-movenet-emerald" /></div><dl className="mt-3"><SummaryRow label="Route" value={draft.pickupCity && draft.dropoffCity ? `${draft.pickupCity} → ${draft.dropoffCity}` : "Not completed"} /><SummaryRow label="Pickup" value={[draft.pickupDate, draft.pickupTime].filter(Boolean).join(" · ")} /><SummaryRow label="Load type" value={draft.loadType} /><SummaryRow label="Material" value={draft.materialDescription} /><SummaryRow label="Weight" value={draft.weight ? `${draft.weight} ${draft.weightUnit}` : "Not provided"} /><SummaryRow label="Dimensions" value={dimensions} /><SummaryRow label="Declared value" value={formatDraftMoney(draft.declaredValue)} /><SummaryRow label="Offered price" value={formatDraftMoney(draft.offeredPrice)} /></dl></div>
          </section>
          <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs leading-5 text-blue-900"><ShieldCheck className="mt-0.5 size-4 shrink-0" /><p>This fragment stores drafts and published previews only in your browser. Contact verification and publishing APIs will be connected during backend development.</p></div>
        </aside>
      </div>
    </DashboardShell>
  );
};

const ReviewSection = ({
  children,
  icon,
  onEdit,
  title
}: {
  children: ReactNode;
  icon: ReactNode;
  onEdit: () => void;
  title: string;
}) => (
  <section className="rounded-xl border border-movenet-border p-4 sm:p-5">
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-movenet-mint text-movenet-emerald">{icon}</span><h3 className="font-extrabold text-movenet-text">{title}</h3></div>
      <button className="rounded-lg px-3 py-2 text-xs font-extrabold text-movenet-emerald hover:bg-movenet-mint" onClick={onEdit} type="button">Edit</button>
    </div>
    <dl className="mt-3">{children}</dl>
  </section>
);


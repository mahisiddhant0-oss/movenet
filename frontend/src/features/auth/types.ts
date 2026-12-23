export type AuthRole = "ADMIN" | "AGENCY" | "SHIPPER";

export type AccountRole = "agency" | "shipper";

export type AuthUser = {
  email: string;
  emailVerified: boolean;
  fullName: string;
  id: string;
  role: AuthRole;
};

export type AuthenticationResponse = {
  accessToken: string;
  user: AuthUser;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegistrationRequest = LoginRequest & {
  fullName: string;
  role: AccountRole;
};

export const dashboardPathForRole = (role: AuthRole): string => {
  switch (role) {
    case "ADMIN":
      return "/dashboard/admin";
    case "AGENCY":
      return "/dashboard/agency";
    case "SHIPPER":
      return "/dashboard/shipper";
  }
};

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import {
  loginAccount,
  logoutSession,
  registerAccount
} from "../../features/auth/authApi";
import { restoreSession } from "../../features/auth/refreshCoordinator";
import type {
  AuthenticationResponse,
  AuthUser,
  LoginRequest,
  RegistrationRequest
} from "../../features/auth/types";

type AuthContextValue = {
  accessToken: string | null;
  isSessionLoading: boolean;
  login: (request: LoginRequest) => Promise<AuthenticationResponse>;
  logout: () => Promise<void>;
  register: (request: RegistrationRequest) => Promise<AuthenticationResponse>;
  restoreAuthentication: () => Promise<AuthenticationResponse>;
  user: AuthUser | null;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type AuthProviderProps = {
  children: ReactNode;
};

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const sessionVersion = useRef(0);

  const applyAuthentication = useCallback(
    (authentication: AuthenticationResponse): AuthenticationResponse => {
      sessionVersion.current += 1;
      setAccessToken(authentication.accessToken);
      setUser(authentication.user);
      setIsSessionLoading(false);
      return authentication;
    },
    []
  );

  const clearAuthentication = useCallback((): void => {
    sessionVersion.current += 1;
    setAccessToken(null);
    setUser(null);
    setIsSessionLoading(false);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const versionAtStart = sessionVersion.current;

    const restoreStoredSession = async (): Promise<void> => {
      try {
        const authentication = await restoreSession();

        if (isMounted && versionAtStart === sessionVersion.current) {
          setAccessToken(authentication.accessToken);
          setUser(authentication.user);
          setIsSessionLoading(false);
        }
      } catch {
        if (isMounted && versionAtStart === sessionVersion.current) {
          setAccessToken(null);
          setUser(null);
          setIsSessionLoading(false);
        }
      }
    };

    void restoreStoredSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(
    async (request: LoginRequest): Promise<AuthenticationResponse> =>
      applyAuthentication(await loginAccount(request)),
    [applyAuthentication]
  );

  const register = useCallback(
    async (request: RegistrationRequest): Promise<AuthenticationResponse> =>
      applyAuthentication(await registerAccount(request)),
    [applyAuthentication]
  );

  const restoreAuthentication = useCallback(
    async (): Promise<AuthenticationResponse> =>
      applyAuthentication(await restoreSession()),
    [applyAuthentication]
  );

  const logout = useCallback(async (): Promise<void> => {
    await logoutSession();
    clearAuthentication();
  }, [clearAuthentication]);

  const value = useMemo<AuthContextValue>(
    () => ({
      accessToken,
      isSessionLoading,
      login,
      logout,
      register,
      restoreAuthentication,
      user
    }),
    [
      accessToken,
      isSessionLoading,
      login,
      logout,
      register,
      restoreAuthentication,
      user
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return context;
};

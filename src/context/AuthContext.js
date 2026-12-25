import { createContext, useContext, useState, useEffect } from "react";
import {
  ApiError,
  authApi,
  hasRealJwtToken,
  isBackendConfigured,
  profileApi,
} from "../services/api";

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

function deriveUsername(email, firstName, lastName) {
  const base = `${firstName || ""}_${lastName || ""}`.replace(/[^a-zA-Z0-9_]/g, "");
  if (base.length >= 3) return base.slice(0, 26).toLowerCase();
  const local = (email || "user").split("@")[0].replace(/[^a-zA-Z0-9_]/g, "");
  return (local.length >= 3 ? local : `user_${Date.now().toString().slice(-4)}`).slice(0, 26);
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let storedUser = localStorage.getItem("user");
    let storageType = "local";

    if (!storedUser) {
      storedUser = sessionStorage.getItem("user");
      storageType = "session";
    }

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error("Error parsing stored user:", error);
        if (storageType === "local") {
          localStorage.removeItem("user");
        } else {
          sessionStorage.removeItem("user");
        }
      }
    }
    setIsLoading(false);
  }, []);

  const persistSession = (userData, token, keepLoggedIn) => {
    setUser(userData);
    if (keepLoggedIn) {
      localStorage.setItem("user", JSON.stringify(userData));
      localStorage.setItem("token", token);
      sessionStorage.removeItem("user");
      sessionStorage.removeItem("token");
    } else {
      sessionStorage.setItem("user", JSON.stringify(userData));
      sessionStorage.setItem("token", token);
      localStorage.removeItem("user");
      localStorage.removeItem("token");
    }
  };

  // Sign In: targets POST /auth/login when backend is configured, falls back in standalone mode
  const signIn = async (email, password, keepLoggedIn = false) => {
    const tempUser = sessionStorage.getItem("tempUser");
    if (tempUser) {
      try {
        const tempUserData = JSON.parse(tempUser);
        if (tempUserData.email === email && !tempUserData.accountSetupComplete) {
          return {
            success: false,
            needsSetup: true,
            error: "Please complete your account setup first",
          };
        }
      } catch (error) {
        console.error("Error checking temp user:", error);
      }
    }

    let token = "mock-token-" + Date.now();
    if (isBackendConfigured()) {
      try {
        const data = await authApi.login(email, password);
        if (data && data.access_token) {
          token = data.access_token;
        }
      } catch (err) {
        if (err instanceof ApiError && !err.isNetworkError) {
          return { success: false, error: err.message };
        }
      }
    }

    const userData = {
      id: Date.now(),
      email,
      firstName: email.split("@")[0],
      lastName: "User",
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(email)}&background=0A65CC&color=fff`,
      createdAt: new Date().toISOString(),
      accountSetupComplete: true,
    };

    persistSession(userData, token, keepLoggedIn);
    return { success: true, user: userData };
  };

  // Sign Up: targets POST /auth/register when backend is configured, falls back in standalone mode
  const signUp = async (userData) => {
    if (isBackendConfigured()) {
      try {
        await authApi.register({
          firstName: userData.firstName,
          lastName: userData.lastName,
          email: userData.email,
          username:
            userData.username ||
            deriveUsername(userData.email, userData.firstName, userData.lastName),
          password: userData.password,
        });
      } catch (err) {
        if (err instanceof ApiError && !err.isNetworkError) {
          return { success: false, error: err.message };
        }
      }
    }

    const newUser = {
      id: Date.now(),
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(
        `${userData.firstName}+${userData.lastName}`
      )}&background=0A65CC&color=fff`,
      createdAt: new Date().toISOString(),
      accountSetupComplete: false,
    };

    sessionStorage.setItem("tempUser", JSON.stringify(newUser));
    return { success: true, user: newUser, needsSetup: true };
  };

  // Complete account setup and sync personal/profile/contact fields if a real JWT is present
  const completeAccountSetup = async (setupData) => {
    const tempUser = sessionStorage.getItem("tempUser");
    if (!tempUser) return { success: false, error: "No user found" };

    const userData = JSON.parse(tempUser);
    const completeUser = {
      ...userData,
      ...setupData,
      accountSetupComplete: true,
    };

    if (isBackendConfigured() && hasRealJwtToken()) {
      try {
        await profileApi.updatePersonal({
          firstName: completeUser.firstName,
          lastName: completeUser.lastName,
          jobTitle: completeUser.jobTitle,
          education: completeUser.education,
          personalWebsite: completeUser.website,
        });
      } catch (_) {
        // Keep local onboarding flow responsive if optional fields fail validation
      }
    }

    const existingToken =
      localStorage.getItem("token") ||
      sessionStorage.getItem("token") ||
      "mock-token-" + completeUser.id;

    persistSession(completeUser, existingToken, true);
    sessionStorage.removeItem("tempUser");
    return { success: true, user: completeUser };
  };

  const signOut = () => {
    setUser(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("token");
  };

  // Update user profile locally and sync PATCH /profile/personal when connected to backend
  const updateUser = async (updatedData) => {
    const updatedUser = { ...user, ...updatedData };

    if (isBackendConfigured() && hasRealJwtToken()) {
      try {
        const personalPayload = {};
        if (updatedData.firstName) personalPayload.firstName = updatedData.firstName;
        if (updatedData.lastName) personalPayload.lastName = updatedData.lastName;
        if (updatedData.jobTitle) personalPayload.jobTitle = updatedData.jobTitle;
        if (updatedData.currentPosition) personalPayload.currentPosition = updatedData.currentPosition;
        if (updatedData.education) personalPayload.education = updatedData.education;
        if (updatedData.website) personalPayload.personalWebsite = updatedData.website;
        if (Object.keys(personalPayload).length > 0) {
          await profileApi.updatePersonal(personalPayload);
        }
      } catch (err) {
        if (err instanceof ApiError && !err.isNetworkError) {
          return { success: false, error: err.message };
        }
      }
    }

    setUser(updatedUser);
    const storedInLocal = localStorage.getItem("user");
    if (storedInLocal) {
      localStorage.setItem("user", JSON.stringify(updatedUser));
    } else {
      sessionStorage.setItem("user", JSON.stringify(updatedUser));
    }

    return { success: true, user: updatedUser };
  };

  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    backendConnected: isBackendConfigured(),
    signIn,
    signUp,
    signOut,
    updateUser,
    completeAccountSetup,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

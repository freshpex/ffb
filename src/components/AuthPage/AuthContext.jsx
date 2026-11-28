import React, { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { auth } from "../../firebase";
import { API_BASE_URL } from "../../utils/apiConfig";

const AuthContext = createContext();
const CURRENT_USER_KEY = "ffb_current_user";
const AUTH_TOKEN_KEY = "ffb_auth_token";
const apiUrl = API_BASE_URL;

const getStoredToken = () =>
  sessionStorage.getItem(AUTH_TOKEN_KEY) || localStorage.getItem(AUTH_TOKEN_KEY);

const getStoredUserJson = () =>
  sessionStorage.getItem(CURRENT_USER_KEY) || localStorage.getItem(CURRENT_USER_KEY);

export function AuthContextProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());

  const saveCurrentUser = (userData) => {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(userData));
    sessionStorage.setItem(CURRENT_USER_KEY, JSON.stringify(userData));
  };

  // Helper function to get current user data from localStorage
  const getCurrentUser = () => {
    const userJson = getStoredUserJson();
    return userJson ? JSON.parse(userJson) : null;
  };

  // Helper function to save auth token
  const saveToken = (authToken) => {
    localStorage.setItem(AUTH_TOKEN_KEY, authToken);
    sessionStorage.setItem(AUTH_TOKEN_KEY, authToken);
    setToken(authToken);
  };

  const exchangeBackendSession = async (firebaseUser) => {
    if (!firebaseUser) throw new Error("No active Firebase session");
    const firebaseToken = await firebaseUser.getIdToken(true);
    const response = await fetch(`${apiUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        firebaseToken,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || "Failed to refresh your secure session");
    }
    saveToken(data.token);
    setUserData(data.user);
    saveCurrentUser(data.user);
    return data;
  };

  // Register user
  const createUser = async (
    email,
    password,
    firstName,
    lastName,
    phoneNumber,
    accountType,
    country,
    referralCode,
    additionalInfo = {},
    emailVerificationToken,
  ) => {
    try {
      setAuthError(null);
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );

      await updateProfile(userCredential.user, {
        displayName: `${firstName} ${lastName}`,
      });

      const firebaseToken = await userCredential.user.getIdToken();

      const registerResponse = await fetch(`${apiUrl}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          uid: userCredential.user.uid,
          email,
          firebaseToken,
          emailVerificationToken,
          firstName,
          lastName,
          phoneNumber,
          accountType,
          country,
          referralCode,
          ...additionalInfo,
        }),
      });

      if (!registerResponse.ok) {
        const registerError = await registerResponse.json();
        throw new Error(
          registerError.message || "Failed to register with backend",
        );
      }

      // Get user data and token from the registration response
      const userData = await registerResponse.json();

      // Save token and user data
      saveToken(userData.token);
      setUserData(userData.user);
      saveCurrentUser(userData.user);

      return userCredential;
    } catch (error) {
      console.error("Registration error:", error);
      setAuthError(error.message);
      throw error;
    }
  };

  // Login user
  const logIn = async (email, password) => {
    try {
      setAuthError(null);

      // First authenticate with Firebase
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password,
      );

      // Get Firebase user token for backend authentication
      const firebaseToken = await userCredential.user.getIdToken();

      // First sync the user
      const syncResponse = await fetch(`${apiUrl}/auth/sync`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          uid: userCredential.user.uid,
          email: userCredential.user.email,
          displayName: userCredential.user.displayName,
          firebaseToken,
        }),
      });

      if (!syncResponse.ok) {
        const syncError = await syncResponse.json();
        throw new Error(
          syncError.message || "Failed to synchronize with backend",
        );
      }

      // Then login with the backend
      await exchangeBackendSession(userCredential.user);

      return userCredential;
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  };

  // Sign in with Google
  const signInWithGoogle = async () => {
    try {
      setAuthError(null);

      const googleProvider = new GoogleAuthProvider();
      googleProvider.setCustomParameters({
        prompt: "select_account",
      });

      const userCredential = await signInWithPopup(auth, googleProvider);

      const { user } = userCredential;
      const { displayName, email, uid, photoURL, phoneNumber } = user;

      let firstName = "",
        lastName = "";
      if (displayName) {
        const nameParts = displayName.split(" ");
        if (nameParts.length > 0) {
          firstName = nameParts[0];
          lastName = nameParts.slice(1).join(" ");
        }
      }

      const firebaseToken = await user.getIdToken();

      const registerResponse = await fetch(`${apiUrl}/auth/google-auth`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          uid,
          email,
          firstName,
          lastName,
          displayName,
          phoneNumber,
          photoURL,
          firebaseToken,
          loginType: "google",
        }),
      });

      if (!registerResponse.ok) {
        const registerError = await registerResponse.json();
        throw new Error(
          registerError.message || "Failed to authenticate with backend",
        );
      }

      const userData = await registerResponse.json();

      saveToken(userData.token);
      setUserData(userData.user);
      saveCurrentUser(userData.user);

      return userCredential;
    } catch (error) {
      console.error("Google Sign-In error:", error);
      setAuthError(error.message);
      throw error;
    }
  };

  const signIn = logIn;

  const logout = async () => {
    setAuthError(null);
    setUserData(null);
    localStorage.removeItem(CURRENT_USER_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    sessionStorage.removeItem(CURRENT_USER_KEY);
    sessionStorage.removeItem(AUTH_TOKEN_KEY);
    setToken(null);
    return signOut(auth);
  };

  // Reset password
  const resetPassword = async (email) => {
    try {
      setAuthError(null);
      const response = await fetch(`${apiUrl}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to send reset code");
      return data;
    } catch (error) {
      console.error("Reset password error:", error);
      setAuthError(error.message);
      throw error;
    }
  };

  const getUserProfile = async (tokenOverride) => {
    try {
      const activeToken = tokenOverride || token || getStoredToken();

      if (!activeToken) {
        const cachedUser = getCurrentUser();
        if (cachedUser) {
          setUserData(cachedUser);
          return cachedUser;
        }
        return null;
      }

      const response = await fetch(`${apiUrl}/users/profile`, {
        headers: {
          Authorization: `Bearer ${activeToken}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch user profile");
      }

      const userData = await response.json();
      setUserData(userData);
      saveCurrentUser(userData);

      return userData;
    } catch (error) {
      console.error("Error fetching user profile:", error);

      const cachedUser = getCurrentUser();
      if (cachedUser) {
        setUserData(cachedUser);
        return cachedUser;
      }

      return null;
    }
  };

  const fetchUserData = async () => {
    return await getUserProfile();
  };

  // Initialize with stored token
  useEffect(() => {
    const storedToken = getStoredToken();
    if (storedToken) {
      setToken(storedToken);

      const storedUser = getCurrentUser();
      if (storedUser) {
        setUserData(storedUser);

        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        try {
          const cachedUser = getCurrentUser();
          if (cachedUser && cachedUser.uid === currentUser.uid) {
            setUserData(cachedUser);
          }

          const session = await exchangeBackendSession(currentUser);
          await getUserProfile(session.token);
        } catch (error) {
          console.error("Failed to process auth state change:", error);
        } finally {
          setLoading(false);
        }
      } else {
        const storedToken = getStoredToken();
        if (storedToken) {
          setToken(storedToken);

          const cachedUser = getCurrentUser();
          if (cachedUser) {
            setUserData(cachedUser);
          }

          try {
            await getUserProfile();
          } catch (e) {
            localStorage.removeItem(CURRENT_USER_KEY);
            localStorage.removeItem(AUTH_TOKEN_KEY);
            sessionStorage.removeItem(CURRENT_USER_KEY);
            sessionStorage.removeItem(AUTH_TOKEN_KEY);
            setToken(null);
            setUserData(null);
          } finally {
            setLoading(false);
          }
          return;
        }

        setUserData(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Refresh user data
  const refreshUserData = async () => {
    if (user) {
      return await getUserProfile();
    }
    return null;
  };

  // Check if user is admin
  const isAdmin = () => {
    return userData?.role === "admin" || userData?.role === "superadmin";
  };

  const value = {
    user,
    userData,
    loading,
    authError,
    token,
    createUser,
    signIn,
    logIn,
    signInWithGoogle,
    logout,
    resetPassword,
    refreshUserData,
    getUserProfile,
    isAdmin,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  return useContext(AuthContext);
};

export const UserAuth = useAuth;
export const AuthProvider = AuthContextProvider;

export default AuthContext;

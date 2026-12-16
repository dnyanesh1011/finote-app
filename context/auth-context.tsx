import { createContext, useContext, useEffect, useRef, useState } from "react";
import { AuthContextType, UserType } from "@/types";
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updatePassword as firebaseUpdatePassword,
} from "firebase/auth";
import { auth, firestore } from "@/config/firebase";
import { useRouter } from "expo-router";
import { ensureUserProfile } from "@/services/user-profile";

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<UserType>(null);
  const [initializing, setInitializing] = useState(true);
  const authGeneration = useRef(0);
  const router = useRouter();

  // Handle navigation based on authentication state
  useEffect(() => {
    if (initializing) return;

    const navigateBasedOnAuth = async () => {
      if (user) {
        router.replace("/(tabs)");
      } else {
        router.replace("/(auth)/welcome");
      }
    };

    navigateBasedOnAuth();
  }, [initializing, user]);

  // Handle normal sign in status change
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      const generation = ++authGeneration.current;
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName,
        });
        void ensureUserProfile(firestore, {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName,
          image: null,
        })
          .then((profile) => {
            if (
              auth.currentUser?.uid === firebaseUser.uid &&
              authGeneration.current === generation
            ) {
              setUser(profile);
            }
          })
          .catch(() => {
            if (
              auth.currentUser?.uid === firebaseUser.uid &&
              authGeneration.current === generation
            ) {
              console.error("Could not load or recover the signed-in user profile.");
            }
          });
      } else {
        setUser(null);
      }
      if (initializing) {
        setInitializing(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // login function
  const login = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      return { success: true };
    } catch (error: any) {
      let msg = error.message;
      if (msg === "Firebase: Error (auth/invalid-credential).") {
        msg = "Wrong credentials";
      }
      if (msg === "Firebase: Error (auth/user-not-found).") {
        msg = "User not found";
      }
      if (msg === "Firebase: Error (auth/wrong-password).") {
        msg = "Wrong password";
      }
      if (msg === "Firebase: Error (auth/too-many-requests).") {
        msg = "Too many requests";
      }
      if (msg === "Firebase: Error (auth/invalid-email).") {
        msg = "Invalid email";
      }
      return { success: false, msg };
    }
  };

  //signUp function
  const signUp = async (email: string, password: string, name: string) => {
    try {
      const response = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      await ensureUserProfile(
        firestore,
        {
          uid: response.user.uid,
          email: response.user.email,
          name: response.user.displayName,
          image: null,
        },
        name
      );
      return { success: true };
    } catch (error: any) {
      let msg = error.message;
      if (msg.includes("(auth/email-already-in-use)")) {
        msg = "Email already in use";
      }
      if (msg.includes("(auth/network-request-failed)")) {
        msg = "Invalid email";
      }
      return { success: false, msg };
    }
  };

  // forgot password function
  const forgotPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
      return { success: true };
    } catch (error: any) {
      let msg = error.message;
      if (msg.includes("(auth/network-request-failed)")) msg = "Network error";
      if (msg.includes("(auth/invalid-email)")) msg = "Invalid email";
      return { success: false, msg };
    }
  };

  // update user data
  const updateUserData = async (uid: string) => {
    try {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser || firebaseUser.uid !== uid) return;
      const generation = authGeneration.current;
      const profile = await ensureUserProfile(firestore, {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        name: firebaseUser.displayName,
        image: null,
      });
      if (
        auth.currentUser?.uid === uid &&
        authGeneration.current === generation
      ) {
        setUser(profile);
      }
    } catch {
      console.error("Could not load or recover the signed-in user profile.");
    }
  };

  const updatePassword = async (
    oldPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; msg?: string }> => {
    try {
      const user = auth.currentUser;
      if (!user || !user.email) {
        return { success: false, msg: "Không tìm thấy người dùng" };
      }

      const credential = EmailAuthProvider.credential(user.email, oldPassword);
      await reauthenticateWithCredential(user, credential);

      await firebaseUpdatePassword(user, newPassword);

      return { success: true, msg: "Cập nhật mật khẩu thành công" };
    } catch (error: any) {
      let msg = error.message;
      if (msg.includes("(auth/invalid-credential)")) {
        msg = "Mật khẩu cũ không chính xác";
      }
      return { success: false, msg };
    }
  };

  const logout = async () => {
    try {
      await auth.signOut();
      setUser(null);

      // if (isGoogleSignIn) {
      //   try {
      //     await GoogleSignin.signOut();
      //   } catch (error) {
      //     console.error("Error signing out from Google:", error);
      //   } finally {
      //     setIsGoogleSignIn(false);
      //   }
      // }


      return { success: true };
    } catch (error: any) {
      console.error("Could not sign out the current user.");
      return { success: false, msg: error.message };
    }
  };

  const contextValue: AuthContextType = {
    user,
    setUser,
    login,
    signUp,
    updateUserData,
    forgotPassword,
    logout,
    updatePassword,
  };

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within a AuthProvider");
  }
  return context;
};

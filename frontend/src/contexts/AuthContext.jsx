import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, applyAuthPersistence, isFirebaseConfigured } from '../services/firebase';
import { api } from '../services/apiClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [securityState, setSecurityState] = useState({
    twoFactorEnabled: false,
    twoFactorVerified: false,
    adminTwoFactorVerified: false,
  });
  const [loading, setLoading] = useState(true);

  const syncProfile = useCallback(async (fbUser) => {
    if (!fbUser) {
      setProfile(null);
      setSecurityState({
        twoFactorEnabled: false,
        twoFactorVerified: false,
        adminTwoFactorVerified: false,
      });
      return null;
    }

    try {
      const data = await api.get('/api/v1/auth/me');
      setProfile(data.user);
      setSecurityState({
        twoFactorEnabled: Boolean(data.security?.twoFactorEnabled),
        twoFactorVerified: Boolean(data.security?.twoFactorVerified),
        adminTwoFactorVerified: Boolean(data.security?.adminTwoFactorVerified),
      });
      return data;
    } catch {
      // Fallback profile metadata from Firebase Auth if backend is starting up
      setProfile({
        uid: fbUser.uid,
        email: fbUser.email,
        fullName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
        avatarUrl: fbUser.photoURL || '',
        emailVerified: fbUser.emailVerified,
        role: 'user',
        status: 'active',
        onboardingCompleted: false,
      });
      return null;
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      await syncProfile(fbUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [syncProfile]);

  const register = async ({ fullName, email, password, acceptedTerms }) => {
    if (!auth) {
      throw new Error(
        'Firebase Authentication is not configured. Add your Firebase credentials to frontend/.env.'
      );
    }
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: fullName });
    await sendEmailVerification(credential.user);
    await api.post('/api/v1/auth/register-profile', {
      fullName,
      acceptedTerms: Boolean(acceptedTerms),
    });
    const synced = await syncProfile(credential.user);
    return { user: credential.user, profile: synced?.user };
  };

  const login = async ({ email, password, rememberMe = true }) => {
    if (!auth) {
      throw new Error(
        'Firebase Authentication is not configured. Add your Firebase credentials to frontend/.env.'
      );
    }
    await applyAuthPersistence(rememberMe);
    const credential = await signInWithEmailAndPassword(auth, email, password);
    await api.post('/api/v1/auth/session-sync', {}).catch(() => {});
    const synced = await syncProfile(credential.user);
    return { user: credential.user, data: synced };
  };

  const loginWithGoogle = async (rememberMe = true) => {
    if (!auth) {
      throw new Error(
        'Firebase Authentication is not configured. Add your Firebase credentials to frontend/.env.'
      );
    }
    await applyAuthPersistence(rememberMe);
    const credential = await signInWithPopup(auth, googleProvider);
    await api.post('/api/v1/auth/register-profile', {
      fullName: credential.user.displayName || credential.user.email?.split('@')[0] || 'User',
      acceptedTerms: true,
    }).catch(() => {});
    const synced = await syncProfile(credential.user);
    return { user: credential.user, data: synced };
  };

  const resendVerificationEmail = async () => {
    if (!auth?.currentUser) throw new Error('Not signed in');
    await sendEmailVerification(auth.currentUser);
  };

  const resetPassword = async (email) => {
    if (!auth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    await sendPasswordResetEmail(auth, email);
  };

  const logout = async () => {
    await api.post('/api/v1/auth/logout', {}).catch(() => {});
    if (auth) {
      await signOut(auth);
    }
    setFirebaseUser(null);
    setProfile(null);
    setSecurityState({
      twoFactorEnabled: false,
      twoFactorVerified: false,
      adminTwoFactorVerified: false,
    });
  };

  const refreshProfile = async () => {
    if (auth?.currentUser) {
      await auth.currentUser.reload().catch(() => {});
      return syncProfile(auth.currentUser);
    }
    return null;
  };

  const value = {
    firebaseUser,
    user: profile,
    securityState,
    loading,
    isAuthenticated: Boolean(firebaseUser && profile),
    isAdmin: profile?.role === 'admin',
    isFirebaseConfigured,
    register,
    login,
    loginWithGoogle,
    logout,
    resetPassword,
    resendVerificationEmail,
    refreshProfile,
    setSecurityState,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

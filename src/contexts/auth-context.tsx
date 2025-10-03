'use client';

import type { ReactNode } from 'react';
import { createContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { User } from '@/lib/types';
import { supabase } from '@/lib/supabase';  // Nouveau : Client Supabase

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Récup session Supabase (équiv. localStorage)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchUserDetails(session.user.id).then(setUser);
      } else {
        // Fallback localStorage pour compat (optionnel, retire en prod)
        try {
          const storedUser = localStorage.getItem('elections-camer-user');
          if (storedUser) setUser(JSON.parse(storedUser));
        } catch (error) {
          console.error('Failed to parse user from localStorage', error);
          localStorage.removeItem('elections-camer-user');
        }
      }
      setLoading(false);
    });

    // Listener realtime pour changes auth
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        await fetchUserDetails(session.user.id).then(setUser);
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        localStorage.removeItem('elections-camer-user');
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [router]);

  const fetchUserDetails = async (supabaseUserId: string) => {
    const { data: supabaseUser } = await supabase.auth.getUser(supabaseUserId);
    if (!supabaseUser.user) return null;

    // Fetch détails de table 'users' (role, name, etc.)
    const { data: userDetails } = await supabase
      .from('users')
      .select('*')
      .eq('id', supabaseUser.user.id)  // Lie à Supabase user.id
      .single();

    if (userDetails) {
      const fullUser: User = {
        ...userDetails,
        avatar: userDetails.avatar || `https://i.pravatar.cc/150?u=${userDetails.id}`,
      };
      localStorage.setItem('elections-camer-user', JSON.stringify(fullUser));  // Compat
      return fullUser;
    }
    return null;
  };

  const login = useCallback(async (email: string, password: string) => {
    const { data: { session }, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error('Identifiants invalides.');  // Ou error.message pour détails
    }
    if (session) {
      // Auto-fetch via listener
      router.push('/dashboard');
    }
  }, [router]);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('elections-camer-user');
    setUser(null);
    router.push('/login');
  }, [router]);

  const value = { user, loading, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
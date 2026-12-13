import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { logger } from '../lib/logger';
import { AuthContext } from './AuthContextBase';
import { PERMISSIONS } from '../config/rbac';


// Helper to create profile if it doesn't exist
const createProfile = async (userId, email) => {
  try {
    const { error } = await supabase
      .from('profiles')
      .insert([{ id: userId, email: email, role: 'user' }]);
    
    if (error) {
      logger.error('Error creating profile:', error);
      return false;
    }
    return true;
  } catch (error) {
    logger.error('Unexpected error creating profile:', error);
    return false;
  }
};

// Helper to fetch profile
const getProfile = async (userId) => {
  if (!userId) return null;
  try {
    // Primero intentar obtener el perfil directamente de la tabla profiles
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    let finalProfileData = profileData;

    if (profileError || !finalProfileData) {
      logger.warn('No profile found for user, attempting to create one:', profileError);
      // Si no hay perfil, intentar crear uno
      const user = (await supabase.auth.getUser()).data.user;
      if (user) {
        await createProfile(userId, user.email);
        // Intentar obtener el perfil nuevamente
        const { data: newProfileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single();
        
        if (newProfileData) {
          finalProfileData = newProfileData;
        } else {
          // Fallback: crear perfil temporal basado en metadata del usuario
          logger.info('Using fallback profile creation');
          return { 
            id: userId, 
            email: user.email, 
            role: 'user', 
            permissions: [] 
          };
        }
      } else {
        return { role: 'user', permissions: [] };
      }
    }

    // Obtener permisos basados en el rol
    const role = finalProfileData.role || 'user';
    let permissions = [];

    // Asignar permisos según el rol
    if (role === 'admin') {
      permissions = Object.values(PERMISSIONS);
    } else if (role === 'support') {
      permissions = [
        PERMISSIONS.ACCESS_ADMIN_PANEL,
        PERMISSIONS.VIEW_MESSAGES,
        PERMISSIONS.REPLY_MESSAGES
      ];
    } else if (role === 'editor') {
      permissions = [
        PERMISSIONS.ACCESS_ADMIN_PANEL,
        PERMISSIONS.EDIT_CONTENT,
        PERMISSIONS.PUBLISH_CONTENT,
        PERMISSIONS.VIEW_ANALYTICS
      ];
    }

    return {
      ...finalProfileData,
      role,
      permissions
    };
  } catch (error) {
    logger.error('Unexpected error fetching profile:', error);
    return { role: 'user', permissions: [] };
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const userIdRef = useRef(null); // para ignorar eventos que no cambian de usuario

  useEffect(() => {
    let active = true;

    const apply = async (session) => {
      const currentUser = session?.user ?? null;
      userIdRef.current = currentUser?.id ?? null;
      const userProfile = currentUser ? await getProfile(currentUser.id) : null;
      if (!active) return;
      setUser(currentUser);
      setProfile(userProfile);
    };

    // 1. Sesión activa al arrancar
    supabase.auth.getSession()
      .then(({ data: { session } }) => apply(session))
      .catch(() => logger.error('Error checking session'))
      .finally(() => { if (active) setLoading(false); });

    // 2. Cambios de sesión (login, logout...).
    // IMPORTANTE: este callback NO puede esperar consultas a Supabase: mientras
    // se ejecuta, supabase-js mantiene su bloqueo interno de la sesión y cualquier
    // consulta (que necesita ese bloqueo para leer el token) se queda colgada para
    // siempre. Por eso es síncrono y el trabajo se difiere con setTimeout.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // INITIAL_SESSION ya lo cubre getSession(); TOKEN_REFRESHED y los SIGNED_IN
      // repetidos (al volver a la pestaña) no cambian de usuario: no recargar nada.
      if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') return;
      if (event === 'SIGNED_IN' && session?.user?.id === userIdRef.current) return;
      setLoading(true);
      setTimeout(async () => {
        try {
          await apply(session);
        } catch {
          logger.error('Error updating session');
        } finally {
          if (active) setLoading(false);
        }
      }, 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = {
    signUp: (data) => supabase.auth.signUp(data),
    signIn: (data) => supabase.auth.signInWithPassword(data),
    signOut: () => supabase.auth.signOut(),
    user,
    profile,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

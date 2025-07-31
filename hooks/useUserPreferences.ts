import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { UserPreferences } from '../types';

const defaultPreferences: UserPreferences = {
  currency: 'INR',
  language: 'en',
  theme: 'dark',
  notifications: {
    budgetAlerts: true,
    expenseReminders: true,
    taskDeadlines: true,
    weeklyReports: false,
  },
  privacy: {
    dataSharing: false,
    analytics: true,
  },
};

export const useUserPreferences = (user: User | null) => {
  const [preferences, setPreferences] = useState<UserPreferences>(defaultPreferences);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setPreferences(defaultPreferences);
      setLoading(false);
      return;
    }

    const fetchPreferences = async () => {
      try {
        const preferencesDoc = await getDoc(doc(db, `users/${user.uid}/preferences/settings`));
        if (preferencesDoc.exists()) {
          setPreferences({ ...defaultPreferences, ...preferencesDoc.data() });
        } else {
          // Create default preferences
          await setDoc(doc(db, `users/${user.uid}/preferences/settings`), defaultPreferences);
          setPreferences(defaultPreferences);
        }
      } catch (error) {
        console.error('Error fetching preferences:', error);
        setPreferences(defaultPreferences);
      } finally {
        setLoading(false);
      }
    };

    fetchPreferences();
  }, [user]);

  const updatePreferences = async (newPreferences: Partial<UserPreferences>) => {
    if (!user) return;

    try {
      const updatedPreferences = { ...preferences, ...newPreferences };
      await setDoc(doc(db, `users/${user.uid}/preferences/settings`), updatedPreferences);
      setPreferences(updatedPreferences);
    } catch (error) {
      console.error('Error updating preferences:', error);
    }
  };

  return {
    preferences,
    updatePreferences,
    loading,
  };
};

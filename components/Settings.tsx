import React, { useState, useEffect } from 'react';
import { User, updateProfile, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

interface UserPreferences {
  currency: string;
  language: string;
  theme: string;
  notifications: {
    budgetAlerts: boolean;
    expenseReminders: boolean;
    taskDeadlines: boolean;
    weeklyReports: boolean;
  };
  privacy: {
    dataSharing: boolean;
    analytics: boolean;
  };
}

interface SettingsProps {
  user: User;
}

const Settings: React.FC<SettingsProps> = ({ user }) => {
  const [preferences, setPreferences] = useState<UserPreferences>({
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
  });

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [displayName, setDisplayName] = useState(user.displayName || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchPreferences();
  }, [user]);

  const fetchPreferences = async () => {
    try {
      const prefsDoc = await getDoc(doc(db, `users/${user.uid}/preferences/settings`));
      if (prefsDoc.exists()) {
        setPreferences({ ...preferences, ...prefsDoc.data() });
      }
    } catch (error) {
      console.error("Error fetching preferences:", error);
    }
  };

  const savePreferences = async (newPrefs: UserPreferences) => {
    try {
      setLoading(true);
      await setDoc(doc(db, `users/${user.uid}/preferences/settings`), newPrefs);
      setPreferences(newPrefs);
      alert("Preferences saved successfully!");
    } catch (error) {
      console.error("Error saving preferences:", error);
      alert("Failed to save preferences. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const updateUserProfile = async () => {
    if (!displayName.trim()) {
      alert("Display name cannot be empty");
      return;
    }

    try {
      setLoading(true);
      await updateProfile(user, { displayName: displayName.trim() });
      setIsEditingProfile(false);
      alert("Profile updated successfully!");
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("Failed to update profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async () => {
    if (newPassword !== confirmPassword) {
      alert("New passwords don't match");
      return;
    }

    if (newPassword.length < 6) {
      alert("New password must be at least 6 characters long");
      return;
    }

    try {
      setLoading(true);
      // Re-authenticate user
      const credential = EmailAuthProvider.credential(user.email!, currentPassword);
      await reauthenticateWithCredential(user, credential);
      
      // Update password
      await updatePassword(user, newPassword);
      
      setIsChangingPassword(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      alert("Password updated successfully!");
    } catch (error: any) {
      console.error("Error changing password:", error);
      if (error.code === 'auth/wrong-password') {
        alert("Current password is incorrect");
      } else {
        alert("Failed to change password. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const exportData = async () => {
    try {
      setLoading(true);
      // Collect all user data
      const userData = {
        profile: {
          email: user.email,
          displayName: user.displayName,
          createdAt: user.metadata.creationTime,
        },
        preferences,
        exportedAt: new Date().toISOString(),
      };

      // Create and download JSON file
      const dataStr = JSON.stringify(userData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ai-life-manager-data-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      URL.revokeObjectURL(url);
      
      alert("Data exported successfully!");
    } catch (error) {
      console.error("Error exporting data:", error);
      alert("Failed to export data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const deleteAccount = async () => {
    const confirmation = window.prompt(
      "This will permanently delete your account and all data. Type 'DELETE' to confirm:"
    );
    
    if (confirmation !== 'DELETE') {
      return;
    }

    try {
      setLoading(true);
      // Delete user data from Firestore
      await deleteDoc(doc(db, `users/${user.uid}`));
      
      // Delete the user account
      await user.delete();
      
      alert("Account deleted successfully");
    } catch (error: any) {
      console.error("Error deleting account:", error);
      if (error.code === 'auth/requires-recent-login') {
        alert("For security reasons, please log out and log back in before deleting your account.");
      } else {
        alert("Failed to delete account. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in max-w-4xl mx-auto">
      <h2 className="text-4xl font-extrabold text-white mb-8">Settings</h2>

      <div className="space-y-8">
        {/* Profile Section */}
        <div className="bg-dark-card rounded-xl p-6 shadow-lg">
          <h3 className="text-2xl font-bold text-white mb-6">Profile</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-dark-text-secondary mb-2">Email</label>
                <input 
                  type="email" 
                  value={user.email || ''} 
                  disabled
                  className="w-full bg-gray-700 border border-dark-border rounded-lg p-3 text-dark-text-secondary cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-dark-text-secondary mb-2">Display Name</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={displayName} 
                    onChange={e => setDisplayName(e.target.value)}
                    disabled={!isEditingProfile}
                    className="flex-1 bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary disabled:bg-gray-700 disabled:text-dark-text-secondary"
                  />
                  {isEditingProfile ? (
                    <div className="flex gap-2">
                      <button 
                        onClick={updateUserProfile}
                        disabled={loading}
                        className="px-4 py-2 bg-brand-primary text-white rounded-lg hover:bg-brand-secondary disabled:opacity-50"
                      >
                        Save
                      </button>
                      <button 
                        onClick={() => {
                          setIsEditingProfile(false);
                          setDisplayName(user.displayName || '');
                        }}
                        className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={() => setIsEditingProfile(true)}
                      className="px-4 py-2 bg-brand-primary text-white rounded-lg hover:bg-brand-secondary"
                    >
                      Edit
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-dark-border">
              <button 
                onClick={() => setIsChangingPassword(!isChangingPassword)}
                className="text-brand-primary hover:text-brand-secondary font-medium"
              >
                Change Password
              </button>
            </div>

            {isChangingPassword && (
              <div className="bg-gray-800 rounded-lg p-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-dark-text-secondary mb-2">Current Password</label>
                  <input 
                    type="password" 
                    value={currentPassword} 
                    onChange={e => setCurrentPassword(e.target.value)}
                    className="w-full bg-gray-700 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-dark-text-secondary mb-2">New Password</label>
                    <input 
                      type="password" 
                      value={newPassword} 
                      onChange={e => setNewPassword(e.target.value)}
                      className="w-full bg-gray-700 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-dark-text-secondary mb-2">Confirm New Password</label>
                    <input 
                      type="password" 
                      value={confirmPassword} 
                      onChange={e => setConfirmPassword(e.target.value)}
                      className="w-full bg-gray-700 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={changePassword}
                    disabled={loading || !currentPassword || !newPassword || !confirmPassword}
                    className="px-4 py-2 bg-brand-primary text-white rounded-lg hover:bg-brand-secondary disabled:opacity-50"
                  >
                    Update Password
                  </button>
                  <button 
                    onClick={() => {
                      setIsChangingPassword(false);
                      setCurrentPassword('');
                      setNewPassword('');
                      setConfirmPassword('');
                    }}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Preferences Section */}
        <div className="bg-dark-card rounded-xl p-6 shadow-lg">
          <h3 className="text-2xl font-bold text-white mb-6">Preferences</h3>
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-dark-text-secondary mb-2">Currency</label>
                <select 
                  value={preferences.currency} 
                  onChange={e => setPreferences(prev => ({ ...prev, currency: e.target.value }))}
                  className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary"
                >
                  <option value="INR">₹ Indian Rupee</option>
                  <option value="USD">$ US Dollar</option>
                  <option value="EUR">€ Euro</option>
                  <option value="GBP">£ British Pound</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-dark-text-secondary mb-2">Language</label>
                <select 
                  value={preferences.language} 
                  onChange={e => setPreferences(prev => ({ ...prev, language: e.target.value }))}
                  className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary"
                >
                  <option value="en">English</option>
                  <option value="hi">हिंदी</option>
                  <option value="es">Español</option>
                  <option value="fr">Français</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-dark-text-secondary mb-2">Theme</label>
                <select 
                  value={preferences.theme} 
                  onChange={e => setPreferences(prev => ({ ...prev, theme: e.target.value }))}
                  className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary"
                >
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                  <option value="auto">Auto</option>
                </select>
              </div>
            </div>

            <div>
              <h4 className="text-lg font-semibold text-white mb-4">Notifications</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(preferences.notifications).map(([key, value]) => (
                  <label key={key} className="flex items-center gap-3 text-dark-text-primary">
                    <input 
                      type="checkbox" 
                      checked={value}
                      onChange={e => setPreferences(prev => ({
                        ...prev,
                        notifications: { ...prev.notifications, [key]: e.target.checked }
                      }))}
                      className="rounded border-dark-border bg-gray-800 text-brand-primary focus:ring-brand-primary"
                    />
                    <span className="text-sm">
                      {key === 'budgetAlerts' && 'Budget Alerts'}
                      {key === 'expenseReminders' && 'Expense Reminders'}
                      {key === 'taskDeadlines' && 'Task Deadlines'}
                      {key === 'weeklyReports' && 'Weekly Reports'}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-lg font-semibold text-white mb-4">Privacy</h4>
              <div className="space-y-3">
                {Object.entries(preferences.privacy).map(([key, value]) => (
                  <label key={key} className="flex items-center gap-3 text-dark-text-primary">
                    <input 
                      type="checkbox" 
                      checked={value}
                      onChange={e => setPreferences(prev => ({
                        ...prev,
                        privacy: { ...prev.privacy, [key]: e.target.checked }
                      }))}
                      className="rounded border-dark-border bg-gray-800 text-brand-primary focus:ring-brand-primary"
                    />
                    <span className="text-sm">
                      {key === 'dataSharing' && 'Allow anonymous data sharing for app improvements'}
                      {key === 'analytics' && 'Enable usage analytics'}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-dark-border">
              <button 
                onClick={() => savePreferences(preferences)}
                disabled={loading}
                className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-6 rounded-lg transition-colors disabled:opacity-50"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>

        {/* Data Management Section */}
        <div className="bg-dark-card rounded-xl p-6 shadow-lg">
          <h3 className="text-2xl font-bold text-white mb-6">Data Management</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-800 rounded-lg">
              <div>
                <h4 className="font-semibold text-white">Export Your Data</h4>
                <p className="text-sm text-dark-text-secondary">Download all your data as a JSON file</p>
              </div>
              <button 
                onClick={exportData}
                disabled={loading}
                className="bg-brand-primary hover:bg-brand-secondary text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
              >
                Export Data
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-red-900/20 border border-red-800 rounded-lg">
              <div>
                <h4 className="font-semibold text-red-400">Delete Account</h4>
                <p className="text-sm text-red-300">Permanently delete your account and all associated data</p>
              </div>
              <button 
                onClick={deleteAccount}
                disabled={loading}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
              >
                Delete Account
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Eye,
  EyeOff,
  Hash,
  KeyRound,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { updateMyProfile } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import { auth } from "../lib/firebase";
import AppShell from "../components/AppShell";
import { Alert } from "../components/ui";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const role = user?.role?.toLowerCase() ?? "student";
  const dashboardPath =
    role === "admin" || role === "organiser" ? "/admin-dashboard" : "/student-dashboard";

  // Hide Change Password for accounts signed in via Google
  const isGoogleAccount = Boolean(
    auth.currentUser?.providerData.some((p) => p.providerId === "google.com")
  );

  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [phone, setPhone] = useState("");
  const [usn, setUsn] = useState("");
  const [organizationName, setOrganizationName] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [passwordMsg, setPasswordMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setDepartment(user.department || "");
      setPhone(user.phone || "");
      setUsn(user.usn || "");
      setOrganizationName(user.organization_name || "");
    }
  }, [user]);

  async function handleProfileSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProfileMsg(null);

    if (name.trim().length < 2) {
      setProfileMsg({ kind: "error", text: "Name must be at least 2 characters." });
      return;
    }

    setSavingProfile(true);
    try {
      await updateMyProfile({
        name: name.trim(),
        department: department.trim() || null,
        phone: phone.trim() || null,
        usn: role === "student" ? usn.trim() || null : undefined,
        organization_name: role === "organiser" ? organizationName.trim() || null : undefined,
      });
      await refreshUser();
      setProfileMsg({ kind: "success", text: "Profile updated successfully." });
    } catch (err) {
      setProfileMsg({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to update profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordChange(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPasswordMsg(null);

    if (!currentPassword) {
      setPasswordMsg({ kind: "error", text: "Please enter your current password." });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordMsg({ kind: "error", text: "New password must be at least 8 characters." });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordMsg({ kind: "error", text: "New passwords do not match." });
      return;
    }

    setSavingPassword(true);
    try {
      await updateMyProfile({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordMsg({ kind: "success", text: "Password changed successfully." });
    } catch (err) {
      setPasswordMsg({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to update password.",
      });
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <AppShell subtitle="Account & Profile">
      <div className="mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(dashboardPath)}
          className="btn btn-outline inline-flex items-center gap-2 text-sm"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium capitalize text-muted">
          <ShieldCheck size={14} className="text-accent" />
          {role} Account
        </span>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Profile Details Form */}
        <div className="rounded-2xl border border-line bg-raised p-6 sm:p-8 lg:col-span-2">
          <h1 className="text-2xl font-bold text-white">Profile Details</h1>
          <p className="mt-1 text-sm text-muted">
            Manage your campus contact information and role details.
          </p>

          <form onSubmit={handleProfileSave} className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-name" className="label">Full name</label>
                <div className="relative">
                  <UserIcon
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    minLength={2}
                    className="input input-icon"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="profile-email" className="label">Email address</label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="profile-email"
                    type="email"
                    value={user?.email ?? ""}
                    disabled
                    className="input input-icon cursor-not-allowed opacity-60"
                  />
                </div>
              </div>
            </div>

            {role === "student" && (
              <div>
                <label htmlFor="profile-usn" className="label">USN / Student ID</label>
                <div className="relative">
                  <Hash
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="profile-usn"
                    type="text"
                    value={usn}
                    onChange={(e) => setUsn(e.target.value)}
                    placeholder="e.g. 1RV23CS001"
                    className="input input-icon"
                  />
                </div>
              </div>
            )}

            {role === "organiser" && (
              <div>
                <label htmlFor="profile-org" className="label">Club / Organization Name</label>
                <div className="relative">
                  <Building2
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="profile-org"
                    type="text"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="e.g. IEEE Student Branch"
                    className="input input-icon"
                  />
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-dept" className="label">Department</label>
                <input
                  id="profile-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. CSE / ECE"
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="profile-phone" className="label">Phone number</label>
                <div className="relative">
                  <Phone
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="profile-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="input input-icon"
                  />
                </div>
              </div>
            </div>

            {profileMsg && <Alert kind={profileMsg.kind}>{profileMsg.text}</Alert>}

            <div className="flex justify-end">
              <button type="submit" disabled={savingProfile} className="btn btn-primary">
                <Save size={16} />
                {savingProfile ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>

        {/* Security / Change Password Section (hidden for Google accounts) */}
        <div className="rounded-2xl border border-line bg-raised p-6 sm:p-8">
          <div className="flex items-center gap-2 text-white">
            <KeyRound size={18} className="text-accent" />
            <h2 className="text-lg font-bold">Security</h2>
          </div>

          {isGoogleAccount ? (
            <p className="mt-3 text-sm text-muted">
              You signed in using <strong className="text-white">Google Sign-In</strong>. Password
              management is handled directly through your Google account.
            </p>
          ) : (
            <form onSubmit={handlePasswordChange} className="mt-5 space-y-4">
              <div>
                <label htmlFor="current-pw" className="label">Current password</label>
                <div className="relative">
                  <input
                    id="current-pw"
                    type={showCurrentPw ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((p) => !p)}
                    aria-label={showCurrentPw ? "Hide current password" : "Show current password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white"
                  >
                    {showCurrentPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="new-pw" className="label">New password</label>
                <div className="relative">
                  <input
                    id="new-pw"
                    type={showNewPw ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    minLength={8}
                    className="input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((p) => !p)}
                    aria-label={showNewPw ? "Hide new password" : "Show new password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white"
                  >
                    {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirm-new-pw" className="label">Confirm new password</label>
                <input
                  id="confirm-new-pw"
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="input"
                />
              </div>

              {passwordMsg && <Alert kind={passwordMsg.kind}>{passwordMsg.text}</Alert>}

              <button type="submit" disabled={savingPassword} className="btn btn-outline w-full">
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </AppShell>
  );
}
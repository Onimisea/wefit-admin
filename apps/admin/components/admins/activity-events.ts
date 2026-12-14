import {
  Ban,
  CircleX,
  Eye,
  KeyRound,
  LogIn,
  LogOut,
  MailCheck,
  MailX,
  Play,
  Send,
  Shield,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  UserMinus,
  UserPlus,
  UserRoundPlus,
  Activity,
  Pencil,
  type LucideIcon,
} from "lucide-react"

type Tone = "positive" | "danger" | "neutral"
type EventCopy = {
  label: string
  detail: string
  icon: LucideIcon
  tone: Tone
}

function event(
  label: string,
  icon: LucideIcon,
  detail: string,
  tone: Tone = "neutral"
): EventCopy {
  return { label, icon, detail, tone }
}

const viewed = (what: string) =>
  event(`Viewed ${what}`, Eye, `Someone looked at ${what}.`)

/** Every event the API records, in words. */
export const auditEvents: Record<string, EventCopy> = {
  staff_invited: event(
    "Invited as staff",
    UserRoundPlus,
    "A staff invitation was sent with a temporary password.",
    "positive"
  ),
  invitation_accepted: event(
    "Accepted invitation",
    MailCheck,
    "The invited person set their own password.",
    "positive"
  ),
  invitation_cancelled: event(
    "Cancelled invitation",
    MailX,
    "The invitation and the account it made were deleted.",
    "danger"
  ),
  staff_admin_granted: event(
    "Made staff admin",
    UserPlus,
    "The staff admin role was given.",
    "positive"
  ),
  staff_admin_removed: event(
    "Removed staff admin",
    UserMinus,
    "The staff admin role was removed. Their sessions ended and the account was kept.",
    "danger"
  ),
  super_admin_granted: event(
    "Made super admin",
    ShieldCheck,
    "The super admin role was given from the terminal.",
    "positive"
  ),
  super_admin_removed: event(
    "Removed super admin",
    UserMinus,
    "The super admin role was removed. Their sessions ended and the account was kept.",
    "danger"
  ),
  account_created: event("Created account", UserPlus, "An account was made."),
  account_deleted: event(
    "Deleted account",
    Trash2,
    "The account and what belongs to it were deleted. This record stays.",
    "danger"
  ),
  account_suspended: event(
    "Suspended account",
    Ban,
    "The account was suspended and its sessions ended.",
    "danger"
  ),
  account_reactivated: event(
    "Reactivated account",
    Play,
    "The account can sign in again.",
    "positive"
  ),
  account_locked: event(
    "Locked after wrong passwords",
    Ban,
    "Five wrong passwords suspended sign-in for 6 hours.",
    "danger"
  ),
  signed_out_by_staff: event(
    "Signed out by staff",
    LogOut,
    "A staff member ended all of this account's sessions."
  ),
  authenticator_reset: event(
    "Reset authenticator",
    Shield,
    "The authenticator and backup codes were removed. A password reset is required."
  ),
  authenticator_added: event(
    "Added authenticator",
    Shield,
    "An authenticator app was set up."
  ),
  authenticator_replaced: event(
    "Replaced authenticator",
    Shield,
    "A new authenticator app replaced the old one."
  ),
  backup_codes_replaced: event(
    "New backup codes",
    KeyRound,
    "New backup codes replaced the old ones."
  ),
  backup_code_used: event(
    "Used a backup code",
    KeyRound,
    "A backup code was used in place of an authenticator code."
  ),
  password_changed: event(
    "Changed password",
    KeyRound,
    "The password was changed."
  ),
  temporary_password_changed: event(
    "Replaced temporary password",
    KeyRound,
    "The temporary password was replaced."
  ),
  password_reset: event(
    "Reset password",
    KeyRound,
    "The password was reset by email."
  ),
  password_refused: event(
    "Wrong password",
    TriangleAlert,
    "A wrong password was entered.",
    "danger"
  ),
  wrong_authenticator_code: event(
    "Wrong authenticator code",
    TriangleAlert,
    "A wrong code was entered.",
    "danger"
  ),
  email_changed: event(
    "Changed email",
    Pencil,
    "The account's email address was changed."
  ),
  signed_in: event("Signed in", LogIn, "A session started."),
  signed_out: event("Signed out", LogOut, "A session ended."),
  signed_out_everywhere: event(
    "Signed out everywhere",
    LogOut,
    "Every session ended."
  ),
  verified: event(
    "Verified identity",
    ShieldCheck,
    "The password and a code were checked again."
  ),
  waitlist_entry_admitted: event(
    "Marked as joined",
    Send,
    "A waitlist entry was marked as joined to the group.",
    "positive"
  ),
  waitlist_entry_corrected: event(
    "Corrected waitlist entry",
    Pencil,
    "A waitlist entry's name or goal was corrected."
  ),
  waitlist_entry_deleted: event(
    "Deleted waitlist entry",
    CircleX,
    "A waitlist entry was deleted.",
    "danger"
  ),
  waitlist_entry_viewed: viewed("a waitlist entry"),
  waitlist_listed: viewed("the waitlist"),
  waitlist_overview_viewed: viewed("the waitlist overview"),
  users_overview_viewed: viewed("the users overview"),
  overview_viewed: viewed("the overview"),
  account_viewed: viewed("an account"),
  accounts_listed: viewed("accounts"),
  invitations_listed: viewed("invitations"),
  audit_viewed: viewed("the activity log"),
}

export function eventCopy(name: string): EventCopy {
  return Object.hasOwn(auditEvents, name)
    ? auditEvents[name]!
    : event(name || "Unknown event", Activity, "No description for this event.")
}

/** Looking is recorded too, but it is not something a person did to anything. */
export const isView = (name: string) => /_(viewed|listed)$/.test(name)

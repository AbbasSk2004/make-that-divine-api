import { AppError, asyncHandler } from "../../middleware/errorHandler";
import { clearSessionCookie, setSessionCookie } from "../../middleware/requireAuth";
import { User, type UserDocument } from "../../models";

function toProfile(user: UserDocument) {
  return {
    id: String(user._id),
    name: user.name,
    role: user.role,
    email: user.email,
  };
}

export const login = asyncHandler(async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!email || !password) {
    throw new AppError(400, "Email and password are required.");
  }

  const user = await User.findOne({ email }).select("+password");

  // Same message either way so the endpoint can't be used to enumerate accounts.
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError(401, "Incorrect email or password.");
  }

  setSessionCookie(res, String(user._id), user.email);
  res.json(toProfile(user));
});

export const logout = asyncHandler(async (_req, res) => {
  clearSessionCookie(res);
  res.json({ message: "Signed out." });
});

export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.admin?.id);
  if (!user) {
    clearSessionCookie(res);
    throw new AppError(401, "This account no longer exists.");
  }
  res.json(toProfile(user));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.admin?.id).select("+password");
  if (!user) {
    clearSessionCookie(res);
    throw new AppError(401, "This account no longer exists.");
  }

  const { name, role, email, password } = (req.body ?? {}) as Record<string, unknown>;

  if (typeof name === "string" && name.trim()) user.name = name.trim();
  if (typeof role === "string" && role.trim()) user.role = role.trim();
  if (typeof email === "string" && email.trim()) user.email = email.trim().toLowerCase();

  // An empty password field in the dashboard means "leave it unchanged".
  if (typeof password === "string" && password.length > 0) {
    if (password.length < 8) {
      throw new AppError(400, "Password must be at least 8 characters.");
    }
    user.password = password;
  }

  await user.save();

  // The email is baked into the session token, so re-issue it after a change.
  setSessionCookie(res, String(user._id), user.email);
  res.json(toProfile(user));
});

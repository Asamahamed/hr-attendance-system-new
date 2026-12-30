import mongoose from 'mongoose';

export const ROLES = ['admin', 'employee'];

const userSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, unique: true, trim: true }, // e.g. EMP-0001
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    department: { type: String, trim: true, maxlength: 60, default: '' },
    designation: { type: String, trim: true, maxlength: 60, default: '' },
    role: { type: String, enum: ROLES, default: 'employee' },
    passwordHash: { type: String, required: true, select: false }, // never returned unless asked for
    mustChangePassword: { type: Boolean, default: true }, // true for a temporary password
    isActive: { type: Boolean, default: true }, // false = deactivated (we never delete, so history stays)
    tokenVersion: { type: Number, default: 0 }, // +1 logs out all old tokens (password change, deactivation)
  },
  { timestamps: true },
);

userSchema.index({ role: 1, fullName: 1 });

// Shape sent to the frontend: no hash, no internal fields.
userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    employeeId: this.employeeId,
    fullName: this.fullName,
    email: this.email,
    phone: this.phone,
    department: this.department,
    designation: this.designation,
    role: this.role,
    isActive: this.isActive,
    mustChangePassword: this.mustChangePassword,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export default mongoose.model('User', userSchema);

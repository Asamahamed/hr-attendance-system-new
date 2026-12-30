import mongoose from 'mongoose';

// One document = one work session (check-in to check-out). A day can have many sessions.
const sessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    checkIn: { type: Date, required: true }, // set by the server clock
    checkOut: { type: Date, default: null }, // null while the employee is still checked in
    workDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // Sri Lanka date of the check-in
    durationMinutes: { type: Number, default: null, min: 0 }, // filled at check-out
  },
  { timestamps: true },
);

// Fast lookups for "today" and for monthly reports.
sessionSchema.index({ user: 1, workDate: 1, checkIn: 1 });

// Database-level guard: only ONE open session per user.
// Even two check-in requests at the same moment cannot both succeed.
sessionSchema.index({ user: 1 }, { unique: true, partialFilterExpression: { checkOut: null }, name: 'one_open_session_per_user' });

sessionSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    checkIn: this.checkIn,
    checkOut: this.checkOut,
    workDate: this.workDate,
    durationMinutes: this.durationMinutes,
  };
};

export default mongoose.model('AttendanceSession', sessionSchema);

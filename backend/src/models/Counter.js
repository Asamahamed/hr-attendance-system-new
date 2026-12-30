import mongoose from 'mongoose';

// Keeps running numbers, e.g. the next employee ID. $inc is atomic, so two admins never get the same number.
const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false });
const Counter = mongoose.model('Counter', counterSchema);

export async function nextSequence(name) {
  const doc = await Counter.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { returnDocument: 'after', upsert: true });
  return doc.seq;
}

export default Counter;

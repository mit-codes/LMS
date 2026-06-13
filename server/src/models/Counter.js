import mongoose  from 'mongoose';

const counterSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    seq: {
      type: Number,
      default: 0,
    },
    year: {
      type: Number,
    },
  },
  { timestamps: false }
);

export default mongoose.model("Counter", counterSchema);
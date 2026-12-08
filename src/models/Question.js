import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      minlength: [5, 'Question text must be at least 5 characters'],
      maxlength: [1000, 'Question text cannot exceed 1000 characters'],
    },
    options: {
      type: [String],
      required: [true, 'Four options are required'],
      validate: {
        validator(arr) {
          return (
            Array.isArray(arr) &&
            arr.length === 4 &&
            arr.every((opt) => typeof opt === 'string' && opt.trim().length > 0)
          );
        },
        message: 'Exactly 4 non-empty options are required',
      },
      set(arr) {
        return Array.isArray(arr) ? arr.map((opt) => String(opt).trim()) : arr;
      },
    },
    // Excluded by default from all queries so answers cannot leak to students.
    // Explicitly opt-in with .select('+correctOptionIndex') only in admin or grading paths.
    correctOptionIndex: {
      type: Number,
      required: [true, 'Correct option index is required'],
      min: [0, 'Correct option index must be between 0 and 3'],
      max: [3, 'Correct option index must be between 0 and 3'],
      validate: {
        validator: Number.isInteger,
        message: 'Correct option index must be an integer between 0 and 3',
      },
      select: false,
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: [50, 'Category cannot exceed 50 characters'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Question = mongoose.model('Question', questionSchema);

export default Question;

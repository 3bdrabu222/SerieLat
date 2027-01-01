import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { 
      type: String, 
      required: true,
      trim: true
    },
    email: { 
      type: String, 
      required: true, 
      unique: true, 
      lowercase: true,
      trim: true
    },
    // Accounts made before usernames existed have none until they choose one
    username: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true
    },
    password: { 
      type: String, 
      required: true 
    },
    role: { 
      type: String, 
      enum: ['user', 'admin'], 
      default: 'user' 
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    // Email alerts; the dates are days in Riyadh, such as 2027-01-31
    alerts: {
      episodes: Boolean,
      movies: Boolean,
      genres: { type: [Number], default: undefined },
      lang: String,
      // Opens the stop and confirm links in the emails. Never sent to the browser.
      key: { type: String, index: { unique: true, sparse: true } },
      since: String,
      moviesSince: String,
      day: String,
      sentOn: String,
      sampledOn: String,
      askedAt: Date
    },
    favorite_people: [{
      id: { type: String, required: true },
      name: { type: String, required: true },
      profile_path: String,
      known_for_department: String,
      popularity: Number,
      addedAt: { type: Date, default: Date.now }
    }]
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);

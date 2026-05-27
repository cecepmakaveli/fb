const mongoose = require('mongoose');
const validator = require('validator');
const bcrypt = require('bcryptjs');
const { toJSON, paginate } = require('./plugins');
const { roles } = require('../config/roles');

const userSchema = mongoose.Schema(
  {
    // =========================
    // CORE REQUIRED FIELDS
    // =========================
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 30,
      match: /^[a-zA-Z0-9._]+$/,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      validate(value) {
        if (!validator.isEmail(value)) {
          throw new Error('Invalid email');
        }
      },
    },

    password: {
      type: String,
      required: true,
      trim: true,
      minlength: 8,
      validate(value) {
        if (!value.match(/\d/) || !value.match(/[a-zA-Z]/)) {
          throw new Error('Password must contain at least one letter and one number');
        }
      },
      private: true,
    },

    birthDate: {
      type: Date,
      required: true,
    },

    // =========================
    // PROFILE
    // =========================
    profilePicture: {
      type: String,
      default: null,
    },

    coverPicture: {
      type: String,
      default: null,
    },

    bio: {
      type: String,
      maxlength: 500,
      default: '',
    },

    pronouns: {
      type: String,
      default: '',
    },

    nickname: {
      type: String,
      default: '',
    },

    alternateName: {
      type: String,
      default: '',
    },

    gender: {
      type: String,
      enum: ['male', 'female', 'non-binary', 'other', 'prefer_not_to_say'],
      default: 'prefer_not_to_say',
    },

    relationshipStatus: {
  type: String,
  enum: [
    'single',
    'in_relationship',
    'engaged',
    'married',
    'complicated',
    'separated',
    'divorced',
    'widowed',
  ],
  default: undefined,
},
    interestedIn: [
      {
        type: String,
      },
    ],

    hometown: {
      type: String,
      default: '',
    },

    currentCity: {
      type: String,
      default: '',
    },

    nationality: {
      type: String,
      default: '',
    },

    languages: [
      {
        type: String,
      },
    ],

    website: {
      type: String,
      default: '',
    },

    // =========================
    // CONTACT
    // =========================
    phoneNumber: {
      type: String,
      default: '',
    },

    secondaryEmails: [
      {
        type: String,
        lowercase: true,
      },
    ],

    // =========================
    // EDUCATION & WORK
    // =========================
    education: [
      {
        school: String,
        degree: String,
        fieldOfStudy: String,
        startYear: Number,
        endYear: Number,
      },
    ],

    work: [
      {
        company: String,
        position: String,
        description: String,
        startDate: Date,
        endDate: Date,
        currentlyWorking: Boolean,
      },
    ],

    skills: [
      {
        type: String,
      },
    ],

    // =========================
    // SOCIAL GRAPH
    // =========================
    friends: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    following: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    blockedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    closeFriends: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    familyMembers: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        relationship: String,
      },
    ],

    // =========================
    // INTERESTS
    // =========================
    interests: [
      {
        type: String,
      },
    ],

    likedPages: [
      {
        type: String,
      },
    ],

    // =========================
    // SETTINGS
    // =========================
    isPrivateAccount: {
      type: Boolean,
      default: false,
    },

    allowMessagesFromEveryone: {
      type: Boolean,
      default: true,
    },

    allowFriendRequests: {
      type: Boolean,
      default: true,
    },

    showOnlineStatus: {
      type: Boolean,
      default: true,
    },

    darkMode: {
      type: Boolean,
      default: false,
    },

    languagePreference: {
      type: String,
      default: 'en',
    },

    // =========================
    // SECURITY
    // =========================
    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    isPhoneVerified: {
      type: Boolean,
      default: false,
    },

    twoFactorEnabled: {
      type: Boolean,
      default: false,
    },

    passwordChangedAt: {
      type: Date,
    },

    lastLogin: {
      type: Date,
    },

    loginHistory: [
      {
        ipAddress: String,
        userAgent: String,
        loginAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // =========================
    // ACCOUNT STATUS
    // =========================
    role: {
      type: String,
      enum: roles,
      default: 'user',
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    isBanned: {
      type: Boolean,
      default: false,
    },

    banReason: {
      type: String,
      default: '',
    },

    // =========================
    // SYSTEM
    // =========================
    deviceTokens: [
      {
        type: String,
      },
    ],

    searchHistory: [
      {
        type: String,
      },
    ],

    viewedPosts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post',
      },
    ],
  },
  {
    timestamps: true,
  }
);

// =========================
// PLUGINS
// =========================
userSchema.plugin(toJSON);
userSchema.plugin(paginate);

// =========================
// STATIC METHODS
// =========================

/**
 * Check if email already exists
 */
userSchema.statics.isEmailTaken = async function (email, excludeUserId) {
  const user = await this.findOne({
    email,
    _id: { $ne: excludeUserId },
  });

  return !!user;
};

/**
 * Check if username already exists
 */
userSchema.statics.isUsernameTaken = async function (username, excludeUserId) {
  const user = await this.findOne({
    username: username.toLowerCase(),
    _id: { $ne: excludeUserId },
  });

  return !!user;
};

// =========================
// INSTANCE METHODS
// =========================

/**
 * Compare password
 */
userSchema.methods.isPasswordMatch = async function (password) {
  const user = this;
  return bcrypt.compare(password, user.password);
};

// =========================
// MIDDLEWARE
// =========================
userSchema.pre('save', async function (next) {
  const user = this;

  // lowercase username
  if (user.username) {
    user.username = user.username.toLowerCase();
  }

  // hash password
  if (user.isModified('password')) {
    user.password = await bcrypt.hash(user.password, 8);
    user.passwordChangedAt = new Date();
  }

  next();
});

// =========================
// INDEXES
// =========================
userSchema.index({ email: 1 });
userSchema.index({ username: 1 });
userSchema.index({ name: 'text', username: 'text' });

/**
 * @typedef User
 */
const User = mongoose.model('User', userSchema);

module.exports = User;
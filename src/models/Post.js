const mongoose = require('mongoose');

const postSchema = mongoose.Schema(
  {
    // =========================
    // AUTHOR
    // =========================
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    // =========================
    // CONTENT
    // =========================
    content: {
      type: String,
      trim: true,
      maxlength: 10000,
      default: '',
    },

    // =========================
    // MEDIA
    // =========================
    images: [
      {
        url: String,
        publicId: String,
        width: Number,
        height: Number,
      },
    ],

    videos: [
      {
        url: String,
        publicId: String,
        duration: Number,
        thumbnail: String,
      },
    ],

    attachments: [
      {
        name: String,
        url: String,
        mimeType: String,
        size: Number,
      },
    ],

    // =========================
    // PRIVACY
    // =========================
    visibility: {
      type: String,
      enum: ['public', 'friends', 'private'],
      default: 'public',
      index: true,
    },

    // =========================
    // TAGGING
    // =========================
    taggedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    mentions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    hashtags: [
      {
        type: String,
        lowercase: true,
      },
    ],

    // =========================
    // LOCATION
    // =========================
    location: {
      name: String,
      latitude: Number,
      longitude: Number,
    },

    // =========================
    // FEELING / ACTIVITY
    // =========================
    feeling: {
      type: String,
      default: '',
    },

    activity: {
      type: String,
      default: '',
    },

    // =========================
    // INTERACTIONS
    // =========================
    reactions: {
      like: {
        type: Number,
        default: 0,
      },
      love: {
        type: Number,
        default: 0,
      },
      haha: {
        type: Number,
        default: 0,
      },
      wow: {
        type: Number,
        default: 0,
      },
      sad: {
        type: Number,
        default: 0,
      },
      angry: {
        type: Number,
        default: 0,
      },
    },

    commentsCount: {
      type: Number,
      default: 0,
    },

    sharesCount: {
      type: Number,
      default: 0,
    },

    savesCount: {
      type: Number,
      default: 0,
    },

    viewsCount: {
      type: Number,
      default: 0,
    },

    // =========================
    // STATUS
    // =========================
    isEdited: {
      type: Boolean,
      default: false,
    },

    editedAt: {
      type: Date,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    // =========================
    // MODERATION
    // =========================
    isHidden: {
      type: Boolean,
      default: false,
    },

    moderationStatus: {
      type: String,
      enum: ['safe', 'review', 'flagged', 'removed'],
      default: 'safe',
    },

    reportsCount: {
      type: Number,
      default: 0,
    },

    // =========================
    // FEED / RANKING
    // =========================
    engagementScore: {
      type: Number,
      default: 0,
    },

    trendingScore: {
      type: Number,
      default: 0,
    },

    // =========================
    // SHARING / REPOST
    // =========================
    sharedPost: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      default: null,
    },

    // =========================
    // COMMENTS CONTROL
    // =========================
    allowComments: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Post', postSchema);
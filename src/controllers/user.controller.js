const httpStatus = require('http-status');
const pick = require('../utils/pick');
const ApiError = require('../utils/ApiError');
const catchAsync = require('../utils/catchAsync');
const { userService } = require('../services');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/user.model')
const createUser = catchAsync(async (req, res) => {
  const user = await userService.createUser(req.body);
  res.status(httpStatus.CREATED).send(user);
});

const getUsers = catchAsync(async (req, res) => {
  const filter = pick(req.query, ['name', 'role']);
  const options = pick(req.query, ['sortBy', 'limit', 'page']);
  const result = await userService.queryUsers(filter, options);
  res.send(result);
});

const getUser = catchAsync(async (req, res) => {
  const user = await userService.getUserById(req.params.userId);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, 'User not found');
  }
  res.send(user);
});

const updateUser = catchAsync(async (req, res) => {
  const user = await userService.updateUserById(req.params.userId, req.body);
  res.send(user);
});

const deleteUser = catchAsync(async (req, res) => {
  await userService.deleteUserById(req.params.userId);
  res.status(httpStatus.NO_CONTENT).send();
});


/* =========================
   CREATE POST
========================= */
const createPost = catchAsync(async (req, res) => {
  const post = await Post.create({
    author: req.user.id,
    content: req.body.content || '',
    visibility: req.body.visibility || 'public',
    hashtags: req.body.hashtags || [],
    taggedUsers: req.body.taggedUsers || [],
    location: req.body.location || null,
    feeling: req.body.feeling || '',
    activity: req.body.activity || '',

    images: req.files?.map((file) => ({
      url: file.path,
      publicId: file.filename,
    })) || [],
  });

  res.status(httpStatus.CREATED).send({
    post,
  });
});



/* =========================
   GET POST BY ID
========================= */
const getPostById = catchAsync(async (req, res) => {
  const post = await Post.findById(req.params.postId)
    .populate('author', 'name username profilePicture');

  if (!post) {
    return res.status(httpStatus.NOT_FOUND).send({
      message: 'Post not found',
    });
  }

  res.send({
    post,
  });
});



/* =========================
   UPDATE POST
========================= */
const updatePost = catchAsync(async (req, res) => {
  const post = await Post.findById(req.params.postId);

  if (!post) {
    return res.status(httpStatus.NOT_FOUND).send({
      message: 'Post not found',
    });
  }

  // ownership check
  if (post.author.toString() !== req.user.id) {
    return res.status(httpStatus.FORBIDDEN).send({
      message: 'Not allowed to edit this post',
    });
  }

  post.content = req.body.content ?? post.content;
  post.visibility = req.body.visibility ?? post.visibility;
  post.hashtags = req.body.hashtags ?? post.hashtags;
  post.taggedUsers = req.body.taggedUsers ?? post.taggedUsers;
  post.location = req.body.location ?? post.location;
  post.feeling = req.body.feeling ?? post.feeling;
  post.activity = req.body.activity ?? post.activity;

  // append new images if any
  if (req.files?.length) {
    const newImages = req.files.map((file) => ({
      url: file.path,
      publicId: file.filename,
    }));

    post.images = [...post.images, ...newImages];
  }

  post.isEdited = true;
  post.editedAt = new Date();

  await post.save();

  res.send({
    post,
  });
});



/* =========================
   DELETE POST (SOFT DELETE)
========================= */
const deletePost = catchAsync(async (req, res) => {
  const post = await Post.findById(req.params.postId);

  if (!post) {
    return res.status(httpStatus.NOT_FOUND).send({
      message: 'Post not found',
    });
  }

  // ownership check
  if (post.author.toString() !== req.user.id) {
    return res.status(httpStatus.FORBIDDEN).send({
      message: 'Not allowed to delete this post',
    });
  }

  post.isDeleted = true;
  post.deletedAt = new Date();

  await post.save();

  res.status(httpStatus.NO_CONTENT).send();
});

const getFeed = catchAsync(async (req, res) => {
  const userId = req.user.id;

  const limit = parseInt(req.query.limit, 10) || 10;
  const cursor = req.query.cursor;

  const user = await User.findById(userId).select('following');

  if (!user) {
    return res.status(404).send({ message: 'User not found' });
  }

  const feedUserIds = [
    userId,
    ...(user.following || []),
  ];

  const query = {
    isDeleted: false,
    author: { $in: feedUserIds },
  };

  // 👇 THIS IS THE KEY PART
  if (cursor) {
    query._id = { $lt: cursor };
  }

  const posts = await Post.find(query)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate('author', 'name username profilePicture');

  let hasMore = false;

  if (posts.length > limit) {
    hasMore = true;
    posts.pop();
  }

  const nextCursor = posts.length
    ? posts[posts.length - 1]._id
    : null;

  res.send({
    posts,
    pagination: {
      nextCursor,
      hasMore,
    },
  });
});
const getUserPosts = catchAsync(async (req, res) => {
  const posts = await Post.find({
    author: req.params.userId,
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .populate('author', 'name username profilePicture');

  res.send({ posts });
});

const getFriendsFeed = catchAsync(async (req, res) => {
  const user = await User.findById(req.user.id).select('friends');

  if (!user || !user.friends) {
    return res.send({ posts: [] });
  }

  const posts = await Post.find({
    author: { $in: user.friends },
    isDeleted: false,
    visibility: { $in: ['public', 'friends'] },
  })
    .sort({ createdAt: -1 })
    .limit(50);

  res.send({ posts });
});
const getFollowingFeed = catchAsync(async (req, res) => {
  const user = await User.findById(req.user.id);

  const posts = await Post.find({
    author: { $in: user.following },
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('author', 'name username profilePicture');

  res.send({ posts });
});


const getExploreFeed = catchAsync(async (req, res) => {
  const posts = await Post.find({
    isDeleted: false,
    visibility: 'public',
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('author', 'name username profilePicture');

  res.send({ posts });
});

const getTrendingPosts = catchAsync(async (req, res) => {
  const posts = await Post.find({
    isDeleted: false,
    visibility: 'public',
  })
    .sort({
      viewsCount: -1,
      commentsCount: -1,
      sharesCount: -1,
      createdAt: -1,
    })
    .limit(50)
    .populate('author', 'name username profilePicture');

  res.send({ posts });
});

const getHashtagFeed = catchAsync(async (req, res) => {
  const tag = req.params.tag.toLowerCase();

  const posts = await Post.find({
    hashtags: tag,
    isDeleted: false,
    visibility: 'public',
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('author', 'name username profilePicture');

  res.send({ posts });
});

const reactToPost = catchAsync(async (req, res) => {
  const post = await Post.findById(req.params.postId);

  if (!post || post.isDeleted) {
    return res.status(404).send({ message: 'Post not found' });
  }

  post.reactions.like += 1;

  await post.save();

  res.send({ message: 'Reacted to post' });
});

const removeReaction = catchAsync(async (req, res) => {
  const post = await Post.findById(req.params.postId);

  if (!post || post.isDeleted) {
    return res.status(404).send({ message: 'Post not found' });
  }

  if (post.reactions.like > 0) {
    post.reactions.like -= 1;
  }

  await post.save();

  res.send({ message: 'Reaction removed' });
});


const addComment = catchAsync(async (req, res) => {
  const post = await Post.findById(req.params.postId);

  if (!post || post.isDeleted) {
    return res.status(404).send({ message: 'Post not found' });
  }

  const comment = await Comment.create({
    post: post._id,
    author: req.user.id,
    content: req.body.content,
  });

  post.commentsCount += 1;
  await post.save();

  res.status(201).send({ comment });
});

const getComments = catchAsync(async (req, res) => {
  const comments = await Comment.find({
    post: req.params.postId,
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .populate('author', 'name username profilePicture');

  res.send({ comments });
});


const deleteComment = catchAsync(async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);

  if (!comment) {
    return res.status(404).send({ message: 'Comment not found' });
  }

  if (comment.author.toString() !== req.user.id) {
    return res.status(403).send({ message: 'Not allowed' });
  }

  comment.isDeleted = true;
  await comment.save();

  // reduce post counter
  await Post.findByIdAndUpdate(comment.post, {
    $inc: { commentsCount: -1 },
  });

  res.status(204).send();
});

const sharePost = catchAsync(async (req, res) => {
  const originalPost = await Post.findById(req.params.postId);

  if (!originalPost || originalPost.isDeleted) {
    return res.status(404).send({ message: 'Post not found' });
  }

  const sharedPost = await Post.create({
    author: req.user.id,
    content: req.body.content || '',
    sharedPost: originalPost._id,
    visibility: 'public',
  });

  originalPost.sharesCount += 1;
  await originalPost.save();

  res.status(201).send({ post: sharedPost });
});

const savePost = catchAsync(async (req, res) => {
  const post = await Post.findById(req.params.postId);

  if (!post) {
    return res.status(404).send({ message: 'Post not found' });
  }

  await Post.findByIdAndUpdate(req.params.postId, {
    $addToSet: { savedBy: req.user.id },
  });

  res.send({ message: 'Post saved' });
});

const unsavePost = catchAsync(async (req, res) => {
  await Post.findByIdAndUpdate(req.params.postId, {
    $pull: { savedBy: req.user.id },
  });

  res.send({ message: 'Post unsaved' });
});

const reportPost = catchAsync(async (req, res) => {
  const post = await Post.findById(req.params.postId);

  if (!post || post.isDeleted) {
    return res.status(httpStatus.NOT_FOUND).send({
      message: 'Post not found',
    });
  }

  post.reportsCount += 1;

  // optional auto-flag logic
  if (post.reportsCount >= 10) {
    post.moderationStatus = 'flagged';
  }

  await post.save();

  res.send({
    message: 'Post reported',
  });
});

const hidePost = catchAsync(async (req, res) => {
  const post = await Post.findById(req.params.postId);

  if (!post || post.isDeleted) {
    return res.status(httpStatus.NOT_FOUND).send({
      message: 'Post not found',
    });
  }

  post.hiddenBy = post.hiddenBy || [];
  post.hiddenBy.push(req.user.id);

  await post.save();

  res.send({
    message: 'Post hidden from your feed',
  });
});

const adminDeletePost = catchAsync(async (req, res) => {
  const post = await Post.findById(req.params.postId);

  if (!post) {
    return res.status(httpStatus.NOT_FOUND).send({
      message: 'Post not found',
    });
  }

  // hard delete (admin override)
  await Post.deleteOne({ _id: post._id });

  res.status(httpStatus.NO_CONTENT).send();
});

const followUser = catchAsync(async (req, res) => {
  const targetUserId = req.params.userId;
  const currentUserId = req.user.id;

  if (targetUserId === currentUserId) {
    return res.status(httpStatus.BAD_REQUEST).send({
      message: "You can't follow yourself",
    });
  }

  const targetUser = await User.findById(targetUserId);
  const currentUser = await User.findById(currentUserId);

  if (!targetUser) {
    return res.status(httpStatus.NOT_FOUND).send({
      message: 'User not found',
    });
  }

  // prevent duplicate follow
  if (currentUser.following.includes(targetUserId)) {
    return res.status(httpStatus.BAD_REQUEST).send({
      message: 'Already following this user',
    });
  }

  // update both sides
  currentUser.following.push(targetUserId);
  targetUser.followers.push(currentUserId);

  await currentUser.save();
  await targetUser.save();

  res.send({
    message: 'User followed successfully',
  });
});

const unfollowUser = catchAsync(async (req, res) => {
  const targetUserId = req.params.userId;
  const currentUserId = req.user.id;

  if (targetUserId === currentUserId) {
    return res.status(httpStatus.BAD_REQUEST).send({
      message: "You can't unfollow yourself",
    });
  }

  const targetUser = await User.findById(targetUserId);
  const currentUser = await User.findById(currentUserId);

  if (!targetUser) {
    return res.status(httpStatus.NOT_FOUND).send({
      message: 'User not found',
    });
  }

  // remove from following
  currentUser.following = currentUser.following.filter(
    (id) => id.toString() !== targetUserId
  );

  // remove from followers
  targetUser.followers = targetUser.followers.filter(
    (id) => id.toString() !== currentUserId
  );

  await currentUser.save();
  await targetUser.save();

  res.send({
    message: 'User unfollowed successfully',
  });
});

const getFollowers = catchAsync(async (req, res) => {
  const user = await User.findById(req.params.userId).populate(
    'followers',
    'name username profilePicture'
  );

  if (!user) {
    return res.status(httpStatus.NOT_FOUND).send({
      message: 'User not found',
    });
  }

  res.send({
    followers: user.followers,
  });
});

const getFollowing = catchAsync(async (req, res) => {
  const user = await User.findById(req.params.userId).populate(
    'following',
    'name username profilePicture'
  );

  if (!user) {
    return res.status(httpStatus.NOT_FOUND).send({
      message: 'User not found',
    });
  }

  res.send({
    following: user.following,
  });
});

const updateProfile = catchAsync(async (req, res) => {
  const userId = req.user.id;

  const allowedFields = [
    'name',
    'username',
    'bio',
    'pronouns',
    'nickname',
    'alternateName',
    'gender',
    'interestedIn',
    'hometown',
    'currentCity',
    'nationality',
    'languages',
    'website',
    'phoneNumber',
    'skills',
    'relationshipStatus',
    'education',
    'work',
    'familyMembers',
  ];

  const updateData = {};

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      updateData[field] = req.body[field];
    }
  });

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: updateData },
    { new: true, runValidators: true }
  );

  if (!user) {
    return res.status(404).send({ message: 'User not found' });
  }

  res.send({ user });
});

const getMyProfile = catchAsync(async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, 'User not found');
  }

  res.send({ user });
});

// Get user profile by ID
const getUserById = catchAsync(async (req, res) => {
  const user = await User.findById(req.params.userId).select('-password');

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, 'User not found');
  }

  res.send({ user });
});


// Upload avatar
const updateAvatar = catchAsync(async (req, res) => {
  const userId = req.user.id;

  if (!req.file) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Avatar file is required');
  }

  // NOTE: replace this with Cloudinary URL later
  const avatarUrl = `/uploads/${req.file.filename}`;

  const user = await User.findByIdAndUpdate(
    userId,
    { profilePicture: avatarUrl },
    { new: true }
  ).select('-password');

  res.send({ user });
});

// Upload cover
const updateCover = catchAsync(async (req, res) => {
  const userId = req.user.id;

  if (!req.file) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Cover file is required');
  }

  // NOTE: replace this with Cloudinary URL later
  const coverUrl = `/uploads/${req.file.filename}`;

  const user = await User.findByIdAndUpdate(
    userId,
    { coverPicture: coverUrl },
    { new: true }
  ).select('-password');

  res.send({ user });
});


/* =========================
   SEARCH
========================= */

// Search users (username / name)
const searchUsers = catchAsync(async (req, res) => {
  const { q } = req.query;

  if (!q) {
    return res.send({ users: [] });
  }

  const users = await User.find({
    $or: [
      { name: { $regex: q, $options: 'i' } },
      { username: { $regex: q, $options: 'i' } },
    ],
  })
    .select('name username profilePicture')
    .limit(20);

  res.send({ users });
});

module.exports = {
  createUser,
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  createPost,
  getPostById,
  updatePost,
  deletePost,
  getFeed,
  getUserPosts,
  getFriendsFeed,
  getFollowingFeed,
  getExploreFeed,
  getTrendingPosts,
  getHashtagFeed,
  reactToPost,
  removeReaction,
  addComment,
  getComments,
  deleteComment,
  sharePost,
  savePost,
  unsavePost,
  reportPost,
  hidePost,
  adminDeletePost,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  updateProfile,
  getMyProfile,
  getUserById,
  updateAvatar,
  updateCover,
  searchUsers,
};

const express = require('express');
const auth = require('../../middlewares/auth');
const validate = require('../../middlewares/validate');
const userValidation = require('../../validations/user.validation');
const userController = require('../../controllers/user.controller');
const postController = require('../../controllers/user.controller')
const router = express.Router();
const multer = require('multer');
const path = require('path');

/* =========================
   MULTER CONFIG (INLINE)
========================= */

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/jpg',
    'image/webp',
    'video/mp4',
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only images and videos are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024,
  },
});
router
  .route('/')
  .post(auth('manageUsers'), validate(userValidation.createUser), userController.createUser)
  .get(auth('getUsers'), validate(userValidation.getUsers), userController.getUsers);

router
  .route('/:userId')
  .get(auth('getUsers'), validate(userValidation.getUser), userController.getUser)
  .patch(auth('manageUsers'), validate(userValidation.updateUser), userController.updateUser)
  .delete(auth('manageUsers'), validate(userValidation.deleteUser), userController.deleteUser);
  
  
/* =========================
   POST CRUD
========================= */

// Create post
router.post(
  '/create/post',
  auth(),
  upload.array('media', 10),
  postController.createPost
);

// Get single post
router.get(
  '/get/post/:postId',
  auth(),
  postController.getPostById
);

// Delete post (soft delete recommended)
router.delete(
  '/delete/post/:postId',
  auth(),
  postController.deletePost
);

// Update post
router.patch(
  '/update/post/:postId',
  auth(),
  upload.array('media', 10),
  postController.updatePost
);



/* =========================
   FEED SYSTEM
========================= */

// Main feed (home)
router.get(
  '/feed/p',
  auth(),
  postController.getFeed
);

// User profile posts
router.get(
  '/user/:userId/posts',
  auth(),
  postController.getUserPosts
);

// Friends-only feed
router.get(
  '/feed/friends',
  auth(),
  postController.getFriendsFeed
);

// Following feed (optional social hybrid)
router.get(
  '/feed/following',
  auth(),
  postController.getFollowingFeed
);

// Explore / discovery feed
router.get(
  '/explore',
  auth(),
  postController.getExploreFeed
);

// Trending posts
router.get(
  '/trending',
  auth(),
  postController.getTrendingPosts
);

// Hashtag feed
router.get(
  '/hashtag/:tag',
  auth(),
  postController.getHashtagFeed
);



/* =========================
   INTERACTIONS
========================= */

// React to post
router.post(
  '/:postId/react',
  auth(),
  postController.reactToPost
);

// Remove reaction
router.delete(
  '/:postId/react',
  auth(),
  postController.removeReaction
);

// Comment on post
router.post(
  '/:postId/comment',
  auth(),
  postController.addComment
);

// Get comments
router.get(
  '/:postId/comments',
  auth(),
  postController.getComments
);

// Delete comment
router.delete(
  '/comment/:commentId',
  auth(),
  postController.deleteComment
);

// Share post
router.post(
  '/:postId/share',
  auth(),
  postController.sharePost
);

// Save post
router.post(
  '/:postId/save',
  auth(),
  postController.savePost
);

// Unsave post
router.delete(
  '/:postId/save',
  auth(),
  postController.unsavePost
);



/* =========================
   MODERATION
========================= */

// Report post
router.post(
  '/:postId/report',
  auth(),
  postController.reportPost
);

// Hide post (user-side)
router.post(
  '/:postId/hide',
  auth(),
  postController.hidePost
);

// Admin delete post
router.delete(
  '/admin/:postId',
  auth('managePosts'),
  postController.adminDeletePost
);

  router.post(
  '/:userId/follow',
  auth(),
  userController.followUser
);

router.delete(
  '/:userId/unfollow',
  auth(),
  userController.unfollowUser
);

router.get(
  '/:userId/followers',
  auth(),
  userController.getFollowers
);

router.get(
  '/:userId/following',
  auth(),
  userController.getFollowing
);

router.patch(
  '/me/update',
  auth(),
  userController.updateProfile
);

router.get(
  '/profile/me',
  auth(),
  userController.getMyProfile
);


/* =========================
   PROFILE
========================= */


// Get user profile by id
router.get(
  '/profile/:userId',
  auth(),
  userController.getUserById
);






/* =========================
   MEDIA (AVATAR / COVER)
========================= */


// Update avatar
router.post(
  '/media/avatar',
  auth(),
  upload.single('avatar'),
  userController.updateAvatar
);

// Update cover
router.post(
  '/media/cover',
  auth(),
  upload.single('cover'),
  userController.updateCover
);


/* =========================
   SEARCH
========================= */

// Search users
router.get(
  '/search/users',
  auth(),
  userController.searchUsers
);





{/*
router.post(
  '/:userId/follow-request',
  auth(),
  userController.sendFollowRequest
);

router.post(
  '/:userId/accept-follow',
  auth(),
  userController.acceptFollowRequest
);
  */}

module.exports = router;

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User management and retrieval
 */

/**
 * @swagger
 * /users:
 *   post:
 *     summary: Create a user
 *     description: Only admins can create other users.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *               - role
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *                 description: must be unique
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 description: At least one number and one letter
 *               role:
 *                  type: string
 *                  enum: [user, admin]
 *             example:
 *               name: fake name
 *               email: fake@example.com
 *               password: password1
 *               role: user
 *     responses:
 *       "201":
 *         description: Created
 *         content:
 *           application/json:
 *             schema:
 *                $ref: '#/components/schemas/User'
 *       "400":
 *         $ref: '#/components/responses/DuplicateEmail'
 *       "401":
 *         $ref: '#/components/responses/Unauthorized'
 *       "403":
 *         $ref: '#/components/responses/Forbidden'
 *
 *   get:
 *     summary: Get all users
 *     description: Only admins can retrieve all users.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: name
 *         schema:
 *           type: string
 *         description: User name
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *         description: User role
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *         description: sort by query in the form of field:desc/asc (ex. name:asc)
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *         default: 10
 *         description: Maximum number of users
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *     responses:
 *       "200":
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 results:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/User'
 *                 page:
 *                   type: integer
 *                   example: 1
 *                 limit:
 *                   type: integer
 *                   example: 10
 *                 totalPages:
 *                   type: integer
 *                   example: 1
 *                 totalResults:
 *                   type: integer
 *                   example: 1
 *       "401":
 *         $ref: '#/components/responses/Unauthorized'
 *       "403":
 *         $ref: '#/components/responses/Forbidden'
 */

/**
 * @swagger
 * /users/{id}:
 *   get:
 *     summary: Get a user
 *     description: Logged in users can fetch only their own user information. Only admins can fetch other users.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User id
 *     responses:
 *       "200":
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *                $ref: '#/components/schemas/User'
 *       "401":
 *         $ref: '#/components/responses/Unauthorized'
 *       "403":
 *         $ref: '#/components/responses/Forbidden'
 *       "404":
 *         $ref: '#/components/responses/NotFound'
 *
 *   patch:
 *     summary: Update a user
 *     description: Logged in users can only update their own information. Only admins can update other users.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *                 description: must be unique
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 description: At least one number and one letter
 *             example:
 *               name: fake name
 *               email: fake@example.com
 *               password: password1
 *     responses:
 *       "200":
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *                $ref: '#/components/schemas/User'
 *       "400":
 *         $ref: '#/components/responses/DuplicateEmail'
 *       "401":
 *         $ref: '#/components/responses/Unauthorized'
 *       "403":
 *         $ref: '#/components/responses/Forbidden'
 *       "404":
 *         $ref: '#/components/responses/NotFound'
 *
 *   delete:
 *     summary: Delete a user
 *     description: Logged in users can delete only themselves. Only admins can delete other users.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User id
 *     responses:
 *       "200":
 *         description: No content
 *       "401":
 *         $ref: '#/components/responses/Unauthorized'
 *       "403":
 *         $ref: '#/components/responses/Forbidden'
 *       "404":
 *         $ref: '#/components/responses/NotFound'
 */

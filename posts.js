// routes/posts.js

'use strict';

const router = require('express').Router();
const {
  getAllPosts, getPostById, createPost,
  updatePost, deletePost, getStats,
} = require('../controllers/postsController');

router.get('/stats',  getStats);      // GET  /api/posts/stats
router.get('/',       getAllPosts);   // GET  /api/posts
router.get('/:id',    getPostById);  // GET  /api/posts/:id
router.post('/',      createPost);   // POST /api/posts
router.put('/:id',    updatePost);   // PUT  /api/posts/:id
router.delete('/:id', deletePost);   // DELETE /api/posts/:id

module.exports = router;

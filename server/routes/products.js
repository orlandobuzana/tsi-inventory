const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  exportCSV,
} = require('../controllers/productController');

// Multer config – stores uploaded images in server/uploads/
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});
const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp/;
  const ext = allowed.test(path.extname(file.originalname).toLowerCase());
  const mime = allowed.test(file.mimetype);
  cb(null, ext && mime);
};
const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
const uploadFields = upload.fields([
  { name: 'productImage', maxCount: 1 },
  { name: 'locationImage', maxCount: 1 },
]);

// CSV export (must come before /:id to avoid conflict)
router.get('/export/csv', exportCSV);

router.route('/').get(getProducts).post(uploadFields, createProduct);
router.route('/:id').get(getProduct).put(uploadFields, updateProduct).delete(deleteProduct);

module.exports = router;

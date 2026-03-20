const Product = require('../models/Product');
const { createObjectCsvStringifier } = require('csv-writer');

// GET /api/products
// Supports query params: search, category, stockStatus, page, limit
exports.getProducts = async (req, res) => {
  try {
    const {
      search = '',
      category = '',
      stockStatus = '',
      page = 1,
      limit = 50,
    } = req.query;

    const filter = { isActive: true };

    // Full-text search across name, sku, supplier
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { supplier: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    if (category) filter.category = category;

    // Stock status filtering via computed ranges
    if (stockStatus === 'out_of_stock') {
      filter.quantity = 0;
    } else if (stockStatus === 'low_stock') {
      filter.$expr = {
        $and: [
          { $gt: ['$quantity', 0] },
          { $lte: ['$quantity', '$lowStockThreshold'] },
        ],
      };
    } else if (stockStatus === 'in_stock') {
      filter.$expr = { $gt: ['$quantity', '$lowStockThreshold'] };
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [products, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Product.countDocuments(filter),
    ]);

    // Aggregate stats
    const allProducts = await Product.find({ isActive: true });
    const stats = {
      totalProducts: allProducts.length,
      totalValue: allProducts.reduce((s, p) => s + p.price * p.quantity, 0),
      lowStockCount: allProducts.filter(
        (p) => p.quantity > 0 && p.quantity <= p.lowStockThreshold
      ).length,
      outOfStockCount: allProducts.filter((p) => p.quantity === 0).length,
      categories: [...new Set(allProducts.map((p) => p.category))].sort(),
    };

    res.json({
      success: true,
      data: products,
      pagination: { total, page: Number(page), limit: Number(limit) },
      stats,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/products/:id
exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, data: product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/products
exports.createProduct = async (req, res) => {
  try {
    // If images were uploaded via multer, attach paths
    if (req.files?.productImage) {
      req.body.productImage = `/uploads/${req.files.productImage[0].filename}`;
    }
    if (req.files?.locationImage) {
      req.body.locationImage = `/uploads/${req.files.locationImage[0].filename}`;
    }

    const product = await Product.create(req.body);
    res.status(201).json({ success: true, data: product });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'SKU already exists' });
    }
    res.status(400).json({ success: false, message: err.message });
  }
};

// PUT /api/products/:id
exports.updateProduct = async (req, res) => {
  try {
    if (req.files?.productImage) {
      req.body.productImage = `/uploads/${req.files.productImage[0].filename}`;
    }
    if (req.files?.locationImage) {
      req.body.locationImage = `/uploads/${req.files.locationImage[0].filename}`;
    }

    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, data: product });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// DELETE /api/products/:id  (soft delete)
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/products/export/csv
exports.exportCSV = async (req, res) => {
  try {
    const products = await Product.find({ isActive: true }).sort({ category: 1, name: 1 });

    const csvStringifier = createObjectCsvStringifier({
      header: [
        { id: 'name', title: 'Product Name' },
        { id: 'sku', title: 'SKU' },
        { id: 'category', title: 'Category' },
        { id: 'supplier', title: 'Supplier' },
        { id: 'price', title: 'Price ($)' },
        { id: 'quantity', title: 'Quantity' },
        { id: 'lowStockThreshold', title: 'Low Stock Threshold' },
        { id: 'stockStatus', title: 'Stock Status' },
        { id: 'expiryDate', title: 'Expiry Date' },
        { id: 'batchNumber', title: 'Batch Number' },
        { id: 'serialNumber', title: 'Serial Number' },
        { id: 'storageLocation', title: 'Storage Location' },
        { id: 'description', title: 'Description' },
      ],
    });

    const records = products.map((p) => ({
      ...p.toObject(),
      expiryDate: p.expiryDate ? p.expiryDate.toISOString().split('T')[0] : '',
      stockStatus: p.stockStatus,
    }));

    const csv =
      csvStringifier.getHeaderString() + csvStringifier.stringifyRecords(records);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="TSI_Inventory_${new Date().toISOString().split('T')[0]}.csv"`
    );
    res.send(csv);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

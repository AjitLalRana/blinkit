import express from 'express';
const router = express.Router();
import upload from '../middleware/multer.middleware.js';
import authMiddleware from '../middleware/auth.middleware.js';
import { adminMiddleware } from '../middleware/security.middleware.js';
import {
    createCategoryAdmin,
    createSubCategoryAdmin,
    deleteCategoryAdmin,
    deleteSubCategoryAdmin,
    getAdminOverview,
    getAllOrdersAdmin,
    getAllProductsAdmin,
    getAllUsersAdmin,
    getCategoriesAdmin,
    getSubCategoriesAdmin,
    updateCategoryAdmin,
    updateOrderStatusAdmin,
    updateSubCategoryAdmin,
    updateUserStatusAdmin,
} from '../controllers/admin.controller.js';

router.use(authMiddleware, adminMiddleware);

// Overview Analytics
router.get('/overview', getAdminOverview);

// Order Processing
router.get('/orders', getAllOrdersAdmin);
router.patch('/orders/:orderId/status', updateOrderStatusAdmin);

// Admin Products
router.get('/products', getAllProductsAdmin);

// Categories
router.get('/categories', getCategoriesAdmin);
router.post('/add-category', upload.single('image'), createCategoryAdmin);
router.patch('/categories/:id', upload.single('image'), updateCategoryAdmin);
router.delete('/categories/:id', deleteCategoryAdmin);

// Sub-Categories
router.get('/sub-categories', getSubCategoriesAdmin);
router.post('/add-sub-category', upload.single('image'), createSubCategoryAdmin);
router.patch('/sub-categories/:id', upload.single('image'), updateSubCategoryAdmin);
router.delete('/sub-categories/:id', deleteSubCategoryAdmin);

// Users / Customers
router.get('/users', getAllUsersAdmin);
router.patch('/users/:id', updateUserStatusAdmin);

export default router;
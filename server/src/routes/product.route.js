import { Router } from 'express';
import {
    createProduct,
    getAllProducts,
    getProductDetails,
    similarProducts,
    updateProduct,
    deleteProduct
} from '../controllers/product.controller.js';
import authMiddleware from '../middleware/auth.middleware.js';
import { adminMiddleware } from '../middleware/security.middleware.js';
import upload from '../middleware/multer.middleware.js';

const router = Router();

// --- Public Routes ---
router.get('/get-products', getAllProducts);
router.get('/details/:id', getProductDetails);
router.get('/similar/:id', similarProducts);

// --- Admin Protected Routes ---
router.post('/create', authMiddleware, adminMiddleware, upload.array('productImages', 5), createProduct);
router.patch('/update/:id', authMiddleware, adminMiddleware, upload.array('productImages', 5), updateProduct);
router.delete('/delete/:id', authMiddleware, adminMiddleware, deleteProduct);

export default router;
import express from 'express';
const router = express.Router();
import upload from '../middleware/multer.middleware.js';
import { addCategory, addSubCategory } from '../controllers/product.controller.js';


// Add Category
router.post(
    "/add-category",
    upload.single("image"),
    addCategory
);

export default router;
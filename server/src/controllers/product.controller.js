import ProductModel from '../models/product.model.js';
import { uploadProductImagesToCloudinary, uploadAvatarToCloudinary } from '../utils/uploadToCloudinary.js';

import categoryModel from '../models/category.model.js';
import subCategoryModel from '../models/subCategory.model.js';

const addCategory = async (req, res) => {
    try {
        
        const { name } = req.body;
        const  image  = req.file;
        if(!name || !image){
            return res.status(400).json({ message: 'Name and image are required', error: true });
        }
        const uploadedImage = await uploadAvatarToCloudinary(image?.buffer);
        
        console.log(uploadedImage);
        const newCategory = new categoryModel({
            name : name,
            public_id : uploadedImage?.public_id,
            image : uploadedImage?.url
        })
        await newCategory.save();
        res.status(201).json({ message: 'Category added successfully', success: true, data: newCategory });
    }
    catch (error) {
        console.log(error);
        res.status(500).json({ message: 'Error adding category', error: true, error });
    }
}
const addSubCategory = async (req, res) => {
    try {

    }
    catch (error) {
        res.status(500).json({ message: 'Error adding sub-category', error: true, error });
    }
}

const createProduct = async (req, res) => {
    try {
        const {
            name, description, price,
            unit, stock, discount, more_details, publish,
            category, subCategory
        } = req.body;

        if (!name || !description || price === undefined || price === '') {
            return res.status(400).json({ message: "Missing required fields", error: true });
        }

        const files = req.files;
        let imageUrls = [];
        if (files && files.length > 0) {
            const uploadedImages = await uploadProductImagesToCloudinary(files);
            imageUrls = uploadedImages.map(img => img.secure_url || img.url || img);
        } else if (req.body.imageUrls) {
            const parsedUrls = typeof req.body.imageUrls === 'string'
                ? JSON.parse(req.body.imageUrls)
                : req.body.imageUrls;
            if (Array.isArray(parsedUrls)) imageUrls = parsedUrls.filter(Boolean);
        }

        if (imageUrls.length === 0) {
            return res.status(400).json({ message: "At least one image is required", error: true });
        }

        const parseIdList = (val) => {
            if (!val) return [];
            if (Array.isArray(val)) return val.filter(Boolean);
            try {
                const parsed = JSON.parse(val);
                return Array.isArray(parsed) ? parsed.filter(Boolean) : [val];
            } catch {
                return [val];
            }
        };

        const newProduct = new ProductModel({
            name: String(name).trim(),
            description: String(description).trim(),
            price: Number(price),
            image: imageUrls,
            category: parseIdList(category),
            subCategory: parseIdList(subCategory),
            unit: unit || "Piece",
            stock: stock !== undefined && stock !== '' ? Number(stock) : 0,
            discount: discount !== undefined && discount !== '' ? Number(discount) : 0,
            more_details: more_details
                ? (typeof more_details === 'string' ? JSON.parse(more_details) : more_details)
                : {},
            publish: publish === undefined ? true : String(publish) === 'true' || publish === true
        });

        const savedProduct = await newProduct.save();
        const populated = await savedProduct.populate("category subCategory");

        return res.status(201).json({
            message: "Product created successfully",
            data: populated,
            success: true
        });
    } catch (error) {
        return res.status(500).json({ message: error.message, error: true });
    }
};

const getAllProducts = async (req, res) => {
    try {
        const { category, subCategory, search, limit = 50, page = 1 } = req.query;
        const skip = (Number(page) - 1) * Number(limit);

        let query = { publish: true };
        if (category) query.category = category;
        if (subCategory) query.subCategory = subCategory;
        if (search && String(search).trim()) {
            const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(escaped, 'i');
            query.$or = [{ name: regex }, { description: regex }];
        }

        const products = await ProductModel.find(query)
            .sort({ createdAt: -1 })
            .limit(Number(limit))
            .skip(skip)
            .populate("category subCategory");

        return res.status(200).json({
            success: true,
            data: products,
            total: await ProductModel.countDocuments(query)
        });
    } catch (error) {
        return res.status(500).json({ message: error.message, error: true });
    }
};

const getProductDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const product = await ProductModel.findById(id).populate("category subCategory");

        if (!product) {
            return res.status(404).json({ message: "Product not found", error: true });
        }

        return res.status(200).json({ success: true, data: product });
    } catch (error) {
        return res.status(500).json({ message: "Invalid ID or server error", error: true });
    }
};

const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const allowed = [
            "name",
            "description",
            "price",
            "unit",
            "stock",
            "discount",
            "publish",
            "category",
            "subCategory",
            "more_details",
        ];
        const updateData = {};
        for (const key of allowed) {
            if (req.body?.[key] !== undefined) {
                updateData[key] = req.body[key];
            }
        }
        if (updateData.price !== undefined) updateData.price = Number(updateData.price);
        if (updateData.stock !== undefined) updateData.stock = Number(updateData.stock);
        if (updateData.discount !== undefined) updateData.discount = Number(updateData.discount);

        const updatedProduct = await ProductModel.findByIdAndUpdate(
            id,
            { $set: updateData },
            { new: true }
        ).populate("category subCategory");

        if (!updatedProduct) {
            return res.status(404).json({ message: "Product not found", error: true });
        }

        return res.status(200).json({
            message: "Product updated",
            success: true,
            data: updatedProduct
        });
    } catch (error) {
        return res.status(500).json({ message: error.message, error: true });
    }
};

const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        await ProductModel.findByIdAndDelete(id);

        return res.status(200).json({
            message: "Product deleted successfully",
            success: true
        });
    } catch (error) {
        return res.status(500).json({ message: error.message, error: true });
    }
};

const similarProducts = async (req, res) => {
    try {
        const id = req.params.id || req.body.id;
        const product = await ProductModel.findById(id);
        if (!product) {
            return res.status(404).json({
                message: "Product not found",
                error: true
            });
        }

        const matchConditions = [];
        if (product.subCategory?.length) {
            matchConditions.push({ subCategory: { $in: product.subCategory } });
        }
        if (product.category?.length) {
            matchConditions.push({ category: { $in: product.category } });
        }

        const query = {
            _id: { $ne: id },
            publish: true,
            ...(matchConditions.length ? { $or: matchConditions } : {}),
        };

        let related = await ProductModel.find(query)
            .populate("category subCategory")
            .limit(10);

        if (related.length === 0 && matchConditions.length > 0) {
            related = await ProductModel.find({
                _id: { $ne: id },
                publish: true,
            })
                .sort({ createdAt: -1 })
                .populate("category subCategory")
                .limit(10);
        }

        return res.status(200).json({
            message: "Similar products fetched successfully",
            success: true,
            data: related
        });
    }
    catch (error) {
        return res.status(500).json({
            message: error.message,
            error: true
        });
    }
}




export {
    createProduct,
    getAllProducts,
    getProductDetails,
    updateProduct,
    deleteProduct,
    similarProducts,
    addCategory,
    addSubCategory
};
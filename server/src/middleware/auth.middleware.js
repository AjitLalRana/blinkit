import jwt from 'jsonwebtoken';
import UserModel from '../models/user.model.js';

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers?.authorization || req.headers?.Authorization;
        const bearerToken =
            typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
                ? authHeader.split(' ')[1]
                : null;
        const accessToken = req.cookies?.accessToken || bearerToken;

        if (!accessToken) {
            return res.status(401).json({
                message: "Unauthorized",
                error: true,
                success: false
            });
        }

        const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);
        const user = await UserModel.findById(decoded.id).select('_id status role');

        if (!user) {
            return res.status(401).json({
                message: "Unauthorized",
                error: true,
                success: false
            });
        }

        if (user.status !== "Active") {
            return res.status(403).json({
                message: `User account is ${user.status}`,
                error: true,
                success: false
            });
        }

        req.userId = user._id;
        req.userRole = user.role;
        next();
    } catch {
        return res.status(401).json({
            message: "Invalid or expired token",
            error: true,
            success: false
        });
    }
};

export default authMiddleware;
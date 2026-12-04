import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import helmet from 'helmet';
import userRoutes from './routes/user.route.js';
import productRoutes from './routes/product.route.js';
import adminRoutes from './routes/admin.routes.js';
import accountRoutes from './routes/account.route.js';
import paymentRoutes from './routes/payment.route.js';
import { createRateLimiter, sanitizeRequest } from './middleware/security.middleware.js';

const app = express();

const allowedOrigins = [
    process.env.FRONTEND_URL,
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error('CORS policy blocked this origin'));
    },
    credentials: true
}));

app.use(helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: false,
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use(sanitizeRequest);
app.use(morgan('dev'));

app.use('/api', createRateLimiter({ windowMs: 60 * 1000, max: 180 }));

app.use('/api/user', userRoutes);
app.use('/api/product', productRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/account', accountRoutes);
app.use('/api', paymentRoutes);

export default app;


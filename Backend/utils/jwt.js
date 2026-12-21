import jwt from 'jsonwebtoken';

const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET environment variable is not configured');
    }
    return secret;
};

export const generateToken = (user) => {
    const userId = user._id || user.id;
    return jwt.sign(
        {
            id: userId,
            email: user.email,
            fullname: user.fullname,
            role: user.role || 'user',
        },
        getJwtSecret(),
        { expiresIn: '24h' }
    );
};

export const verifyToken = (token) => {
    return jwt.verify(token, getJwtSecret());
};

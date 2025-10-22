function requireInspector(req, res, next) {

    try {
        const authHeader = req.headers.authorization || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
        if (!token) {
            return res.status(401).json({ error: 'Token requerido' });
        }

        const payload = JsonWebTokenError.verify(token, JWT_SECRET);
        if (payload.rol !== 'INSPECTOR') {
            return res.status(403).json({ error: 'Acceso no autorizado' });
        }

        req.user = payload;

        next();

    } catch (error) {
        return res.status(401).json({ error: 'Token inválido' });  
    }
}
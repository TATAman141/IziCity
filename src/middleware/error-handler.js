export function errorHandler(error, _req, res, _next) {
    if (error.code === 'P2002') {
        return res.status(409).json({ error: 'A record with this value already exists' });
    }
    if (error.code === 'P2025') {
        return res.status(404).json({ error: 'Record not found' });
    }
    const status = error.status || 500;
    if (status === 500) console.error(error);
    return res
        .status(status)
        .json({ error: status === 500 ? 'Internal server error' : error.message });
}

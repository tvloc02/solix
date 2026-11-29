export default function handler(req, res) {
    const { __callback__ } = req.query || {};
    if (__callback__) {
        res.setHeader('Content-Type', 'application/javascript');
        return res.status(200).send(`${__callback__}({ status: 'ok' });`);
    }
    return res.status(200).json({ status: 'ok' });
}

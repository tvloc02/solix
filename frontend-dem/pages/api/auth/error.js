export default function handler(req, res) {
    const error = req.query.error || 'OAuthCallback';
    return res.redirect(302, `/login?error=${encodeURIComponent(error)}`);
}

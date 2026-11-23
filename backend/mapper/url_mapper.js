exports.toPublicUrl = (url, baseUrl) => ({
    code: url.shortCode,
    customAlias: url.customAlias,
    shortUrl: `${baseUrl}/${url.customAlias ?? url.shortCode}`,
    longUrl: url.longUrl,
    isActive: url.isActive,
    expiresAt: url.expiresAt,
    createdAt: url.createdAt,
    clickCount: url._count.clicks,
});
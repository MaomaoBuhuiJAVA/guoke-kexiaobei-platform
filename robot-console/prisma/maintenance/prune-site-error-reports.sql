-- Only anonymous fault reports expire here; user suggestions are not touched.
DELETE FROM "SiteErrorReport" WHERE "createdAt" < CURRENT_TIMESTAMP - INTERVAL '30 days';

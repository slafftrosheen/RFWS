<?php
declare(strict_types=1);

// Read-only Git previews use the committed public content. Hosted sessions,
// write endpoints and the live database belong to the separate production package.
ini_set('display_errors', '0');
header('X-Robots-Tag: noindex, nofollow');
if (getenv('VERCEL_ENV') === 'production') {
    http_response_code(503);
    exit('Use the RFWS production package.');
}
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
if (!in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET', 'HEAD'], true)) {
    header('Allow: GET, HEAD');
    http_response_code(405);
    exit('This preview is read-only.');
}
if (preg_match('#^/+(?:[a-z]{2}/+)?(?:admin|portal|api|data|app|tools|deploy|site|source|supabase)(?:/|$)|(?:^|/)\.|[\\\\:\x00-\x1f]#i', $path)) {
    http_response_code(404);
    exit('Not found');
}
$_COOKIE = [];
putenv('RF_NO_MAIL=1');
if ($host = getenv('VERCEL_URL')) putenv('RF_SITE_URL=https://' . $host);
require dirname(__DIR__) . '/site/index.php';

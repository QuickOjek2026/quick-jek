<?php

// Prevent Symfony/Laravel from stripping "/api" prefix when routed through Vercel's /api/index.php
$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['PHP_SELF'] = '/index.php';

// Trim any stray UTF-8 BOM or CR/LF characters from DB env vars
foreach (['DB_CONNECTION', 'DB_HOST', 'DB_PORT', 'DB_DATABASE', 'DB_USERNAME', 'DB_PASSWORD', 'DB_SSLMODE'] as $k) {
    $v = getenv($k);
    if ($v !== false) {
        $clean = trim(ltrim($v, "\xEF\xBB\xBF"));
        putenv($k . '=' . $clean);
        $_ENV[$k] = $clean;
        $_SERVER[$k] = $clean;
    }
}

// Ensure writable SQLite database in /tmp on Vercel Serverless when using sqlite
if ((getenv('DB_CONNECTION') ?: 'sqlite') === 'sqlite') {
    $tmpDb = '/tmp/database.sqlite';
    $seedDb = __DIR__ . '/../database/database.sqlite';
    if (!file_exists($tmpDb) && file_exists($seedDb)) {
        copy($seedDb, $tmpDb);
    }
    putenv('DB_DATABASE=' . $tmpDb);
    $_ENV['DB_DATABASE'] = $tmpDb;
    $_SERVER['DB_DATABASE'] = $tmpDb;
}

require __DIR__ . '/../public/index.php';

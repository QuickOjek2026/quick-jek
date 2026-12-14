<?php

// Prevent Symfony/Laravel from stripping "/api" prefix when routed through Vercel's /api/index.php
$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['PHP_SELF'] = '/index.php';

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

<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

$DB_HOST = '127.0.0.1';
$DB_USER = 'root';
$DB_PASS = '';
$DB_PORT = '8080';
$DB_NAME = 'roombook';

$mysqli = new mysqli($DB_HOST, $DB_USER, $DB_PASS, $DB_NAME, $DB_PORT);

if ($mysqli->connect_errno) {
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'error' => 'Erreur connexion',
        'errno' => $mysqli->connect_errno,
        'message' => $mysqli->connect_error,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// On ferme immédiatement: cet endpoint sert uniquement à vérifier la connexion.
$mysqli->close();

echo json_encode(['ok' => true, 'message' => 'Connexion réussie'], JSON_UNESCAPED_UNICODE);


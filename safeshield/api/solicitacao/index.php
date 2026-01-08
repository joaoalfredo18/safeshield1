<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

require_once __DIR__ . "/../../classes/solicitacao.php";

$solicitacao = new Solicitacao();
$method = $_SERVER['REQUEST_METHOD'];

// Captura o ID da URL de forma simples: pega o último número da URL
$uri = $_SERVER['REQUEST_URI'];
$parts = explode('/', rtrim($uri, '/'));
$id = null;
foreach($parts as $part) {
    if(is_numeric($part)) {
        $id = $part;
    }
}

try {
    if ($method === 'OPTIONS') exit;

    switch ($method) {
        case 'GET':
            $result = $id ? $solicitacao->buscarSolicitacaoPorId($id) : $solicitacao->listarSolicitacao();
            echo json_encode(["error" => false, "data" => $result]);
            break;

        case 'POST':
            $data = json_decode(file_get_contents("php://input"), true);
            $result = $solicitacao->inserirSolicitacao($data);
            echo json_encode(["error" => false, "id" => $result]);
            break;

        case 'PUT':
            if (!$id) {
                http_response_code(400);
                echo json_encode(["error" => true, "message" => "ID não encontrado na URL"]);
                exit;
            }
            $data = json_decode(file_get_contents("php://input"), true);
            $success = $solicitacao->atualizarStatusSolicitacao($id, $data);
            echo json_encode(["error" => false, "success" => $success]);
            break;

        case 'DELETE':
            $success = $solicitacao->deletarSolicitacao($id);
            echo json_encode(["error" => false, "success" => $success]);
            break;
    }
} catch (Exception $e) {
    http_response_code(500);
    // Isso vai mostrar o erro real no Console do Navegador (F12 -> Network -> Response)
    echo json_encode(["error" => true, "message" => $e->getMessage()]);
}
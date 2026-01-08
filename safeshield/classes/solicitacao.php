<?php
require_once __DIR__ . "/../conexao.php";

class Solicitacao {
    private $pdo;

    public function __construct() {
        $this->pdo = Conexao::getInstance();
    }
    
    public function listarSolicitacao() {
        $stmt = $this->pdo->query("SELECT * FROM SOLICITACAO ORDER BY id_solicitacao DESC");
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function buscarSolicitacaoPorId($id) {
        $stmt = $this->pdo->prepare("SELECT * FROM SOLICITACAO WHERE id_solicitacao = ?");
        $stmt->execute([$id]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function inserirSolicitacao($dados) {
        $sql = "INSERT INTO SOLICITACAO (cod_funcionario_pedido, cod_epi_solicitado, data_solicitacao, status_solicitacao) 
                VALUES (?, ?, ?, 'Pendente')";
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute([
            $dados['cod_funcionario_pedido'],
            $dados['cod_epi_solicitado'],
            $dados['data_solicitacao']
        ]);
        return $this->pdo->lastInsertId();
    }

  public function atualizarStatusSolicitacao($id, $dados) {
    try {
        $camposPermitidos = [
            'status_solicitacao', 
            'cod_funcionario_aprovacao', 
            'cod_funcionario_entrega', 
            'motivo_recusa', 
            'data_entrega', 
            'data_validade_epi'
        ];
        
        $sets = [];
        $params = [':id' => $id];

        foreach ($dados as $chave => $valor) {
            if (in_array($chave, $camposPermitidos)) {
                $sets[] = "$chave = :$chave";
                $params[":$chave"] = $valor;
            }
        }

        if (empty($sets)) return false;

        $sql = "UPDATE SOLICITACAO SET " . implode(', ', $sets) . " WHERE id_solicitacao = :id";
        
        $stmt = $this->pdo->prepare($sql);
        return $stmt->execute($params);
    } catch (PDOException $e) {
        // Se der erro 500, o log do servidor mostrará esta mensagem
        error_log("Erro SQL SafeShield: " . $e->getMessage());
        throw new Exception("Erro ao atualizar banco: " . $e->getMessage());
    }
}
    public function deletarSolicitacao($id) {
        $stmt = $this->pdo->prepare("DELETE FROM SOLICITACAO WHERE id_solicitacao = ?");
        return $stmt->execute([$id]);
    }
}
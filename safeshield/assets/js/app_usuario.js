const API_BASE = 'http://localhost/SAFESHIELD/api';

// Variável para guardar o ID do usuário que estamos "fingindo" ser
let usuarioAtualId = null; 

document.addEventListener('DOMContentLoaded', () => {
    carregarUsuariosNoSelect();
    carregarOpcoesEPI();

    // Evento de troca de usuário
    document.getElementById('select-usuario-atual').addEventListener('change', (e) => {
        usuarioAtualId = e.target.value;
        if(usuarioAtualId) {
            carregarDadosUsuario();
            document.getElementById('painel-conteudo').style.display = 'block';
        } else {
            document.getElementById('painel-conteudo').style.display = 'none';
        }
    });

    // Evento do Formulário de Pedido
    document.getElementById('form-pedir-epi').addEventListener('submit', realizarPedido);

    // Abas
    setupAbas();
});

async function carregarUsuariosNoSelect() {
    const res = await fetch(`${API_BASE}/funcionario/`);
    const json = await res.json();
    const select = document.getElementById('select-usuario-atual');
    
    json.data.forEach(f => {
        const opt = document.createElement('option');
        opt.value = f.id_funcionario;
        opt.innerText = f.nome;
        select.appendChild(opt);
    });
}

async function carregarOpcoesEPI() {
    const res = await fetch(`${API_BASE}/epi/`);
    const json = await res.json();
    const select = document.getElementById('select-epi');
    
    json.data.forEach(e => {
        const opt = document.createElement('option');
        opt.value = e.cod_epi;
        opt.innerText = `${e.nome} (CA: ${e.ca})`;
        select.appendChild(opt);
    });
}

// --- CARREGAR DADOS DO USUÁRIO SELECIONADO ---
async function carregarDadosUsuario() {
    // 1. Pega solicitações
    const res = await fetch(`${API_BASE}/solicitacao/`);
    const json = await res.json();
    const todasSolicitacoes = json.data || [];

    // 2. Filtra SÓ as desse usuário
    const minhasSolicitacoes = todasSolicitacoes.filter(s => s.cod_funcionario_pedido == usuarioAtualId);

    // 3. Atualiza KPI
    document.getElementById('kpi-total').innerText = minhasSolicitacoes.length;
    
    // Filtra devolvidos
    const devolvidos = minhasSolicitacoes.filter(s => s.status_devolucao === 'Devolvido').length;
    document.getElementById('kpi-devolvidos').innerText = devolvidos;

    // 4. Renderiza a lista de "Meus EPIs" (Para devolver)
    renderizarMeusEpis(minhasSolicitacoes);
}

// --- LISTA DE EPIs COM O USUÁRIO ---
async function renderizarMeusEpis(lista) {
    // Busca nomes dos EPIs para exibir bonito
    const resEpi = await fetch(`${API_BASE}/epi/`);
    const listaEpis = (await resEpi.json()).data;
    const mapaEpi = {};
    listaEpis.forEach(e => mapaEpi[e.cod_epi] = e);

    const container = document.getElementById('lista-meus-epis');
    container.innerHTML = '';

    // Filtra apenas o que foi ENTREGUE e ainda NÃO foi devolvido
    const emPosse = lista.filter(s => s.status_solicitacao === 'Entregue' && s.status_devolucao !== 'Devolvido');

    if(emPosse.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#999; margin-top:20px;">Você não possui EPIs pendentes de devolução.</p>';
        return;
    }

    emPosse.forEach(sol => {
        const epi = mapaEpi[sol.cod_epi_solicitado] || { nome: 'EPI Desconhecido' };
        
        const div = document.createElement('div');
        div.className = 'card-simples';
        div.innerHTML = `
            <div style="display:flex; align-items:center; gap:15px;">
                <div class="icone-epi"><i class="fa-solid fa-helmet-safety"></i></div>
                <div>
                    <strong>${epi.nome}</strong>
                    <div style="font-size:12px; color:#666;">Entregue em: ${formatarData(sol.data_entrega)}</div>
                </div>
            </div>
            <button class="btn-devolver" onclick="devolverEpi(${sol.id_solicitacao})">
                Devolver
            </button>
        `;
        container.appendChild(div);
    });
}

// --- AÇÕES ---

async function realizarPedido(e) {
    e.preventDefault();
    if(!usuarioAtualId) return alert("Selecione um usuário no topo!");

    const dados = {
        cod_funcionario_pedido: usuarioAtualId,
        cod_epi_solicitado: document.getElementById('select-epi').value,
        descricao_pedido: document.getElementById('motivo-pedido').value,
        data_solicitacao: new Date().toISOString().split('T')[0],
        status_solicitacao: 'Pendente'
    };

    try {
        const res = await fetch(`${API_BASE}/solicitacao/`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(dados)
        });
        const json = await res.json();
        
        if(!json.error) {
            alert("Solicitação enviada! Aguarde aprovação.");
            e.target.reset();
            carregarDadosUsuario(); // Atualiza a tela
        } else {
            alert("Erro: " + json.message);
        }
    } catch (err) { console.error(err); }
}

async function devolverEpi(idSolicitacao) {
    if(!confirm("Confirmar a devolução deste EPI ao almoxarifado?")) return;

    const dados = {
        status_solicitacao: 'Entregue', // Mantém status base
        status_devolucao: 'Devolvido',  // Marca devolução
        data_devolucao: new Date().toISOString().split('T')[0]
    };

    try {
        const res = await fetch(`${API_BASE}/solicitacao/${idSolicitacao}`, {
            method: 'PUT',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(dados)
        });
        
        alert("Devolução registrada com sucesso!");
        carregarDadosUsuario(); // Atualiza a lista

    } catch (err) { console.error(err); }
}

// --- UTILITÁRIOS ---
function setupAbas() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove ativo de todos
            tabBtns.forEach(b => b.classList.remove('ativo'));
            tabContents.forEach(c => c.classList.remove('ativo'));

            // Ativa o clicado
            btn.classList.add('ativo');
            document.getElementById(btn.dataset.target).classList.add('ativo');
        });
    });
}

function formatarData(data) {
    if(!data) return '-';
    const [ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}`;
}
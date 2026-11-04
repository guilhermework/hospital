
const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();
const PORT = 3000;

// CONFIGURAÇÕES
app.use(express.json());
app.use(cors());

// Disponibilizar os arquivos do frontend
app.use(express.static(path.join(__dirname, "../frontend")));

// BANCO DE DADOS EM JSON
const DB_FILE = path.join(__dirname, "db.json");

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    const bancoInicial = {
      usuarios: [],
      pacientes: [],
      triagens: [],
      consultas: []
    };

    writeDB(bancoInicial);
    return bancoInicial;
  }

  const conteudo = fs.readFileSync(DB_FILE, "utf8");

  if (!conteudo.trim()) {
    const bancoInicial = {
      usuarios: [],
      pacientes: [],
      triagens: [],
      consultas: []
    };

    writeDB(bancoInicial);
    return bancoInicial;
  }

  const db = JSON.parse(conteudo);

  // Garantir que todas as listas existam
  db.usuarios = db.usuarios || [];
  db.pacientes = db.pacientes || [];
  db.triagens = db.triagens || [];
  db.consultas = db.consultas || [];

  return db;
}

function writeDB(data) {
  fs.writeFileSync(
    DB_FILE,
    JSON.stringify(data, null, 2),
    "utf8"
  );
}

// ========================================
// CADASTRAR USUÁRIO
// ========================================
app.post("/usuarios", (req, res) => {
  try {
    const { usuario, senha, tipo } = req.body;

    if (
      typeof usuario !== "string" ||
      typeof senha !== "string" ||
      typeof tipo !== "string" ||
      !usuario.trim() ||
      !senha ||
      !tipo
    ) {
      return res.status(400).json({
        erro: "Preencha usuário, senha e setor."
      });
    }

    const setoresValidos = [
      "atendimento",
      "triagem",
      "medico"
    ];

    if (!setoresValidos.includes(tipo)) {
      return res.status(400).json({
        erro: "Setor inválido."
      });
    }

    const db = readDB();

    const nomeUsuario = usuario.trim();

    const existe = db.usuarios.some(
      u =>
        typeof u.usuario === "string" &&
        u.usuario.toLowerCase() === nomeUsuario.toLowerCase()
    );

    if (existe) {
      return res.status(409).json({
        erro: "Esse usuário já está cadastrado."
      });
    }

    const novoUsuario = {
      id: Date.now(),
      usuario: nomeUsuario,
      senha: senha,
      tipo: tipo
    };

    db.usuarios.push(novoUsuario);
    writeDB(db);

    return res.status(201).json({
      mensagem: "Usuário cadastrado com sucesso!",
      usuario: novoUsuario.usuario,
      tipo: novoUsuario.tipo
    });

  } catch (erro) {
    console.error("Erro ao cadastrar usuário:", erro);

    return res.status(500).json({
      erro: "Erro ao salvar usuário no banco de dados."
    });
  }
});

// ========================================
// LISTAR USUÁRIOS
// ========================================
app.get("/usuarios", (req, res) => {
  try {
    const db = readDB();

    // Não enviar senhas para o navegador
    const usuarios = db.usuarios.map(u => ({
      id: u.id,
      usuario: u.usuario,
      tipo: u.tipo
    }));

    return res.json(usuarios);

  } catch (erro) {
    console.error("Erro ao listar usuários:", erro);

    return res.status(500).json({
      erro: "Erro ao carregar usuários."
    });
  }
});

// ========================================
// LOGIN
// ========================================
app.post("/login", (req, res) => {
  try {
    const { usuario, senha } = req.body;

    if (
      typeof usuario !== "string" ||
      typeof senha !== "string" ||
      !usuario.trim() ||
      !senha
    ) {
      return res.status(400).json({
        erro: "Informe usuário e senha."
      });
    }

    const db = readDB();

    const user = db.usuarios.find(u =>
      typeof u.usuario === "string" &&
      u.usuario.toLowerCase() === usuario.trim().toLowerCase() &&
      u.senha === senha
    );

    if (!user) {
      return res.status(401).json({
        erro: "Usuário ou senha inválidos."
      });
    }

    // Não retornar a senha
    return res.json({
      id: user.id,
      usuario: user.usuario,
      tipo: user.tipo
    });

  } catch (erro) {
    console.error("Erro no login:", erro);

    return res.status(500).json({
      erro: "Erro interno ao realizar login."
    });
  }
});

// ========================================
// ATENDIMENTO - CADASTRAR PACIENTE
// ========================================
app.post("/atendimento", (req, res) => {
  try {
    const db = readDB();

    const paciente = {
      id: Date.now(),
      nome: req.body.nome,
      cpf: req.body.cpf,
      tipo: req.body.tipo,
      status: "triagem",
      createdAt: new Date().toISOString()
    };

    db.pacientes.push(paciente);
    writeDB(db);

    return res.status(201).json(paciente);

  } catch (erro) {
    console.error("Erro no atendimento:", erro);

    return res.status(500).json({
      erro: "Erro ao cadastrar paciente."
    });
  }
});

// ========================================
// TRIAGEM
// ========================================
app.post("/triagem", (req, res) => {
  try {
    const db = readDB();

    let risco = req.body.risco;
    const temperatura = Number(req.body.temperatura);

    if (Number.isFinite(temperatura) && temperatura >= 39) {
      risco = "vermelho";
    } else if (
      Number.isFinite(temperatura) &&
      temperatura >= 38
    ) {
      risco = "amarelo";
    } else if (!risco) {
      risco = "verde";
    }

    const triagem = {
      id: Date.now(),
      nome: req.body.nome,
      sintoma: req.body.sintoma,
      temperatura: req.body.temperatura,
      alergia: req.body.alergia,
      observacao: req.body.observacao,
      risco: risco,
      status: "aguardando_medico",
      createdAt: new Date().toISOString()
    };

    db.triagens.push(triagem);
    writeDB(db);

    return res.status(201).json(triagem);

  } catch (erro) {
    console.error("Erro na triagem:", erro);

    return res.status(500).json({
      erro: "Erro ao registrar triagem."
    });
  }
});

// ========================================
// LISTAR TRIAGENS
// ========================================
app.get("/triagens", (req, res) => {
  try {
    const db = readDB();
    return res.json(db.triagens);

  } catch (erro) {
    console.error("Erro ao listar triagens:", erro);

    return res.status(500).json({
      erro: "Erro ao carregar triagens."
    });
  }
});

// ========================================
// LISTA DE MEDICAÇÕES
// ========================================
app.get("/lista-medicacoes", (req, res) => {
  return res.json([
    "Dipirona",
    "Paracetamol",
    "Ibuprofeno",
    "Amoxicilina",
    "Azitromicina",
    "Loratadina",
    "Omeprazol",
    "Buscopan",
    "Dramin",
    "Soro fisiológico"
  ]);
});

// ========================================
// CONSULTA MÉDICA
// ========================================
app.post("/consulta", (req, res) => {
  try {
    const db = readDB();

    const consulta = {
      id: Date.now(),
      paciente: req.body.paciente,
      diagnostico: req.body.diagnostico,
      medicacao: req.body.medicacao,
      obs: req.body.obs,
      createdAt: new Date().toISOString()
    };

    db.consultas.push(consulta);
    writeDB(db);

    return res.status(201).json(consulta);

  } catch (erro) {
    console.error("Erro na consulta:", erro);

    return res.status(500).json({
      erro: "Erro ao salvar consulta."
    });
  }
});

// ========================================
// LISTAR CONSULTAS / MEDICAÇÕES REGISTRADAS
// ========================================
app.get("/medicacoes", (req, res) => {
  try {
    const db = readDB();
    return res.json(db.consultas);

  } catch (erro) {
    console.error("Erro ao listar consultas:", erro);

    return res.status(500).json({
      erro: "Erro ao carregar consultas."
    });
  }
});

// ========================================
// INICIAR SERVIDOR
// ========================================
app.listen(PORT, () => {
  console.log(`Hospital São Lucas rodando em http://localhost:${PORT}`);
});
